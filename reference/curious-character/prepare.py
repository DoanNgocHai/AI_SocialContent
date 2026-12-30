"""Offline preview from the approved 17-shot voice track. Run at repository root."""
from pathlib import Path
import json, sys
source = Path(sys.argv[1])
out = Path('.local/exports/curious-character')
out.mkdir(parents=True, exist_ok=True)
cues=json.loads((source/'cues.json').read_text())
pcm=(source/'audio.raw').read_bytes()
def stamp(t):
    return f'0:{t//6000:02}:{t//100%60:02}.{t%100:02}'
def cs(t):
    h,m,s=t.split(':')
    return int(m)*6000+round(float(s)*100)
voice=bytearray()
base=0
subs=[]
shots=[]
for n in (1,2,3,7,8,11,16,17):
    cue=cues[n-1]
    start,ms=cue['startMs'],cue['durationMs']
    shots.append(dict(ordinal=n,startMs=base,durationMs=ms))
    voice.extend(pcm[32*start:32*(start+ms)])
    for row in (source/f'shot-{n}.ass').read_text(encoding='utf8').splitlines():
        if not row.startswith('Dialogue:'):
            if n==1:subs.append(row.replace('DejaVu Sans,46','Segoe UI,49').replace('65,65,262','55,55,132'))
            continue
        bits=row.split(',',9)
        for i in (1,2):bits[i]=stamp(cs(bits[i])+base//10)
        subs.append(','.join(bits))
    base+=ms
assert base==27700 and len(voice)==base*32
(out/'voice.raw').write_bytes(voice)
(out/'words.ass').write_text('\n'.join(subs)+'\n',encoding='utf8')
(out/'timeline.json').write_text(json.dumps(dict(durationMs=base,shots=shots)))
