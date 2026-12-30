import { readFileSync } from "node:fs";
import { request } from "node:http";
import { createServer } from "node:https";

createServer({
 key:readFileSync("/tls/localhost.key"),
 cert:readFileSync("/tls/localhost.crt"),
},(req,res)=>{
 if(req.headers.host!=="localhost:44409"||!req.url.startsWith("/")||req.url.startsWith("//")){
 res.writeHead(400).end();
 return;
 }
 const api=req.url.startsWith("/api/v1/");
 const headers={...req.headers,"x-forwarded-proto":"https","x-forwarded-host":"localhost:44409"};
 delete headers["x-forwarded-for"];
 delete headers.forwarded;
 const upstream=request({host:api?"api":"web",port:api?4000:3000,path:req.url,method:req.method,headers},reply=>{
 res.writeHead(reply.statusCode,reply.headers);
 reply.on("error",()=>res.destroy());
 reply.pipe(res);
 });
 upstream.on("error",()=>{if(!res.headersSent)res.writeHead(502);res.end();});
 res.on("close",()=>upstream.destroy());
 req.pipe(upstream);
}).listen(44409,"0.0.0.0");
