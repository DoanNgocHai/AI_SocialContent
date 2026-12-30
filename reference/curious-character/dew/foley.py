import wave,json,math,random,array,sys
from pathlib import Path
root=Path(sys.argv[1])
scenes=json.loads((root/"timeline.json").read_text())
rate=48000
rng=random.Random(79)
out=[0.0]*(sum(s['duration'] for s in scenes)*480)
def hit(scene,offset,kind,volume):
 start=int(rate*(scenes[scene]['start']/100+offset))
 f=rng.uniform(430,610)
 filt=0
 for j in range(int(rate*.44)):
  t=j/rate
  filt=filt*.88+rng.uniform(-1,1)*.12
  if kind=="drop":
   val=math.sin(math.tau*f*(t+5*t*t))*math.exp(-24*t)*(1-math.exp(-260*t))
  elif kind=="tap":
   val=(filt*3+math.sin(math.tau*165*t)+.5*math.sin(math.tau*1320*t))*math.exp(-52*t)+.18*math.sin(math.tau*1810*t)*math.exp(-14*t)
  else:val=filt*math.sin(math.pi*t/.44)**2
  if start+j<len(out):out[start+j]+=volume*val
for i,t,kind,v in [(0,.21,"drop",.068),(1,1.48,"drop",.073),(2,1.15,"tap",.08),(2,1.49,"tap",.07),(3,.08,"swish",.19),(3,1.36,"tap",.06),(4,.16,"drop",.072),(4,.68,"drop",.05),(5,2.48,"swish",.22),(7,1.36,"drop",.052),(7,1.67,"drop",.046),(7,2.02,"drop",.065),(9,.91,"swish",.17),(9,1.97,"tap",.08)]:
 hit(i,t,kind,v)
with wave.open(str(root/"foley.wav"),"wb") as wav:
 wav.setparams((1,2,rate,0,"NONE",""))
 wav.writeframes(array.array("h",(round(v*32767) for v in out)).tobytes())
