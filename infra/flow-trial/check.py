"""Offline only. Keep the CLI verb fixed and pass no credentials to the container."""
import base64
import hashlib
import importlib.metadata as metadata
import json
import os
from pathlib import Path
import socket
import subprocess
import sys

from gflow_cli.config import get_settings


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


cfg = get_settings()
require(os.getuid() == 65534 and os.statvfs("/").f_flag & os.ST_RDONLY, "unsafe user or root")
require(set(os.listdir("/sys/class/net")) == {"lo"}, "external interface")
require(not cfg.update_check and cfg.history_prompts == "redacted" and cfg.max_credits == 0, "unsafe defaults")
require(os.environ.get("GFLOW_CLI_TELEMETRY") == "0", "telemetry")
require(str(cfg.home) == "/tmp/home/gflow" and not cfg.home.exists(), "unexpected profile")
require(metadata.version("gflow-cli") == "0.124.0", "unexpected version")
expected = dict(line.split()[0].split("==") for line in Path("/locked.txt").read_text().splitlines())
expected["pip"] = "26.3.1"
require({d.name: d.version for d in metadata.distributions()} == expected, "dependency drift")
with socket.socket() as s:
    s.settimeout(1)
    require(s.connect_ex(("192.0.2.1", 443)) != 0, "network available")
scenes = json.load(sys.stdin)
require(len(scenes) == 6, "need six scenes")
catalog = json.loads(subprocess.check_output(["gflow", "models", "--json"], timeout=20))
models = {m["name"] for m in catalog["video"]["models"]}
plans = []
for i, scene in enumerate(scenes, 1):
    frame = Path(f"scene-{i:02}.png")
    data = base64.b64decode(scene["png"], validate=True)
    require(data.startswith(b"\x89PNG\r\n\x1a\n") and len(data) < 5000000, "invalid frame")
    frame.write_bytes(data)
    options = []
    for model, duration, name in [("omni-1.2-flash",10,"omni_1_2_flash"), ("veo-lite",8,"veo_3_1_lite")]:
        require(name in models, "unknown model")
        args = ["gflow", "request-key", "--json", "--", "video", "i2v", str(frame), scene["prompt"],
                "--model", model, "--duration", str(duration), "--aspect", "9:16", "--resolution", "720p"]
        result = json.loads(subprocess.check_output(args, timeout=20))
        p = result["params"]
        require(result["path"] == "video i2v" and p["model"] == name and p["duration"] == duration
                and p["initial_frame"]["sha256"] == hashlib.sha256(data).hexdigest()
                and p["prompt"] == scene["prompt"] and p["aspect"] == "9:16" and p["resolution"] == "720p"
                and p["count"] == 1, "incorrect mapping")
        options.append(dict(model=model, duration=duration, key=result["sha256"]))
    plans.append(options)
require(len({o["key"] for pair in plans for o in pair}) == 12, "duplicate keys")
require(not list(cfg.home.rglob("telemetry.db")) and not list(cfg.home.rglob("update_check.json")), "unexpected local data")
print(json.dumps(plans))
