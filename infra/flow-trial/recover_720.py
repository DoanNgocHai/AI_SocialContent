"""Local operator only. Recover one existing download without generating another clip."""
import argparse
import asyncio
import contextlib
import hashlib
import json
import os
import sqlite3
import sys
from pathlib import Path
from uuid import UUID

import generate


def clips():
    root = Path("jobs").resolve()
    db = Path("private/gflow.db").resolve()
    if db.exists():
        with contextlib.closing(sqlite3.connect(db.as_uri() + "?mode=ro", uri=True)) as conn:
            rows = conn.execute("""SELECT a.flow_project_id, a.flow_media_id, a.duration_seconds,
                                    l.path, l.sha256 FROM assets a JOIN local_files l ON l.asset_id=a.id
                                    WHERE a.profile_name='ns-check' AND a.model='omni_1_2_flash'
                                    AND a.duration_seconds BETWEEN 3 AND 10 ORDER BY a.created_at""")
            for project, media, seconds, path, sha in rows:
                source = Path(path).resolve()
                if (source.parent.parent == root and source.name == "video.mp4" and source.is_file()
                        and seconds == int(seconds)):
                    yield source.parent, dict(project=project, media=media, seconds=int(seconds), sha256=sha)
    for manifest in root.glob("*/omni.json"):
        if manifest.resolve().parent.parent == root:
            yield manifest.parent, json.loads(manifest.read_text())


async def retry(folder, ref):
    if not generate.configure(folder):
        return "CONFIG"
    from gflow_cli.api.client import FlowApiClient
    from gflow_cli.api.submit_policy import BrowserVisibility
    from gflow_cli.auth import profile_dir

    source = folder / "video.mp4"
    if not source.is_file() or hashlib.sha256(source.read_bytes()).hexdigest() != ref["sha256"]:
        return "MISMATCH"
    if (folder / "video-720p.mp4").exists():
        return "EXISTS"
    async with FlowApiClient(profile_dir=profile_dir("ns-check"), visibility=BrowserVisibility.HEADED,
                             transport="ui_automation", out_dir=folder) as client:
        return await generate.export_720(client, folder, ref["project"], ref["media"], ref["seconds"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--job", type=UUID)
    args = parser.parse_args()
    os.chdir(Path(os.environ["LOCALAPPDATA"]) / "NextSocial-Flow-Check")
    records = dict(clips())
    if not args.job:
        for folder, meta in records.items():
            print(folder.name, meta["seconds"], "720p" if (folder / "video-720p.mp4").exists() else "360p")
    else:
        folder = Path("jobs", str(args.job)).resolve()
        if folder not in records:
            sys.exit("UNKNOWN")
        try:
            with open(os.devnull, "w", encoding="utf8") as sink, contextlib.redirect_stdout(sink), contextlib.redirect_stderr(sink):
                result = asyncio.run(retry(folder, records[folder]))
        except Exception as exc:
            sys.exit(type(exc).__name__)
        if result not in ("OK", "EXISTS"):
            sys.exit(result)
        print(folder / "video-720p.mp4")
