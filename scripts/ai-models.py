"""Download pinned local models. Run from the repository root with Python 3."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

root = Path(".local/ai/models")
root.mkdir(exist_ok=True, parents=True)


def fetch(url, path, digest=None):
    path.parent.mkdir(exist_ok=True, parents=True)
    if not path.exists():
        temp = path.with_suffix(path.suffix + ".part")
        subprocess.run(["curl", "-fsSL", "--retry", "3", "-C", "-", url+"?download=true", "-o", str(temp)], check=True)
    else:
        temp = path
    if digest:
        with temp.open("rb") as source:
            if hashlib.file_digest(source, "sha256").hexdigest() != digest:
                raise ValueError(f"Unexpected checksum for {path}")
    if temp != path:
        temp.rename(path)
    print(path, flush=True)


if sys.argv[1:] == ["--whisper-only"]:
    whisper = "https://huggingface.co/Systran/faster-whisper-small/resolve/536b0662742c02347bc0e980a01041f333bce120/"
    target = Path(".local/models/whisper-small")
    for filename, checksum in {
        "config.json": "b55496ac7940a7ae47d2c01eab40edfd8701feec1229d9cce3b40014383fb828",
        "tokenizer.json": "fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab",
        "vocabulary.txt": "34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913",
        "model.bin": "3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671",
    }.items():
        fetch(whisper + filename, target / filename, checksum)
    sys.exit(0)

piper = "https://huggingface.co/rhasspy/piper-voices/resolve/6992629d6fdfcf57cbf19cae34e747a532a390f6/vi/vi_VN/vais1000/medium/"
name = "vi_VN-vais1000-medium.onnx"
fetch(piper + name, root / name, "0567643f67b8329a46b3f0b549befc58e1e7e21ef558677768068d23a41d8471")
fetch(piper + name + ".json", root / (name + ".json"))
fetch(piper + "MODEL_CARD", root / "PIPER_CARD")
if sys.argv[1:] == ["--piper-only"]:
    sys.exit(0)

repo = "OpenVINO/LCM_Dreamshaper_v7-int8-ov"
revision = "340a03e5488f36f7f222e6efa29819850ad7e4be"
manifest = json.loads((Path(__file__).with_name("ai-files.json")).read_text())
for file, digest in manifest.items():
    fetch(f"https://huggingface.co/{repo}/resolve/{revision}/{file}", root / "lcm" / file, digest)
small = "Qwen3-0.6B-Q8_0.gguf"
fetch("https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/23749fefcc72300e3a2ad315e1317431b06b590a/" + small, root / small,
      "9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031")
model = "Qwen3-1.7B-Q8_0.gguf"
fetch("https://huggingface.co/Qwen/Qwen3-1.7B-GGUF/resolve/main/" + model, root / model,
      "061b54daade076b5d3362dac252678d17da8c68f07560be70818cace6590cb1a")
