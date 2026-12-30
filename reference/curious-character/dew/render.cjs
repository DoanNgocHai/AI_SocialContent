const { chromium }=require("playwright-core"),fs=require('node:fs'),{resolve}=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
(async()=>{
const cwd=resolve('.local/exports/curious-character/dew');
const path=f=>resolve(cwd,f);
const scenes=JSON.parse(fs.readFileSync(path("timeline.json")));
const duration=(scenes.at(-1).start+scenes.at(-1).duration)/100;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage();
await p.setContent('<canvas width="720" height="1280"></canvas>');
await p.addScriptTag({path:resolve(__dirname,"../tep.js")});
await p.addScriptTag({path:resolve(__dirname,"dew.js")});
await p.evaluate(async ([timeline,png])=>{
window.cues=timeline;window.flowStill=new Image();flowStill.src="data:image/png;base64,"+png;await flowStill.decode();
},[scenes,fs.readFileSync(path('../pilot-02/image.png')).toString('base64')]);
const frame=async times=>p.evaluate(times=>times.map(cs=>{dew(cs);return C.toDataURL('image/jpeg',.96).split(',')[1]}),times);
if(process.argv.includes('--preview')){
const stills=await frame(scenes.map(s=>s.start+s.duration*.64));
stills.forEach((jpg,i)=>fs.writeFileSync(path('shot'+i+'.jpg'),Buffer.from(jpg,'base64')));
return;
}
const proc=spawn('ffmpeg',['-v','error','-n','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-i','voice.wav','-i','foley.wav','-filter_complex','[1:a]highpass=f=75,acompressor=threshold=0.12:ratio=2:attack=8:release=130,volume=1.45[voice];[voice][2:a]amix=inputs=2:normalize=0,alimiter=limit=0.94:latency=1[a]','-map','0:v','-map','[a]','-ar','48000','-c:a','aac','-b:a','128k','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',process.argv[2]||'Tep-02.mp4'],{cwd,stdio:['pipe','ignore','inherit']});
const finish=once(proc,'exit');
const n=Math.ceil(duration*30);
for(let i=0;i<n;i+=8){
const frames=await frame(Array.from({length:Math.min(n-i,8)},(_,j)=>(i+j)*100/30));
for(const f of frames)if(!proc.stdin.write(Buffer.from(f,'base64')))await once(proc.stdin,'drain');
if(i%240===0)console.log('Frame',i,n)
}
proc.stdin.end();
if((await finish)[0])throw Error("ffmpeg");
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})