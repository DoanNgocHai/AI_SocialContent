"""Align Vietnamese Studio mov_text subtitles locally. No transcription or network."""
import argparse
import json
import sys
import re
import subprocess
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel
from faster_whisper.tokenizer import Tokenizer
from faster_whisper.audio import decode_audio


def cs(time):
    hours, minutes, seconds, ms = map(int, re.split("[:,]", time))
    return (3600 * hours + 60 * minutes + seconds) * 100 + round(ms / 10)


def stamp(n):
    return f"{n//360000}:{n//6000%60:02}:{n//100%60:02}.{n%100:02}"


def align(model, tokenizer, samples, words):
    # Use byte token boundaries of the supplied text, including attached punctuation.
    tokens = [tokenizer.encode(" " + w) for w in words]
    if not all(tokens) or sum(map(len, tokens)) > 440:
        raise ValueError("Invalid or oversized cue")
    features = model.feature_extractor(samples)
    result = model.model.align(model.encode(features), tokenizer.sot_sequence,
                               [sum(tokens, [])], round(len(samples)/160), median_filter_width=5)[0]
    indices, times = np.array(result.alignments).T
    changes = times[np.r_[True, np.diff(indices) != 0]] * 2
    boundaries = np.cumsum([0] + list(map(len, tokens)))
    return [int(changes[i]) for i in boundaries]


