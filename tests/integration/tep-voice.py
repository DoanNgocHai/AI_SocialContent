"""Synthesize the local Tép timing fixture from the project-pinned Piper voice."""
import hashlib
import json
from pathlib import Path
import wave

from piper import PiperVoice

model = Path(".local/ai/models/vi_VN-vais1000-medium.onnx")
with model.open("rb") as weights:
    if hashlib.file_digest(weights, "sha256").hexdigest() != "0567643f67b8329a46b3f0b549befc58e1e7e21ef558677768068d23a41d8471":
        raise ValueError("Wrong Piper model")
voice = PiperVoice.load(str(model))
out = Path(".local/tep-test/vi")
out.mkdir(parents=True, exist_ok=True)
rows = json.loads(Path("reference/curious-character/dew/lines.json").read_text(encoding="utf8"))
for i, parts in enumerate(rows):
    target = out / f"s{i}.wav"
    with wave.open(str(target), "wb") as dest:
        voice.synthesize_wav(" ".join(parts), dest)
    with wave.open(str(target), "rb") as src:
        print(i, round(src.getnframes() / src.getframerate(), 3))
