"""Offline capability check for the NextSocial six-scene Flow workflow."""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CHECK = r'''
import base64, hashlib, json, subprocess, sys, shutil
from importlib.metadata import version
from pathlib import Path

def run(args, expected=0):
    result = subprocess.run(["gflow", *args], capture_output=True, timeout=30)
    if result.returncode != expected:
        raise RuntimeError(f"unexpected exit {result.returncode} for {args[0]}")
    return json.loads(result.stdout or result.stderr)

def key(args):
    return run(["request-key", "--json", "--", *args])

assert version("gflow-cli") == "0.124.0"
assert not Path("/tmp/home/gflow").exists()
images = set()
videos = set()
for i, data in enumerate(json.load(sys.stdin), 1):
    prompt = f"Cảnh {i}: pha cà phê phin.\nWarm morning light. Portrait 9:16."
    args = ["image", "t2i", prompt, "--provider", "flow", "--model", "nano3",
            "--aspect", "9:16", "--resolution", "2k", "-n", "1"]
    task = key(args)
    assert task["path"] == "image t2i"
    assert task["params"] == dict(prompt=prompt, aspect="9:16", resolution="2k",
        provider="flow", count=1, model="BELUGA_THINKING_MED")
    images.add(task["sha256"])
    if i == 1:
        assert key(args)["sha256"] == task["sha256"]
        failure = run(args + ["--json"], 2)["error"]
        assert failure["class"] == "NoProfilesError" and failure["charged"] == "no"
        assert failure["retryable"] is False
        print("Image generation stopped: no profile, not charged, do not retry")
    png = base64.b64decode(data, validate=True)
    assert png.startswith(b"\x89PNG\r\n\x1a\n")
    path = Path(f"scene-{i}.png")
    path.write_bytes(png)
    video = key(["video", "i2v", str(path), "Gentle push in", "--model", "veo-lite",
                 "--aspect", "9:16", "--duration", "8", "--resolution", "720p"])
    params = video["params"]
    assert params["initial_frame"]["sha256"] == hashlib.sha256(png).hexdigest()
    assert params["aspect"] == "9:16" and params["count"] == 1 and params["duration"] == 8
    videos.add(video["sha256"])
assert len(images) == len(videos) == 6
print("PASS 6 distinct multiline image request keys, 6 video keys with matching fixture hashes")
print("Browser in test container:", shutil.which("google-chrome") or shutil.which("chromium"))
print("Offline only. No media generated.")
'''

if __name__ == "__main__":
    import base64

    frames = [
        base64.b64encode((ROOT / f".local/flow-trial/scene-{i:02}.png").read_bytes()).decode()
        for i in range(1, 7)
    ]
    subprocess.run(
        ["docker", "run", "--rm", "-i", "--network", "none", "--read-only",
         "--cap-drop", "ALL", "--security-opt", "no-new-privileges=true",
         "--user", "65534:65534", "--tmpfs", "/tmp:rw,noexec,nosuid,nodev,size=128m,mode=1777",
         "--pids-limit", "48", "--cpus", "2", "--memory", "768m",
         "--entrypoint", "python", "nextsocial-flow:trial", "-I", "-c", CHECK],
        input=json.dumps(frames).encode(), timeout=240, check=True,
    )