def highlight(words, ticks, samples, a, b, groups):
    events = []
    group_index = 0
    # Keep a visible interval even for collapsed token boundaries.
    hold = min(8, (b-a)//len(words))
    if hold < 4:
        raise ValueError("Too many words for this cue")
    # Hold the first phrase in white during a quiet lead-in. Keep internal
    # Whisper boundaries relative to the original, untrimmed audio.
    frames = samples[:len(samples)//160*160].reshape(-1, 160)
    loud = np.flatnonzero(np.max(np.abs(frames), axis=1) > 0.012)
    lead = int(loud[0]) if len(loud) and loud[0] >= 8 else 0
    ticks[0] = min(lead, b-a-len(words)*hold)
    if ticks[0]:
        events.append(f"Dialogue: 0,{stamp(a)},{stamp(a+ticks[0])},Text,,0,0,0,,{groups[0]}")
    for i in range(1, len(words)):
        ticks[i] = max(ticks[i-1]+hold, min(ticks[i], b-a-(len(words)-i)*hold))
    ticks[-1] = b-a
    index = 0
    while index < len(words):
        text = groups[group_index]
        group_index += 1
        spans = list(re.finditer(r"\S+", text.replace(r"\N", "  ")))
        if not spans or [m.group() for m in spans] != words[index:index+len(spans)]:
            raise ValueError("Layout differs from narration")
        for m in spans:
            lo, hi = m.span()
            start, end = ticks[index:index+2]
            index += 1
            # Do not light the final word through a trailing speech pause.
            active_end = end
            if end-start > 32:
                frames = samples[start*160:end*160]
                frames = frames[:len(frames)//160*160].reshape(-1, 160)
                loud = np.flatnonzero(np.max(np.abs(frames),axis=1) > 0.012)
                if len(loud) and len(frames)-loud[-1] > 10:
                    active_end = min(end, start+max(hold, int(loud[-1])+4))
            lit = text[:lo] + r"{\c&H43E7FF&}" + text[lo:hi] + r"{\c&HFFFFFF&}" + text[hi:]
            for left, right, label in [(start,active_end,lit), (active_end,end,text)]:
                if right > left:
                    events.append(f"Dialogue: 0,{stamp(a+left)},{stamp(a+right)},Text,,0,0,0,,{label}")
    return events


HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 720
PlayResY: 1280
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Text,DejaVu Sans,46,&H00FFFFFF,&H00FFFFFF,&H00181007,&H80000000,-1,0,0,0,100,100,0,0,1,3,2,2,65,65,262,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""


def phrases(words):
    # Prefer clause boundaries. Never shift the line break as the highlight moves.
    i = 0
    while i < len(words):
        remaining = len(words)-i
        choices = []
        for n in range(1, min(remaining, 9)+1):
            part = words[i:i+n]
            for j in range(1, n+1):
                lines = [" ".join(part[:j]), " ".join(part[j:])]
                longest = max(map(len, lines))
                if longest > 21 and n > 1:
                    continue
                cost = abs(7-n) + (4 if remaining-n in (1, 2) else 0)
                if n == remaining or re.search(r"[,.!?;:…]$", part[-1]):
                    cost -= 4
                if any(re.search(r"[.!?;]$", w) for w in part[:-1]):
                    cost += 5
                cost += abs(len(lines[0])-len(lines[1]))/18 if j<n else -1
                choices.append((cost, n, r"\N".join(filter(None,lines))))
        _, n, text = min(choices)
        yield i, i+n, text
        i += n


def board(model_dir=Path("/models/whisper-small")):
    cues = json.loads(Path("cues.json").read_text(encoding="utf8"))
    pcm = np.fromfile("audio.raw", dtype="<i2").astype(np.float32)/32768
    model = None
    if model_dir.is_dir() and (model_dir/"model.bin").is_file() and any(c["voiced"] for c in cues):
        try:
            model = WhisperModel(str(model_dir), device="cpu", compute_type="int8",
                                 cpu_threads=4, local_files_only=True)
            tok = Tokenizer(model.hf_tokenizer, True, task="transcribe", language="vi")
        except (RuntimeError, ValueError, OSError):
            model = None
    for cue in cues:
        start, ms = cue["startMs"], cue["durationMs"]
        samples = pcm[start*16:(start+ms)*16]
        # Neutralize user-supplied ASS overrides and forced line breaks.
        words = cue["narration"].translate(str.maketrans("\\{}", "＼｛｝")).split()
        duration = max(1, round(ms/10))
        groups = list(phrases(words))
        events = []
        if (model and words and cue["voiced"] and 40*len(words) <= ms <= 29000
                and np.max(np.abs(samples)) > .012):
            try:
                ticks = align(model, tok, samples, words)
                events = highlight(words, ticks, samples, 0, duration, [g[2] for g in groups])
            except (RuntimeError, ValueError, IndexError, OverflowError):
                events = []
        if not events:
            for left, right, text in groups:
                a, b = round(duration*left/len(words)), round(duration*right/len(words))
                if b > a:
                    events.append(f"Dialogue: 0,{stamp(a)},{stamp(b)},Text,,0,0,0,,{text}")
        Path(f"shot-{int(cue['ordinal'])}.ass").write_text(HEADER+"\n".join(events)+"\n", encoding="utf8")
    print("READY")


def run(source, layout, output):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(source),
                                   "-map", "0:s:0", "-f", "srt", "-"]).decode().strip()
    audio = decode_audio(str(source), sampling_rate=16000)
    model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4,
                         local_files_only=True)
    tok = Tokenizer(model.hf_tokenizer, True, task="transcribe", language="vi")
    header, *rows = layout.read_text(encoding="utf8").split("Dialogue: ")
    groups = []
    for row in rows:
        text = re.sub(r"\{[^}]*\}", "", row.strip().split(",", 9)[9])
        if any(x in text.replace(r"\N", "") for x in "{}\\"):
            raise ValueError("Unsupported ASS markup")
        groups.append(text)
    events = []
    group_index = 0
    for entry in re.split(r"\r?\n\r?\n", raw):
        number, interval, *lines = entry.splitlines()
        a, b = map(cs, interval.split(" --> "))
        words = " ".join(lines).split()
        samples = audio[a*160:b*160]
        ticks = align(model, tok, samples, words)
        count = 0
        first = group_index
        while count < len(words):
            count += len(groups[group_index].replace(r"\N"," ").split())
            group_index += 1
        events.extend(highlight(words,ticks,samples,a,b,groups[first:group_index]))
    if group_index != len(groups) or not events:
        raise ValueError("Unused subtitle groups")
    with output.open("x", encoding="utf8") as f:
        f.write(header + "\n".join(events) + "\n")
    print("groups",group_index,"highlights",sum("43E7FF" in s for s in events))


if __name__ == "__main__":
    if sys.argv[1:] == ["--board"]:
        board()
        sys.exit(0)
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("layout", type=Path)
    parser.add_argument("output", type=Path)
    run(**vars(parser.parse_args()))
