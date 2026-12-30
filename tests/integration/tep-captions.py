"""Visible word timing fixture for the Tép export. No model download."""
from pathlib import Path
import importlib.util
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("words", root / "scripts/word-subtitles.py")
words = importlib.util.module_from_spec(spec)
spec.loader.exec_module(words)
np = words.np
episode = root / ".local/tep-test" / ("docker-voice.mp4" if "--docker" in sys.argv else "episode.mp4")

with tempfile.TemporaryDirectory() as cwd:
    def decode(*args):
        return subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(episode),
                                        "-t", "2.64", *args, "pipe:1"], cwd=cwd)

    audio = np.frombuffer(decode("-ar", "16000", "-ac", "1", "-f", "s16le"),
                          dtype="<i2").astype(float) / 32768
    text = "Is the glass leaking? Look closely."
    assert text in decode("-map", "0:s:0", "-f", "srt").decode()
    tokens = text.split()
    events = words.highlight(tokens, [0, 18, 32, 65, 124, 156, 264], audio, 0, 264,
                             [g[2] for g in words.phrases(tokens)])
    assert sum("43E7FF" in event for event in events) == len(tokens)
    Path(cwd, "fixture.ass").write_text(words.HEADER + "\n".join(events) + "\n", encoding="utf8")
    def frames(effect):
        data = decode("-vf", "fps=10," + effect + "crop=720:200:0:840,format=rgb24",
                      "-f", "rawvideo")
        return np.frombuffer(data, dtype=np.uint8).reshape(-1, 200, 720, 3)
    before = frames("")
    after = frames("ass=fixture.ass,")
    yellow = ((after[..., 0] > 200) & (after[..., 1] > 170) & (after[..., 2] < 125)
              & (before != after).any(axis=-1))
    centers = [round(np.where(mask)[1].mean()/20) for mask in yellow if mask.sum() > 50]
    assert len(set(centers)) >= 3, centers
    print("PASS Tép highlighted words on rendered frames with fixture timestamps")
