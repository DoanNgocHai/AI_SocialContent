import json, wave, sys, pathlib
from pathlib import Path
base=Path("/out")
lines=json.loads(Path("/src/lines.json").read_text())
if sys.argv[1]=="speak":
 from piper import PiperVoice
 voice=PiperVoice.load("/models/vi_VN-vais1000-medium.onnx")
 for i,parts in enumerate(lines):
  with wave.open(str(base/f"s{i}.wav"),"wb") as wav:
   voice.synthesize_wav(" ".join(parts),wav)
  with wave.open(str(base/f"s{i}.wav")) as wav:
   print(i,round(wav.getnframes()/wav.getframerate(),2))
else:
 import runpy,numpy as np
 from faster_whisper import WhisperModel
 from faster_whisper.tokenizer import Tokenizer
 from faster_whisper.audio import decode_audio
 align=runpy.run_path("/app/scripts/word-subtitles.py")["align"]
 model=WhisperModel("/model",device="cpu",compute_type="int8",cpu_threads=4,local_files_only=True)
 tokenizer=Tokenizer(model.hf_tokenizer,model.model.is_multilingual,language="vi",task="transcribe")
 frames=[]; scenes=[];cursor=0
 for i,parts in enumerate(lines):
  audio=decode_audio(str(base/f"s{i}.wav"),sampling_rate=16000)
  nz=np.flatnonzero(np.abs(audio)>.009)
  audio=audio[max(0,nz[0]-800):nz[-1]+1300]
  audio=np.pad(audio,(1600 if i else 5600,12000 if i==len(lines)-1 else 3200))
  audio=np.pad(audio,(0,(-len(audio))%160))
  words=" ".join(parts).split()
  ticks=align(model,tokenizer,audio,words)
  ticks[0]=10 if i else 35
  for j in range(1,len(words)):
   ticks[j]=max(ticks[j-1]+5,min(len(audio)//160-(len(words)-j)*5-15,ticks[j]))
  ticks[-1]=len(audio)//160-12
  rms=[round(float(np.sqrt(np.mean(x*x))),4) for x in audio.reshape(-1,160)]
  scenes.append(dict(start=cursor,parts=parts,ticks=ticks,level=rms,duration=len(rms)))
  frames.append(audio);cursor+=len(rms)
  print(i,len(rms),ticks)
 with wave.open(str(base/"voice.wav"),"wb") as out:
  out.setparams((1,2,16000,0,"NONE",""))
  out.writeframes((np.concatenate(frames)*32767).astype("<i2").tobytes())
 (base/"timeline.json").write_text(json.dumps(scenes,ensure_ascii=False))
