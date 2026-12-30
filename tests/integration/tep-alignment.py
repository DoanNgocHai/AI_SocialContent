"""Check actual offline word alignment and isolation after a one-scene edit."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import re
import tempfile

lines = json.loads(Path("/tmp/lines.json").read_text(encoding="utf8"))
with tempfile.TemporaryDirectory() as folder:
    os.chdir(folder)
    cues = []
    start = 0
    with open("audio.raw", "wb") as track:
        for i, row in enumerate(lines):
            pcm = Path(f"/voices/s{i}.pcm").read_bytes() if "--pcm" in sys.argv else subprocess.check_output([
                "ffmpeg", "-v", "error", "-i", f"/voices/s{i}.wav",
                "-af", "aresample=16000,apad=pad_len=3200", "-ac", "1",
                "-f", "s16le", "pipe:1",
            ])
            duration = (len(pcm)+31)//32
            track.write(pcm.ljust(duration*32, b"\0"))
            cues.append(dict(ordinal=i, startMs=start, durationMs=duration,
                             narration=" ".join(row), voiced=True))
            start += duration

    def render():
        Path("cues.json").write_text(json.dumps(cues))
        subprocess.run(["python3.11", "-I", "/app/scripts/word-subtitles.py", "--board"], check=True)
        hashes = []
        for i, cue in enumerate(cues):
            content = Path(f"shot-{i}.ass").read_bytes()
            assert content.count(b"43E7FF") == len(cue["narration"].split()), i
            hashes.append(hashlib.sha256(content).digest())
        return hashes

    before = render()
    if "--timing" in sys.argv:
        rows = []
        for cue in cues:
            ass = Path(f"shot-{cue['ordinal']}.ass").read_text(encoding="utf8")
            starts = []
            for event in ass.splitlines():
                if event.startswith("Dialogue:") and "43E7FF" in event:
                    h, m, s, cs = map(int, re.split("[:.]", event.split(",")[1]))
                    starts.append(((h*3600 + m*60 + s)*100 + cs)*10)
            assert len(starts) == len(cue["narration"].split())
            rows.append({**cue, "starts": starts})
        print(json.dumps(rows))
        sys.exit(0)
    cues[0]["narration"] = cues[0]["narration"].rstrip("!") + "."
    after = render()
    assert before[0] != after[0] and before[1:] == after[1:]
    print("PASS word highlights", sum(len(c["narration"].split()) for c in cues),
          "durationMs", start, "isolated edit")
