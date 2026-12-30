"""Offline tests. Never launch the CLI or use the operator session."""
import io
import asyncio
import os
import runpy
import sys
import base64
import http.client
import json
import tempfile
import threading
import unittest
import uuid
from pathlib import Path
from unittest.mock import Mock, patch

import generate
import service


def job():
    return dict(plan=f"workspaces/test/studio-ai/plan/{uuid.uuid4()}/1",
                id=str(uuid.uuid4()), slot=0, kind="image", prompt="Coffee", limit=0)


class Trial(unittest.TestCase):
    @patch.object(service, "PORTRAIT", True)
    @patch.object(service, "WORKSPACE", "demo")
    def test_portrait_only(self):
        data = dict(job(), plan="workspaces/demo/studio-ai/portrait")
        self.assertIsNone(service.validate(data))
        for change in (dict(kind="video"), dict(slot=1), dict(limit=1), dict(plan="workspaces/other/studio-ai/portrait"),
                       dict(batch=str(uuid.uuid4()), last=True), dict(reference="abc")):
            with self.assertRaises(ValueError):
                service.validate({**data, **change})
        self.assertFalse(service.permitted(data["plan"], ""))
        with patch.object(service.http.client, "HTTPConnection") as connection:
            response = connection.return_value.getresponse.return_value
            response.status = 200
            for role in ("MEMBER", "OWNER"):
                response.read.return_value = json.dumps(dict(id="demo", role=role)).encode()
                self.assertEqual(service.permitted(data["plan"], "nextsocial_session="+"a"*64), role == "OWNER")


    @patch.object(service, "PORTRAIT", True)
    @patch.object(service, "WORKSPACE", "demo")
    def test_sheet_scope(self):
        raw = bytes.fromhex("ffd8ff00ffd9")
        ref = base64.b64encode(raw).decode()
        data = dict(job(), plan="workspaces/demo/studio-ai/portrait", reference=ref, sheet=True)
        self.assertEqual(service.validate(data), raw)
        for change in (dict(sheet=False), dict(sheet=1), dict(reference="xx"), dict(limit=5), dict(kind="video")):
            with self.assertRaises(ValueError):
                service.validate({**data, **change})
        with tempfile.TemporaryDirectory() as tmp, patch.object(service, "Path", lambda *p: Path(tmp, *p)):
            folder = Path(tmp, "jobs", data["id"])
            folder.mkdir(parents=True)
            content = b"image sample bytes"
            (folder / "image.png").write_bytes(content)
            key = "a"*64
            load = dict(plan=data["plan"], action="load", portrait=key)
            approve = dict(load, action="approve", id=data["id"])
            self.assertEqual(service.sheet_action(load)[0], 404)
            self.assertEqual(service.sheet_action(approve)[0], 404)
            (folder / "sheet-owner").write_text("demo/"+key, "ascii")
            self.assertEqual(service.sheet_action(dict(approve, portrait="b"*64))[0], 404)
            self.assertEqual(service.sheet_action(approve)[0], 409)
            service.remember_sheet(key, data["id"], True)
            self.assertEqual(service.sheet_action(dict(load, action="pending")), (200, data["id"]))
            self.assertEqual(service.sheet_action(dict(approve, action="review")), (200, content))
            self.assertEqual(service.sheet_action(dict(approve, action="discard"))[0], 200)
            self.assertEqual(service.sheet_action(load)[0], 404)
            service.remember_sheet(key, data["id"], True)
            self.assertEqual(service.sheet_action(approve)[0], 200)
            self.assertEqual(service.sheet_action(dict(load, action="pending"))[0], 404)
            self.assertEqual(service.sheet_action(load), (200, content))
            with patch.object(service, "WORKSPACE", "other"):
                self.assertEqual(service.sheet_action(approve)[0], 404)
                self.assertEqual(service.sheet_action(load)[0], 404)

    def test_character_consent(self):
        raw = bytes.fromhex("ffd8ff00ffd9")
        data = dict(job(), kind="character", prompt="Tép", confirmed=True,
                    image=base64.b64encode(raw).decode())
        self.assertEqual(service.validate(data), raw)
        for change in [dict(confirmed=False), dict(limit=1), dict(slot=1),
                       dict(batch=str(uuid.uuid4()), last=True), dict(prompt="--generate"),
                       dict(image="abc"), dict(reference=data["image"])]:
            with self.assertRaises(ValueError):
                service.validate({**data, **change})

    def test_cli_exit_not_image_guard(self):
        cli = Mock()
        for error, expected in [(SystemExit(46), "UPLOAD_CONSENT"), (SystemExit(42), "FAILED"),
                                (generate.ImageGuardStopped(), "PRICE")]:
            cli.main.main.side_effect = error
            with tempfile.TemporaryDirectory() as tmp, patch.object(generate, "configure", return_value=True), \
                    patch.dict(sys.modules, {"gflow_cli.cli": cli}), patch.object(generate, "protect_omni", return_value={}):
                self.assertEqual(generate.generate(Path(tmp), "video", "Sample", 4, 4), expected)

    def test_batch(self):
        data = job() | dict(batch=str(uuid.uuid4()), last=False)
        self.assertIsNone(service.validate(data))
        for changes in [dict(batch="../"), dict(last=0), dict(kind="video", image="bad")]:
            with self.assertRaises(ValueError):
                service.validate(data | changes)
        batch = service.FlowBatch()
        with patch.object(service.subprocess, "Popen") as spawn:
            proc = spawn.return_value
            proc.stdout.readline.return_value = b"RESULT:OK\n"
            try:
                for i in range(6):
                    batch.run(("owner", data["plan"], data["batch"]), {"i": i})
                self.assertEqual(spawn.call_count, 1)
                self.assertEqual(spawn.call_args.args[0][1:], ["-I","-X","utf8","generate.py","--batch"])
                self.assertEqual(proc.stdin.write.call_count, 6)
                old = batch.timer
                batch.run(("other", data["plan"], data["batch"]), {"i": 7})
                self.assertEqual(spawn.call_count, 2)
                batch.expire(old)
                self.assertIsNotNone(batch.process)
                batch.expire(batch.timer)
                self.assertIsNone(batch.process)
            finally:
                batch.close()

    def test_video_process_reuse(self):
        batch = service.FlowBatch()
        with patch.object(service.subprocess, "Popen") as spawn:
            spawn.return_value.stdout.readline.return_value = b"RESULT:OK\n"
            try:
                for i in range(17):
                    batch.run(("owner", "plan", "id", "omni"), {"kind": "video", "i": i})
                self.assertEqual(spawn.call_count, 1)
                self.assertEqual(spawn.return_value.stdin.write.call_count, 17)
                batch.run(("owner", "plan", "new", "video"), {"kind": "video"})
                self.assertEqual(spawn.call_count, 2)
            finally:
                batch.close()

    def test_batch_unicode_on_legacy_windows(self):
        # Simulate a machine whose default encoding cannot write Flow model labels.
        real_open = open
        def legacy(path, *args, **kwargs):
            if path == os.devnull:
                kwargs.setdefault("encoding", "cp1252")
            return real_open(path, *args, **kwargs)
        def run(coro):
            coro.close()
            print("Ảnh dọc → 0 tín dụng")
            print("Ảnh mẫu ✓", file=sys.stderr)
            return "OK"
        out = io.StringIO()
        with patch("sys.stdin", io.TextIOWrapper(io.BytesIO(b"{}\n"))), patch("sys.stdout",out), \
                patch("sys.argv",["generate.py","--batch"]), patch("asyncio.run",run), \
                patch("builtins.open",legacy):
            runpy.run_path(generate.__file__,run_name="__main__")
        self.assertEqual(out.getvalue(),"RESULT:OK\n")

    def test_error_mapping(self):
        reset = "2026-12-31T03:17:30.320000+00:00"
        with tempfile.TemporaryDirectory() as tmp, patch.object(service, "Path",
                side_effect=lambda *args: Path(tmp, *args)), patch.object(service.batch,"run") as run:
            for code, expected in [
                    ("ModelQuotaReachedError|" + reset, (429,"MODEL_QUOTA|" + reset)),
                    ("ModelQuotaReachedError|unknown", (429,"MODEL_QUOTA")),
                    ("RateLimitError", (429,"RATE_LIMIT")),
                    ("FlowHostMigratedError", (422,"FLOW_UI")),
                    ("UPLOAD_CONSENT", (422,"UPLOAD_CONSENT")),
                    ("UploadConsentRequiredError", (422,"UPLOAD_CONSENT")),
                    ("PRICE", (422,"PRICE")),
                    ("PRICE_HIGH|12", (422,"PRICE_HIGH|12")),
                    ("PRICE_CHANGED", (422,"PRICE_CHANGED")),
                    ("PRICE_HIGH|junk", (422,"PRICE")),
                    ("InsufficientCreditsError", (422,"BALANCE")),
                    ("PRICE_UNKNOWN", (422,"PRICE_UNKNOWN")),
                    ("UnicodeEncodeError", (502,"FAILED"))]:
                run.return_value.returncode=0
                run.return_value.stdout=("RESULT:"+code+"\n").encode()
                self.assertEqual(service.execute(job() | dict(batch=str(uuid.uuid4()),last=False),None),expected)

    def test_settle_video_quote(self):
        async def verify(samples):
            items = iter(samples)

            async def read():
                return next(items)

            with patch("generate.asyncio.sleep"):
                return await generate.stable_quote(read, attempts=len(samples))

        self.assertEqual(asyncio.run(verify([12, None, 4, 4, 4])), 4)
        self.assertEqual(asyncio.run(verify([None, 6, 6, 6])), 6)
        self.assertIsNone(asyncio.run(verify([4, 4, None, 4, 4])))
        self.assertIsNone(asyncio.run(verify([4, 3, 4, 3, 4])))
        self.assertIsNone(asyncio.run(verify([None, None, None])))

    def test_omni_quote(self):
        frame = b"\xff\xd8\xffjpg\xff\xd9"
        quote = dict(id=str(uuid.uuid4()), confirmed=True, index=0, seconds=[3, 5], total=8)
        data = job() | dict(kind="video", image=base64.b64encode(frame).decode(), limit=3, omni=quote)
        self.assertEqual(service.validate(data), frame)
        self.assertEqual(service.validate(data | dict(batch=quote["id"], last=False)), frame)
        for batch, last in [(str(uuid.uuid4()), False), (quote["id"], True)]:
            with self.assertRaises(ValueError):
                service.validate(data | dict(batch=batch, last=last))
        for edit in [dict(total=9), dict(index=1), dict(index=-1), dict(index=False),
                     dict(seconds=[3, 11], total=14), dict(seconds=[3, 2], total=5),
                     dict(id="../"), dict(confirmed=False), dict(confirmed=1), dict(seconds=[])]:
            with self.assertRaises(ValueError):
                service.validate(data | dict(omni=quote | edit))
        with self.assertRaises(ValueError):
            service.validate(data | dict(limit=10))
        with self.assertRaises(ValueError):
            service.validate(job() | dict(omni=quote))
        with self.assertRaises(ValueError):
            generate.video_args(Path("."), "Cup", 10, 3)
        self.assertIn("veo-lite", generate.video_args(Path("."), "Cup", 0))
        with tempfile.TemporaryDirectory() as tmp, patch.object(service, "Path",
                side_effect=lambda *args: Path(tmp, *args)), patch.object(service.subprocess, "run") as run:
            def render(*args, **kwargs):
                payload = json.loads(kwargs["input"])
                folder = Path(payload["folder"])
                limit = payload["limit"]
                cmd = generate.video_args(folder, payload["prompt"], limit, payload["omni_seconds"])
                self.assertEqual(cmd[4:], ["--model", "omni-1.2-flash", "--resolution", "360p",
                    "--duration", str(limit), "--count", "1", "--max-credits", str(limit)])
                (folder / "video.mp4").write_bytes(b"0000ftypvideo-test")
                return type("Result", (), dict(returncode=0, stdout=b"RESULT:OK"))
            run.side_effect = render
            def send(index, owner=b"owner", seconds=(3,5)):
                info = quote | dict(index=index,seconds=list(seconds),total=sum(seconds))
                return service.execute(data | dict(id=str(uuid.uuid4()),omni=info,limit=seconds[index]),frame,owner)[0]
            self.assertEqual(send(1),409)
            self.assertEqual(send(0),200)
            self.assertEqual(send(0),409)
            self.assertEqual(send(1,owner=b"other"),409)
            self.assertEqual(send(1,seconds=(3,7)),409)
            self.assertEqual(send(1),200)
            self.assertEqual(send(1),409)
            self.assertEqual(run.call_count,2)

    def test_limits(self):
        for label in ["0", "0 credits", "0 tín dụng AI"]:
            self.assertTrue(generate.zero_quote(label))
        for label in ["", "10 credits", "0.5", "0 / 10", "unknown"]:
            self.assertFalse(generate.zero_quote(label))
        for changes in [dict(limit=10), dict(limit=True), dict(slot=6), dict(plan="../"),
                        dict(kind="video", limit=51), dict(id="../"), dict(prompt="--help")]:
            with self.assertRaises(ValueError):
                service.validate(job() | changes)
        frame = b"\xff\xd8\xfftest\xff\xd9"
        self.assertEqual(service.validate(job() | dict(kind="video", limit=50,
                         image=base64.b64encode(frame).decode())), frame)

    def test_reference_is_an_image_job(self):
        raw = b"\xff\xd8\xffref\xff\xd9"
        ref = base64.b64encode(raw).decode()
        data = job() | dict(reference=ref)
        self.assertEqual(service.validate(data), raw)
        for changes in [dict(image=ref), dict(kind="video", image=ref), dict(reference="bad"),
                        dict(reference="a" * 320001), dict(limit=10)]:
            with self.assertRaises(ValueError):
                service.validate(data | changes)
        with tempfile.TemporaryDirectory() as tmp, patch.object(service, "Path",
                side_effect=lambda *args: Path(tmp, *args)), patch.object(service.subprocess, "run") as run:
            self.assertEqual(generate.image_args(Path(tmp), "A")[1], "t2i")
            self.assertEqual(generate.image_args(Path(tmp), "An\n  Áo trắng")[2], "An Áo trắng")
            def render(*args, **kwargs):
                folder = Path(json.loads(kwargs["input"])["folder"])
                self.assertEqual(kwargs["timeout"], 270)
                self.assertEqual((folder / "frame.jpg").read_bytes(), raw)
                cmd = generate.image_args(folder, "A")
                self.assertEqual(cmd[:5], ["image", "i2i", "A", "--ref", str(folder / "frame.jpg")])
                (folder / "image.png").write_bytes(b"\x89PNG\r\n\x1a\npayload")
                return type("Result", (), dict(returncode=0, stdout=b"RESULT:OK"))
            run.side_effect = render
            self.assertEqual(service.execute(data, raw)[0], 200)

    def test_open_profile_is_busy_not_invalid_login(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(service, "Path",
                side_effect=lambda *args: Path(tmp, *args)), patch.object(service.subprocess, "run") as run:
            run.return_value.returncode = 0
            run.return_value.stdout = b"RESULT:ProfileLockedError"
            self.assertEqual(service.execute(job(), None), (409, "BUSY"))

    def test_once(self):
        data = job()
        with tempfile.TemporaryDirectory() as tmp, patch.object(service, "Path",
                side_effect=lambda *args: Path(tmp, *args)), patch.object(service.subprocess, "run") as run:
            run.return_value.returncode = 0
            run.return_value.stdout = b"RESULT:PRICE"
            self.assertEqual(service.execute(data, None), (422, "PRICE"))
            self.assertEqual(service.execute(data, None), (409, "DUPLICATE"))
            run.assert_called_once()

    def test_access(self):
        with service.ThreadingHTTPServer(("127.0.0.1", 0), service.Local) as httpd:
            threading.Thread(target=httpd.serve_forever, daemon=True).start()

            def send(origin=service.ORIGIN, payload=None, cookie='owner'):
                conn = http.client.HTTPConnection(*httpd.server_address, timeout=3)
                try:
                    conn.request("POST", service.ENDPOINT, json.dumps(payload or job()), {"Cookie": cookie,
                        "Origin": origin, "Host": "localhost:44410",
                        "X-NextSocial": "1", "Content-Type": "application/json"})
                    response = conn.getresponse()
                    return response.status, response.read()
                finally:
                    conn.close()

            try:
                with tempfile.TemporaryDirectory() as tmp, patch.object(service, "Path",
                        side_effect=lambda *args: Path(tmp, *args)), patch.object(service, "permitted", return_value=True), \
                        patch.object(service.subprocess, "Popen") as spawn:
                    proc = spawn.return_value
                    proc.stdout.readline.return_value = b"RESULT:OK\n"
                    def output(line):
                        folder = Path(json.loads(line)["folder"])
                        frame = folder / (folder.name + ".jpg")
                        (folder / "video.mp4").write_bytes(b"0000ftypvideo" + frame.read_bytes())
                        if json.loads(line).get("omni_seconds") == 4:
                            (folder / "video-720p.mp4").write_bytes(b"0000ftyp720p" + frame.read_bytes())
                    proc.stdin.write.side_effect = output
                    bid = str(uuid.uuid4())
                    base = job() | dict(kind="video", batch=bid)
                    close = dict(plan=base["plan"], closeVideo=bid)
                    for i in range(3):
                        frame = b"\xff\xd8\xff" + bytes([i]) + b"\xff\xd9"
                        quote = dict(id=bid, confirmed=True, seconds=[3,4,5], index=i, total=12)
                        data = base | dict(omni=quote, id=str(uuid.uuid4()), limit=3+i, last=i==2,
                                           image=base64.b64encode(frame).decode())
                        self.assertEqual(send(payload=data), (200, (b"0000ftyp720p" if i == 1 else b"0000ftypvideo")+frame))
                        if i == 0:
                            self.assertEqual(send(payload=close, cookie="other"), (204, b""))
                    spawn.assert_called_once()
                    self.assertIsNone(service.batch.process)
                    self.assertEqual(send(payload=base | dict(last=False, image=data["image"]))[0], 200)
                    self.assertEqual(send(payload=close), (204, b""))
                    self.assertIsNone(service.batch.process)
                with patch.object(service, "execute", return_value=(200, b"media")) as execute:
                    self.assertEqual(send("https://example.org"), (403, b""))
                    self.assertEqual(send(), (403, b""))
                    with patch.object(service, "permitted", return_value=True), service.BUSY:
                        self.assertEqual(send(), (409, b"BUSY"))
                    execute.assert_not_called()
                    with patch.object(service, "permitted", side_effect=[True, False]):
                        self.assertEqual(send(), (403, b""))
                    with patch.object(service, "permitted", return_value=True):
                        self.assertEqual(send(), (200, b"media"))
            finally:
                httpd.shutdown()


if __name__ == "__main__":
    unittest.main()
