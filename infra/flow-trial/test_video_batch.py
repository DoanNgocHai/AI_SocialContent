"""Offline integration with pinned gflow request classes. No browser or account."""
import asyncio
import io
import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import generate


class VideoSession(unittest.TestCase):
    def test_free_menu(self):
        from gflow_cli.api.transports import migrated_video_upscale as up
        original = up.find_download_menu_item
        client = AsyncMock()
        page = client._checkout_page.return_value
        page.url = up.MIGRATED_CLIP_URL.format(project_id="p", media_id="m")
        client._checkin_page = lambda p: self.assertIs(p, page)
        item = AsyncMock()
        item.is_visible.return_value = True
        item.is_disabled.return_value = False
        item.get_attribute.return_value = None
        async def simulate(page, **kwargs):
            self.assertEqual((kwargs["scale"], kwargs["max_credits"]), ("720p", 0))
            button = await up.find_download_menu_item()
            await button.click()
        with patch.object(up, "find_download_menu_item", new_callable=AsyncMock) as find, \
                patch.object(up, "upscale_video_migrated", simulate):
            find.return_value.element_handle.return_value = item
            for label in ("720p 1 credit", "720p Upscaled 10 credits", "4K", "720p", "720p Upscaled 0.5 credits"):
                item.inner_text.return_value = label
                with self.assertRaises(ValueError):
                    asyncio.run(generate.export_bytes(client, "p", "m"))
            item.click.assert_not_awaited()
            item.inner_text.return_value = "720p\nĐã tăng độ phân giải"
            asyncio.run(generate.export_bytes(client, "p", "m"))
            item.click.assert_awaited_once()
        self.assertIs(up.find_download_menu_item, original)

    def test_export_file(self):
        from uuid import uuid4
        with tempfile.TemporaryDirectory() as tmp, patch.object(generate, "video_info") as probe, \
                patch.object(generate, "export_bytes", new_callable=AsyncMock) as fetch:
            folder = Path(tmp)
            source = folder / "video.mp4"
            source.write_bytes(b"untouched")
            target = folder / "video-720p.mp4"
            args = (None, folder, str(uuid4()), str(uuid4()), 4)
            fetch.return_value = b"0000ftypfake-720p"
            probe.return_value = (360, 640, 11)
            self.assertEqual(asyncio.run(generate.export_720(*args)), "SOURCE")
            fetch.assert_not_awaited()
            for dims in [(360,640,4), (720,1280,3)]:
                probe.side_effect = [(360,640,4), dims]
                self.assertEqual(asyncio.run(generate.export_720(*args)), "QUALITY")
                self.assertFalse(target.exists())
            probe.side_effect = [(360,640,4), (720,1280,4)]
            self.assertEqual(asyncio.run(generate.export_720(*args)), "OK")
            self.assertEqual(asyncio.run(generate.export_720(*args)), "EXISTS")
            self.assertEqual(source.read_bytes(), b"untouched")
            self.assertEqual(target.read_bytes(), fetch.return_value)

    def test_omni(self):
        self.run_clips([3, 5, 4, 10] * 4 + [6])

    def test_veo(self):
        self.run_clips([0, 0])

    def test_price_change(self):
        self.run_clips([4, 5, 6], stop=True)

    def run_clips(self, caps, stop=False):
        from gflow_cli.api.transports import _mc_settings_pane as settings
        original = settings._read_credit_quote
        with tempfile.TemporaryDirectory() as tmp, patch.object(generate, "configure", return_value=True), \
                patch("gflow_cli.api.client.FlowApiClient", autospec=True) as session, \
                patch("gflow_cli.auth.profile_dir", return_value=Path(tmp)), \
                patch("gflow_cli.services.model_catalog.check_request_models"), \
                patch.object(generate, "export_720", side_effect=TimeoutError) as export:
            client = session.return_value.__aenter__.return_value
            client.create_project = AsyncMock(return_value=SimpleNamespace(project_id="shared"))
            jobs = []
            for i, cap in enumerate(caps):
                folder = Path(tmp, str(i))
                folder.mkdir()
                (folder / f"{i}.jpg").write_bytes(str(i).encode())
                job = dict(folder=str(folder), prompt=f"sample {i}", kind="video", limit=cap)
                if cap:
                    job["omni_seconds"] = cap
                jobs.append(job)

            seen = []
            async def render(*, req, project_id, out_dir, download):
                i = len(seen)
                self.assertEqual(project_id, "shared")
                self.assertTrue(download)
                self.assertEqual(req.start_image.read_bytes(), str(i).encode())
                self.assertEqual(req.prompt, f"sample {i}")
                self.assertEqual(req.max_credits, caps[i])
                self.assertEqual(req.duration, caps[i] or None)
                self.assertEqual(req.count, 1)
                self.assertEqual(req.resolution, "360p" if caps[i] else None)
                self.assertEqual(req.model.value, "omni_1_2_flash" if caps[i] else "veo_3_1_lite")
                seen.append(i)
                if stop and i == 1:
                    await settings._read_credit_quote(SimpleNamespace(url="https://flow.google.com/"), 99)
                output = out_dir / "result.mp4"
                output.write_bytes(str(i).encode())
                return SimpleNamespace(local_path=output, status=SimpleNamespace(media_id=str(i)))

            client.generate_video = AsyncMock(side_effect=render)
            reader = io.BytesIO(b"".join(json.dumps(j).encode() + b"\n" for j in jobs[1:]))
            replies = []
            result = asyncio.run(generate.run_batch(jobs[0], reader, replies.append))
            self.assertEqual(result, "PRICE_CHECK" if stop else None)
            self.assertEqual(export.await_count, len(replies) if caps[0] else 0)
            session.assert_called_once()
            session.return_value.__aenter__.assert_awaited_once()
            session.return_value.__aexit__.assert_awaited_once()
            client.create_project.assert_awaited_once()
            self.assertIs(settings._read_credit_quote, original)
            self.assertEqual(replies, ["OK"] * (1 if stop else len(caps)))
            self.assertEqual(len(seen), 2 if stop else len(caps))
            for i in range(len(replies)):
                self.assertEqual(Path(tmp, str(i), "video.mp4").read_bytes(), str(i).encode())
