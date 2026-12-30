"""Optional loopback-only bridge for the local NextSocial operator."""
import base64
import http.client
import hashlib
import json
import os
from pathlib import Path
import re
import ssl
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORTRAIT = __name__ == "__main__" and sys.argv[1:2] == ["--tep-portrait"]
WORKSPACE = sys.argv[2] if PORTRAIT else None
ORIGIN = "http://127.0.0.1:33006" if PORTRAIT else "https://localhost:44409"
ENDPOINT = "/api/v1/flow-local"
BUSY = threading.Lock()
LIMIT = 15 * 1024 * 1024


def validate(data):
    if isinstance(data, dict) and data.get("kind") == "character":
        if (data.keys() != {"plan", "id", "slot", "prompt", "kind", "image", "limit", "confirmed"}
                or data["confirmed"] is not True or data["slot"] != 0
                or not re.fullmatch(r"[\w][\w .'-]{0,39}", data["prompt"])):
            raise ValueError()
        data = {k: v for k, v in data.items() if k != "confirmed"}
    if not isinstance(data, dict) or data.keys() - ({"plan", "id", "slot", "prompt", "kind", "image", "reference", "limit", "batch", "last", "omni"} | ({"sheet"} if PORTRAIT else set())):
        raise ValueError()
    if PORTRAIT:
        keys = {"plan", "id", "slot", "prompt", "kind", "limit"}
        if "reference" in data:
            if data.get("sheet") is not True:
                raise ValueError()
            keys.update(("sheet", "reference"))
        if (set(data) != keys
                or data["kind"] != "image" or data["slot"] != 0
                or data["plan"] != f"workspaces/{WORKSPACE}/studio-ai/portrait"):
            raise ValueError()
    elif not re.fullmatch(r"workspaces/[a-zA-Z0-9_-]{1,80}/studio-ai/plan/[0-9a-f-]{36}/[0-9]{1,9}", data["plan"]):
        raise ValueError()
    if not re.fullmatch(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}", data["id"]):
        raise ValueError()
    if type(data["slot"]) is not int or data["slot"] not in range(6):
        raise ValueError()
    kind = data["kind"]
    if "batch" in data or "last" in data:
        if ("batch" not in data or type(data.get("last")) is not bool
                or not re.fullmatch(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}", data["batch"])):
            raise ValueError()
    if type(data["limit"]) is not int:
        raise ValueError()
    if "omni" in data:
        quote = data["omni"]
        if (kind != "video" or not isinstance(quote, dict)
                or set(quote) != {"id", "seconds", "total", "confirmed", "index"}
                or quote["confirmed"] is not True
                or not re.fullmatch(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}", quote["id"])):
            raise ValueError()
        seconds, index = quote["seconds"], quote["index"]
        if (not isinstance(seconds, list) or not 1 <= len(seconds) <= 500
                or any(type(n) is not int or not 3 <= n <= 10 for n in seconds)
                or type(index) is not int or not 0 <= index < len(seconds)
                or type(quote["total"]) is not int or quote["total"] != sum(seconds)
                or data["limit"] != seconds[index]
                or ("batch" in data and (data["batch"] != quote["id"]
                    or data["last"] != (index == len(seconds) - 1)))):
            raise ValueError()
    elif data["limit"] not in ((0,10,20,50) if kind=="video" else (0,)):
        raise ValueError()
    prompt = data["prompt"].strip()
    if (kind not in ("image", "video", "character") or not prompt or prompt.startswith("-") or "\0" in prompt
            or len(prompt) > (1600 if kind == "image" else 600)):
        raise ValueError()
    if kind == "image":
        if "image" in data:
            raise ValueError()
        if "reference" not in data:
            return None
        key = "reference"
    else:
        if "reference" in data:
            raise ValueError()
        key = "image"
    if not isinstance(data[key], str) or len(data[key]) > 320000:
        raise ValueError()
    raw = base64.b64decode(data[key], validate=True)
    if not raw.startswith(b"\xff\xd8\xff") or not raw.endswith(b"\xff\xd9"):
        raise ValueError()
    return raw


def remember_sheet(key, job_id, pending):
    pointer = Path("sheets", WORKSPACE, key + (".pending" if pending else ""))
    pointer.parent.mkdir(parents=True, exist_ok=True)
    temp = pointer.with_suffix(".writing")
    temp.write_text(job_id, "ascii")
    temp.replace(pointer)


def sheet_action(data):
    key = data.get("portrait")
    if not re.fullmatch("[0-9a-f]{64}", key or ""):
        raise ValueError()
    pointer = Path("sheets", WORKSPACE, key)
    pending = pointer.with_suffix(".pending")
    if data["action"] == "pending" and set(data) == {"plan", "action", "portrait"}:
        if not pending.is_file():
            return 404, "EMPTY"
        identifier = pending.read_text("ascii")
        if not re.fullmatch(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}", identifier):
            raise ValueError()
        return 200, identifier
    if data["action"] in ("approve", "review", "discard") and set(data) == {"plan", "action", "portrait", "id"}:
        job_id = data["id"]
    elif data["action"] == "load" and set(data) == {"plan", "action", "portrait"}:
        if not pointer.is_file():
            return 404, "EMPTY"
        job_id = pointer.read_text("ascii")
    else:
        raise ValueError()
    if not re.fullmatch(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}", job_id):
        raise ValueError()
    folder = Path("jobs", job_id)
    marker = folder / "sheet-owner"
    if not marker.is_file() or marker.read_text("ascii") != WORKSPACE + "/" + key:
        return 404, "EMPTY"
    image = folder / "image.png"
    if not image.is_file() or not 12 < image.stat().st_size <= LIMIT:
        return 404, "FILE"
    if data["action"] == "load":
        return 200, image.read_bytes()
    if not pending.is_file() or pending.read_text("ascii") != job_id:
        return 409, "STALE"
    if data["action"] == "review":
        return 200, image.read_bytes()
    if data["action"] == "approve":
        remember_sheet(key, job_id, False)
    pending.unlink(missing_ok=True)
    return 200, "OK"


def permitted(plan, cookie):
    session = re.search(r"(?:^|;\s*)(nextsocial_session=[0-9a-f]{64})(?:;|$)", cookie)
    if not session:
        return False
    if PORTRAIT:
        if plan != f"workspaces/{WORKSPACE}/studio-ai/portrait":
            return False
        conn = http.client.HTTPConnection("127.0.0.1", 44006, timeout=6)
        try:
            conn.request("GET", "/api/v1/workspaces/" + WORKSPACE, headers={"Cookie": session[1]})
            response = conn.getresponse()
            if response.status != 200:
                return False
            view = json.loads(response.read())
            return view["id"] == WORKSPACE and view["role"] == "OWNER"
        except (OSError, http.client.HTTPException, ValueError, TypeError, KeyError):
            return False
        finally:
            conn.close()
    context = ssl.create_default_context(cafile="localhost.crt")
    conn = http.client.HTTPSConnection("localhost", 44409, context=context, timeout=6)
    try:
        conn.request("GET", "/api/v1/" + plan, headers={"Cookie": session[1]})
        return conn.getresponse().status == 200
    except OSError:
        return False
    finally:
        conn.close()


class FlowBatch:
    """Called under BUSY. Close on idle, session change, stop, or any error."""
    process = timer = key = None

    def close(self):
        if self.timer:
            self.timer.cancel()
            self.timer = None
        proc, self.process, self.key = self.process, None, None
        if proc:
            try:
                proc.stdin.close()
            except OSError:
                pass
            try:
                proc.wait(timeout=6)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()
            proc.stdout.close()

    def expire(self, token):
        with BUSY:
            if self.timer is token:
                self.close()

    def run(self, key, payload):
        if self.key != key:
            self.close()
            self.process = subprocess.Popen([sys.executable, "-I", "-X", "utf8", "generate.py", "--batch"],
                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
            self.key = key
        if self.timer:
            self.timer.cancel()
        proc = self.process
        video = payload.get("kind") == "video"
        timeout = 540 if video else 270
        deadline = threading.Timer(timeout, proc.kill)
        deadline.daemon = True
        deadline.start()
        try:
            proc.stdin.write(json.dumps(payload).encode() + b"\n")
            proc.stdin.flush()
            line = proc.stdout.readline(128)
            if not deadline.is_alive():
                raise subprocess.TimeoutExpired("batch", timeout)
        finally:
            deadline.cancel()
        timer = threading.Timer(90 if video else 20, lambda: self.expire(timer))
        self.timer = timer
        timer.daemon = True
        timer.start()
        return subprocess.CompletedProcess([], 0, line if line.startswith(b"RESULT:") else b"")


batch = FlowBatch()


def reserve_clip(data, owner):
    # Persist a slot before launching Flow. Never replay a possibly charged clip.
    quote = data["omni"]
    index = quote["index"]
    folder = Path("jobs", "omni-" + quote["id"])
    scope = json.dumps([data["plan"], quote["seconds"]]).encode()
    stamp = hashlib.sha256(owner + scope).digest()
    if index == 0:
        folder.mkdir(parents=True)
        (folder / "scope").write_bytes(stamp)
    elif not (folder / f"{index-1}.ok").exists() or (folder / "scope").read_bytes() != stamp:
        raise FileExistsError()
    (folder / f"{index}.reserved").touch(exist_ok=False)
    return folder / f"{index}.ok"


def execute(data, frame, owner=None):
    folder = Path("jobs", data["id"]).resolve()
    try:
        folder.mkdir(parents=True)
        done = reserve_clip(data, owner) if "omni" in data else None
    except FileExistsError:
        return 409, "DUPLICATE"
    video = data["kind"] == "video"
    if frame:
        name = folder.name + ".jpg" if video and ("batch" in data or done) else "frame.jpg"
        (folder / name).write_bytes(frame)
    payload = {k: data[k] for k in ("prompt", "kind", "limit")}
    payload["folder"] = str(folder)
    if done:
        payload["omni_seconds"] = data["limit"]
    try:
        if "batch" in data:
            mode = "omni" if done else data["kind"]
            result = batch.run((owner, data["plan"], data["batch"], mode), payload)
        else:
            batch.close()
            result = subprocess.run([sys.executable, "-I", "-X", "utf8", "portrait-generate.py" if PORTRAIT else "generate.py"],
                input=json.dumps(payload).encode(), stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                timeout=540 if video else 270)
    except OSError:
        return 502, "FAILED"
    except subprocess.TimeoutExpired:
        return 504, "TIMEOUT"
    code = result.stdout.decode("utf8", "replace").strip().split("RESULT:")[-1]
    if result.returncode or code != "OK":
        if code in {"UPLOAD_CONSENT", "UploadConsentRequiredError"}:
            return 422, "UPLOAD_CONSENT"
        if code == "InsufficientCreditsError":
            return 422, "BALANCE"
        if code in {"PRICE_CHECK", "PRICE_UNKNOWN", "PRICE_CHANGED"} or re.fullmatch(r"PRICE_HIGH\|[0-9]{1,8}", code):
            return 422, code
        if re.search("credit|price", code, re.I):
            return 422, "PRICE"
        if code == "ProfileLockedError":
            return 409, "BUSY"
        if re.search("profile|auth|login", code, re.I):
            return 422, "LOGIN"
        if code.partition("|")[0] == "ModelQuotaReachedError":
            estimate = code.partition("|")[2]
            if re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)", estimate):
                return 429, "MODEL_QUOTA|" + estimate
            return 429, "MODEL_QUOTA"
        if code == "RateLimitError":
            return 429, "RATE_LIMIT"
        if code in {"UiSelectorDriftError", "FlowHostMigratedError", "FlowAgentUiError"}:
            return 422, "FLOW_UI"
        return 502, "FAILED"
    if data["kind"] == "character":
        return 200, "REGISTERED"
    path = folder / ("video.mp4" if video else "image.png")
    if done and (folder / "video-720p.mp4").is_file():
        path = folder / "video-720p.mp4"
    if not path.is_file() or not 12 < path.stat().st_size <= LIMIT:
        return 422, "FILE"
    media = path.read_bytes()
    if not (media[4:8] == b"ftyp" if video else media.startswith(b"\x89PNG\r\n\x1a\n")):
        return 422, "FILE"
    if done:
        done.touch(exist_ok=False)
    if PORTRAIT and data.get("sheet") and frame:
        key = hashlib.sha256(frame).hexdigest()
        (folder / "sheet-owner").write_text(WORKSPACE + "/" + key, "ascii")
        remember_sheet(key, data["id"], True)
    return 200, media


class Local(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def valid(self):
        return (self.headers.get("Origin") == ORIGIN
                and self.headers.get("Host") == ("127.0.0.1:44413" if PORTRAIT else "localhost:44410")
                and self.path == ENDPOINT)

    def reply(self, status, data=""):
        body = data if isinstance(data, bytes) else data.encode()
        self.send_response(status)
        self.send_header("Access-Control-Allow-Origin", ORIGIN)
        self.send_header("Access-Control-Allow-Credentials", "true")
        self.send_header("Access-Control-Allow-Headers", "content-type,x-nextsocial")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Expose-Headers", "X-Flow-Batch, X-Flow-Omni, X-Flow-Video-Batch")
        self.send_header("X-Flow-Video-Batch", "1")
        self.send_header("X-Flow-Omni", "360p-v1")
        self.send_header("X-Flow-Batch", "1")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", "application/octet-stream")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.reply(204 if self.valid() else 403)

    def do_POST(self):
        if not self.valid() or self.headers.get("X-NextSocial") != "1" or self.headers.get_content_type() != "application/json":
            return self.reply(403)
        try:
            self.connection.settimeout(12)
            size = int(self.headers["Content-Length"])
            if not 0 < size <= 350000:
                return self.reply(413)
            data = json.loads(self.rfile.read(size))
            if data == {"check": True}:
                return self.reply(200, "gflow-2")
            if not PORTRAIT and isinstance(data, dict) and data.keys() == {"plan", "closeVideo"}:
                owner = hashlib.sha256(self.headers.get("Cookie", "").encode()).digest()
                with BUSY:
                    if batch.key and batch.key[:3] == (owner, data["plan"], data["closeVideo"]) and batch.key[3] in ("video", "omni"):
                        batch.close()
                return self.reply(204)
            if PORTRAIT and isinstance(data, dict) and "action" in data:
                if not permitted(data["plan"], self.headers.get("Cookie", "")):
                    return self.reply(403)
                if not BUSY.acquire(blocking=False):
                    return self.reply(409, "BUSY")
                try:
                    return self.reply(*sheet_action(data))
                except OSError:
                    return self.reply(500, "FILE")
                finally:
                    BUSY.release()
            frame = validate(data)
        except (ValueError, TypeError, AttributeError, KeyError, RecursionError):
            return self.reply(400)
        if not permitted(data["plan"], self.headers.get("Cookie", "")):
            return self.reply(403)
        if not BUSY.acquire(blocking=False):
            return self.reply(409, "BUSY")
        keep = False
        try:
            owner = hashlib.sha256(self.headers.get("Cookie", "").encode()).digest()
            status, result = execute(data, frame, owner)
            if status == 200 and not permitted(data["plan"], self.headers.get("Cookie", "")):
                return self.reply(403)
            self.reply(status, result)
            keep = status == 200 and data.get("last") is False
        finally:
            try:
                if not keep:
                    batch.close()
            finally:
                BUSY.release()


if __name__ == "__main__":
    if Path.cwd() != Path(__file__).resolve().parent:
        raise SystemExit("Run in private directory")
    if PORTRAIT:
        if not re.fullmatch(r"[a-zA-Z0-9_-]{3,80}", WORKSPACE):
            raise SystemExit("Invalid workspace")
        ThreadingHTTPServer(("127.0.0.1", 44413), Local).serve_forever()
        raise SystemExit()
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain("localhost.crt", "localhost.key")
    server = ThreadingHTTPServer(("127.0.0.1", 44410), Local)
    server.socket = ctx.wrap_socket(server.socket, server_side=True)
    server.serve_forever()
