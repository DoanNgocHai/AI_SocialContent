// Run from repository root after prepare.py. Requires playwright-core and local Chrome.
const {chromium}=require("playwright-core"), fs=require("node:fs"), cp=require("node:child_process"),events=require("node:events");
const path=require("node:path");
(async()=>{
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
const p=await browser.newPage({viewport:{width:720,height:1280}});
await p.setContent('<canvas width="720" height="1280"></canvas>');
await p.addScriptTag({path:path.join(__dirname,'tep.js')});
const out=path.resolve('.local/exports/curious-character');
const duration=JSON.parse(fs.readFileSync(path.join(out,"timeline.json"))).durationMs;
const proc=cp.spawn("ffmpeg",["-v","error","-n","-f","image2pipe","-framerate","30","-c:v","mjpeg","-i","pipe:0","-f","s16le","-ar","16000","-ac","1","-i","voice.raw","-vf","ass=words.ass","-c:v","libx264","-crf","17","-threads","4","-preset","veryfast","-pix_fmt","yuv420p","-c:a","aac","-b:a","96k","-movflags","+faststart","Tep-kham-pha-01.mp4"],{cwd:out,stdio:["pipe","ignore","inherit"]})
const done=events.once(proc,'exit');
for(let i=0;i<Math.round(duration*.03);i+=8){
const frames=await p.evaluate(([i,n])=>Array.from({length:n},(_,j)=>{draw((i+j)/30);return C.toDataURL("image/jpeg",.97).split(",")[1]}),[i,Math.min(8,Math.round(duration*.03)-i)])
for(const frame of frames)if(!proc.stdin.write(Buffer.from(frame,'base64')))await events.once(proc.stdin,'drain');
if(i%240===0)console.log('frame',i)
}
proc.stdin.end();
if((await done)[0])throw Error("render failed");
}finally{await browser.close()}
})()
