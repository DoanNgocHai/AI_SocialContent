"""Pinned gflow 0.124.0 adapter. One browser per batch, one local output per shot."""
import asyncio
import contextlib
import io
import json
import os
import re
import sys
from importlib.metadata import version
from pathlib import Path
from urllib.parse import urlsplit


class ImageGuardStopped(SystemExit):
    """Local image checks must not share exit codes with gflow."""


def zero_quote(label):
    return bool(re.fullmatch(
        r"(?:(?:quá trình tạo sẽ tốn|generation will cost|this generation will cost)\s+)?"
        r"0(?:\s+(?:ai )?(?:credits?|tín dụng)(?: ai)?)?", " ".join(label.lower().split())
    ))


def protect_image(lock):
    from gflow_cli.api.transports import migrated_composer, agent_only_composer, _ui_image
    from gflow_cli.api.transports._mc_settings_pane import SETTINGS_PANE, CREDIT_QUOTE_LABEL

    async def deny(*args, **kwargs):
        raise ImageGuardStopped()

    route = _ui_image.migrated_route

    def require_project(*args, **kwargs):
        result = route(*args, **kwargs)
        if result != "migrated":
            raise ImageGuardStopped()
        return result

    composer = migrated_composer.MigratedComposer
    submit = composer.submit_images_and_observe

    async def guarded(self, page, request, *args, **kwargs):
        if urlsplit(page.url).hostname != "flow.google.com" or request.count != 1:
            raise ImageGuardStopped()
        await self._open_pane(page)
        pane = page.locator(SETTINGS_PANE)
        for _ in range(2):
            await asyncio.sleep(.75)
            price = pane.locator("flow-credit-cost-label .credit-cost-link:visible")
            if await price.count() != 1:
                price = pane.locator(CREDIT_QUOTE_LABEL + ":visible")
            if await price.count() != 1 or not zero_quote(await price.inner_text()):
                raise ImageGuardStopped()
            one = pane.locator("[aria-checked=true],.mat-button-toggle-checked button").filter(
                has_text=re.compile(r"^\s*x1\s*$", re.I))
            if await one.count() != 1:
                raise ImageGuardStopped()
        await self._close_pane(page, strict=True)
        (lock() if callable(lock) else lock).touch(exist_ok=False)
        return await submit(self, page, request, *args, **kwargs)

    agent_only_composer.run_agent_images = deny
    _ui_image.migrated_route = require_project
    composer.submit_images_and_observe = guarded


def image_args(folder, prompt):
    prompt = " ".join(prompt.split())
    reference = folder / "frame.jpg"
    args = ["image", "i2i", prompt, "--ref", str(reference)] if reference.is_file() else ["image", "t2i", prompt]
    return args + ["--provider", "flow", "--model", "nano3", "--count", "1"]


def configure(folder):
    os.environ.update(GFLOW_CLI_HOME=str(Path("private").resolve()),
                      GFLOW_CLI_OUTPUT_DIR=str(folder), GFLOW_CLI_FLOW_HOST="flow.google.com",
                      GFLOW_CLI_BROWSER_WINDOW_POSITION="48,48",
                      GFLOW_CLI_TRANSPORT="ui_automation", GFLOW_CLI_INCIDENT_CAPTURE="false",
                      GFLOW_CLI_TELEMETRY="0", GFLOW_CLI_UPDATE_CHECK="0",
                      GFLOW_CLI_HISTORY_PROMPTS="redacted", GFLOW_CLI_MAX_CREDITS="0")
    from gflow_cli.config import get_settings

    cfg = get_settings()
    if (version("gflow-cli") != "0.124.0" or cfg.transport != "ui_automation"
            or cfg.flow_host != "flow.google.com" or cfg.incident_capture
            or cfg.home.resolve() != Path("private").resolve()):
        return False
    return True


def video_args(folder, prompt, cap, omni_seconds=None):
    model = ["--model", "veo-lite"]
    if omni_seconds is not None:
        if type(omni_seconds) is not int or not 3 <= omni_seconds <= 10 or cap != omni_seconds:
            raise ValueError("Invalid Omni duration or cap")
        model = ["--model", "omni-1.2-flash", "--resolution", "360p", "--duration", str(omni_seconds)]
    return ["video", "i2v", str(folder / "frame.jpg"), prompt, *model,
            "--count", "1", "--max-credits", str(cap)]


async def stable_quote(read, attempts=12):
    """Wait for a settled, unambiguous amount after changing video settings."""
    previous = None
    repeats = 0
    for _ in range(attempts):
        await asyncio.sleep(.3)
        current = await read()
        if type(current) is not int or current < 0:
            previous, repeats = None, 0
            continue
        repeats = repeats + 1 if current == previous else 1
        previous = current
        if repeats >= 3:
            return current
    return None


def protect_omni(expected):
    # Pinned gflow 0.124.0 reads the label immediately after the last control,
    # then calls the same function again after attaching the first frame.
    from gflow_cli.api.transports import _mc_settings_pane as settings
    from gflow_cli.errors import CreditCapExceededError
    original = settings._read_credit_quote
    state = {}

    async def guarded(page, max_credits):
        if urlsplit(page.url).hostname != "flow.google.com" or max_credits != expected:
            state["error"] = "PRICE_CHECK"
            raise CreditCapExceededError(quoted=None, max_credits=expected)
        pane = page.locator(settings.SETTINGS_PANE)
        labels = pane.locator(settings.CREDIT_QUOTE_LABEL + ":visible")

        async def read():
            if await labels.count() != 1:
                return None
            return settings.parse_credit_quote(await labels.inner_text(timeout=1200))

        try:
            quote = await stable_quote(read)
            if quote is None:
                state["error"] = "PRICE_UNKNOWN"
            elif quote > expected:
                state["error"] = f"PRICE_HIGH|{quote}"
            elif quote != state.get("first", quote):
                state["error"] = "PRICE_CHANGED"
            else:
                # Keep the CLI's native price check and compare its final read.
                actual = await original(page, max_credits)
                if actual == quote:
                    state["first"] = quote
                    return actual
                state["error"] = "PRICE_CHANGED"
        except Exception:
            state["error"] = "PRICE_UNKNOWN"
            raise
        raise CreditCapExceededError(quoted=quote, max_credits=expected)

    settings._read_credit_quote = guarded
    return state


def generate(folder, kind, prompt, cap=0, omni_seconds=None):
    if not configure(folder):
        return "CONFIG"
    from gflow_cli.cli import main
    lock = folder / "submitted"
    if lock.exists():
        return "DUPLICATE"
    if kind == "image":
        protect_image(lock)
        target = folder / "image.png"
        args = image_args(folder, prompt)
    elif kind == "video":
        target = folder / "video.mp4"
        args = video_args(folder, prompt, cap, omni_seconds)
        lock.touch(exist_ok=False)
    else:
        return "INVALID"
    args += ["--profile", "ns-check", "--browser-visibility", "headed",
             "--aspect", "9:16", "--out-file", str(target), "--json"]
    price = protect_omni(cap) if kind == "video" and omni_seconds is not None else {}
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(io.StringIO()):
        try:
            main.main(args=args, prog_name="gflow", standalone_mode=False)
        except ImageGuardStopped:
            return "PRICE"
        except SystemExit as exc:
            if exc.code == 46:
                return "UPLOAD_CONSENT"
        except Exception:
            pass
    if "error" in price:
        return price["error"]
    if target.is_file() and lock.exists():
        return "OK"
    try:
        error = json.loads(buf.getvalue())["error"]
        name = error["class"]
        if re.fullmatch("[A-Za-z]+", name):
            return name
    except (KeyError, TypeError, ValueError):
        pass
    return "FAILED"


def video_info(path):
    import subprocess
    info = subprocess.check_output([
        "ffprobe", "-v", "error", "-protocol_whitelist", "file", "-select_streams", "v:0",
        "-show_entries", "stream=width,height,duration", "-of", "json", str(path)
    ], timeout=6, stderr=subprocess.DEVNULL)
    stream = json.loads(info)["streams"][0]
    return stream["width"], stream["height"], float(stream["duration"])


def free_export_label(label):
    # Flow Help 16526234, 2026-12-30: Omni Flash 1.2, subscribed, 1–10s only.
    # The enabled Plus menu omits the cost. Reject changed labels and any surcharge.
    label = " ".join(label.casefold().split())
    return bool(re.fullmatch(r"720p (?:đã tăng độ phân giải|upscaled)(?: 0 (?:credits?|tín dụng))?", label))


async def export_bytes(client, project, media):
    from gflow_cli.api.transports import migrated_video_upscale as up
    page = await client._checkout_page()
    original = up.find_download_menu_item
    expected = up.MIGRATED_CLIP_URL.format(project_id=project, media_id=media)

    class CheckedItem:
        def __init__(self, item):
            self.item = item

        def __getattr__(self, key):
            return getattr(self.item, key)

        async def click(self):
            item = await self.item.element_handle(timeout=3000)
            if (page.url != expected or not item or not await item.is_visible()
                    or await up.is_menu_item_disabled(item)
                    or not free_export_label(await item.inner_text())):
                raise ValueError("Unverified export")
            for attr in ("title", "aria-label"):
                value = await item.get_attribute(attr)
                if value and value != "720p" and not free_export_label(value):
                    raise ValueError("Unexpected price or label")
            await item.click(timeout=5000)

    async def checked(*args, **kwargs):
        return CheckedItem(await original(*args, **kwargs))

    # The pinned helper only checks the 4K price. One sequential worker owns this hook.
    try:
        up.find_download_menu_item = checked
        return await up.upscale_video_migrated(page, project_id=project, media_id=media,
                                               scale="720p", max_credits=0, timeout_s=100)
    finally:
        up.find_download_menu_item = original
        client._checkin_page(page)


async def export_720(client, folder, project, media, seconds, timeout=135):
    import hashlib
    from uuid import UUID
    source = folder / "video.mp4"
    output = folder / "video-720p.mp4"
    if output.exists():
        return "EXISTS"
    if (type(seconds) is not int or not 3 <= seconds <= 10 or
            any(str(UUID(value)) != value for value in (project, media))):
        return "INVALID"
    width, height, duration = video_info(source)
    if (width, height) != (360, 640) or not 1 <= duration <= 10 or abs(duration-seconds) > 0.05:
        return "SOURCE"
    record = dict(project=project, media=media, seconds=seconds,
                  sha256=hashlib.sha256(source.read_bytes()).hexdigest())
    manifest = folder / "omni.json"
    if manifest.exists():
        if json.loads(manifest.read_text()) != record:
            return "MISMATCH"
    else:
        with manifest.open("x") as file:
            json.dump(record, file)
    if timeout < 15:
        return "TIME"
    data = await asyncio.wait_for(export_bytes(client, project, media), timeout)
    if not 12 < len(data) <= 15 * 1024 * 1024 or data[4:8] != b"ftyp":
        return "FILE"
    import tempfile
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        staged = Path(tmp) / "download.mp4"
        staged.write_bytes(data)
        w, h, length = video_info(staged)
        if (w, h) != (720, 1280) or not abs(length-duration) <= 0.1:
            return "QUALITY"
        os.link(staged, output)
    return "OK"


async def video_shot(client, project_id, job, model):
    from gflow_cli.api.video import GenerateVideoRequest, Mode, Tier, Aspect
    from gflow_cli.api.transports import _mc_settings_pane as settings

    started = asyncio.get_running_loop().time()
    folder = Path(job["folder"])
    cap, seconds = job["limit"], job.get("omni_seconds")
    if type(cap) is not int or (seconds is None and cap not in (0, 10, 20, 50)):
        return "INVALID"
    if seconds is not None and (type(seconds) is not int or not 3 <= seconds <= 10 or seconds != cap):
        return "INVALID"
    # Distinct attachment names prevent a picker match on the previous frame.
    frame = folder / (folder.name + ".jpg")
    if not frame.is_file():
        return "FILE"
    req = GenerateVideoRequest(prompt=job["prompt"].strip(), mode=Mode.I2V, aspect=Aspect.PORTRAIT,
                               tier=Tier.FAST, model=model, start_image=frame, count=1, duration=seconds,
                               resolution="360p" if seconds else None, max_credits=cap)
    (folder / "submitted").touch(exist_ok=False)
    original = settings._read_credit_quote
    try:
        price = protect_omni(cap) if seconds else {}
        try:
            result = await client.generate_video(req=req, project_id=project_id, out_dir=folder, download=True)
        except Exception:
            if "error" in price:
                return price["error"]
            raise
    finally:
        # Each clip has its own duration and cap, even inside a shared browser.
        settings._read_credit_quote = original
    if not result.local_path:
        return "FILE"
    path = Path(result.local_path).resolve()
    if not path.is_relative_to(folder.resolve()) or not path.is_file():
        return "FILE"
    target = folder / "video.mp4"
    if path != target:
        path.rename(target)
    if seconds:
        # Never turn a successful generation into a retry because the optional export failed.
        try:
            remaining = 490 - (asyncio.get_running_loop().time() - started)
            status = await export_720(client, folder, project_id, result.status.media_id, seconds,
                                      timeout=min(135, remaining))
        except Exception as exc:
            status = type(exc).__name__
        with contextlib.suppress(OSError):
            (folder / "export-status.txt").write_text(status)
    return "OK"


async def run_batch(first, reader, reply):
    if not configure(Path(first["folder"])):
        return "CONFIG"
    from gflow_cli.api.client import FlowApiClient
    from gflow_cli.api.image import GenerateImageRequest, Model, Aspect
    from gflow_cli.api.submit_policy import BrowserVisibility
    from gflow_cli.auth import profile_dir
    from gflow_cli.services.model_catalog import check_request_models

    profile = profile_dir("ns-check")
    if first["kind"] == "character":
        # File upload only. Never retry after a partial upload or use prompt generation.
        folder = Path(first["folder"])
        if first["limit"] != 0 or not (folder / "frame.jpg").is_file():
            return "CONFIG"
        async with FlowApiClient(profile_dir=profile, visibility=BrowserVisibility.HEADED,
                                 transport="ui_automation", out_dir=folder) as client:
            project = await client.create_project(title="NextSocial Character " + first["prompt"])
            await client.create_character_from_files(project.project_id, name=first["prompt"],
                                                     portrait=folder / "frame.jpg")
        return "OK"
    video = first["kind"] == "video"
    omni = "omni_seconds" in first
    if video:
        from gflow_cli.api.video import VideoModel
        model = VideoModel.OMNI_1_2_FLASH if omni else VideoModel.VEO_3_1_LITE
    else:
        model = Model.BELUGA_THINKING_MED
        protect_image(lambda: lock)
    check_request_models(profile, [model])
    async with FlowApiClient(profile_dir=profile, visibility=BrowserVisibility.HEADED,
                             transport="ui_automation", out_dir=Path(first["folder"])) as client:
        project = await client.create_project(title="NextSocial " + Path(first["folder"]).name[:8])
        job = first
        while True:
            if (job["kind"] != first["kind"] or ("omni_seconds" in job) != omni
                    or (not omni and job["limit"] != first["limit"]) or (not video and job["limit"] != 0)):
                return "INVALID"
            folder = Path(job["folder"])
            lock = folder / "submitted"
            if lock.exists():
                return "DUPLICATE"
            if video:
                code = await video_shot(client, project.project_id, job, model)
                if code != "OK":
                    return code
            else:
                ref = folder / "frame.jpg"
                req = GenerateImageRequest(prompt=" ".join(job["prompt"].split()), model=model,
                                           aspect=Aspect.PORTRAIT, count=1,
                                           ref_paths=(ref,) if ref.is_file() else ())
                image = await client.generate_image(project_id=project.project_id, req=req)
                if not lock.exists():
                    return "FAILED"
                await client.download_image(image, folder / "image.png")
            reply("OK")
            line = await asyncio.to_thread(reader.readline)
            if not line:
                return None
            job = json.loads(line)


if __name__ == "__main__":
    reader = sys.stdin.buffer
    job = json.loads(reader.readline())
    if sys.argv[1:] == ["--batch"] or "omni_seconds" in job or job["kind"] == "character":
        output = sys.stdout

        def reply(code):
            print("RESULT:" + code, file=output, flush=True)

        # Windows -I ignores PYTHONUTF8. Flow logs Unicode model labels before submission.
        with open(os.devnull, "w", encoding="utf-8", errors="backslashreplace") as sink, \
                contextlib.redirect_stdout(sink), contextlib.redirect_stderr(sink):
            try:
                error = asyncio.run(run_batch(job, reader, reply))
            except ImageGuardStopped:
                error = "PRICE"
            except SystemExit as exc:
                error = "UPLOAD_CONSENT" if exc.code == 46 else "FAILED"
            except Exception as exc:
                error = type(exc).__name__
                if error == "ModelQuotaReachedError" and getattr(exc, "resets_at", None):
                    error += "|" + str(exc.resets_at)
            if error:
                reply(error)
    else:
        print("RESULT:" + generate(Path(job["folder"]), job["kind"], job["prompt"].strip(), job["limit"], job.get("omni_seconds")))
