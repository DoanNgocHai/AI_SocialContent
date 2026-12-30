// Coordinates on a 360 x 640 portrait artboard. All poses share this rig.
const C=document.querySelector("canvas"),c=C.getContext('2d'),ink='#12334a',mint='#67e2b5',shade='#27b69e',orange='#ff6647',gold='#ffcb46',ivory='#fff8db',pi=Math.PI;
const {sin,cos}=Math,cl=x=>Math.max(0,Math.min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),lerp=(x,y,f)=>x+(y-x)*f;
function at(x,y,r,s,fn){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);fn();c.restore()}
function paint(f,b,w){if(f){c.fillStyle=f;c.fill()}if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke()}}
function o(x,y,r,f,b,w=3,h=r){c.beginPath();c.ellipse(x,y,r,h,0,0,2*pi);paint(f,b,w)}
function path(d,f,b,w=3){let p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke(p)}}
function line(x,y,u,v,b,w=2){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,b,w)}
function box(x,y,w,h,r,f,b,l=2){c.beginPath();c.roundRect(x,y,w,h,r);paint(f,b,l)}
function text(label,x,y,size,color=ink){c.font='900 '+size+'px "Segoe UI",sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(label,x,y)}
function grad(a,b){let g=c.createLinearGradient(0,0,0,640);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(-1,-1,362,642)}
function star(x,y,s,col){at(x,y,0,s,()=>path('M0 -10 Q1 -1 9 0 Q1 1 0 10 Q-1 1 -9 0 Q-1 -1 0 -10',col))}
function cloud(x,y,s){at(x,y,0,s,()=>{for(let [a,b,r] of [[-52,0,18],[-25,-10,29],[3,-19,38],[41,-4,23]])o(a,b,r,'#fffce8');box(-80,0,164,20,10,'#fffce8')})}
function sky(t){
 grad('#409bfa','#b5f4ff')
 cloud(296-3*t,142,.53);cloud(96+1.2*t,224,.58);cloud(395-t*2,308,1)
 o(30,52,82,'#ffe986',null,0)
 for(let i=0;i<12;i++)at(30,52,i*pi/6+.05*t,1,()=>line(92,0,107,0,'#fff7ac',5))
 for(let i=0;i<7;i++){let x=i*76-30,y=390+18*sin(i*7)
 box(x,y,74,135,5,'#80ccde')
 for(let j=0;j<3;j++)box(x+10+20*j,y+14,12,26,3,'#acf3ed')}
 for(let i=0;i<15;i++){let x=i*31-32; o(x,441+15*sin(i),38,i%2?'#178d95':'#23b499')}
 path('M-5 -5H235L186 113L-10 171Z','#943c41',ink,3)
 for(let i=0;i<6;i++)at(i*40-20,104-i*9,-.22,1,()=>{box(-22,-146,45,180,17,i%2?'#ff7054':'#ffdb97',ink,2);line(-17,8,19,8,'#ffffff65',3)})
 box(-15,455,400,200,0,'#ffce83',ink,3)
 for(let i=0;i<7;i++)line(0,471+i*28,360,471+i*28,'#e5a261',2)
}
function arm(x,y,u,v){
 line(x,y,u,v,ink,20);line(x,y,u,v,mint,14);o(u,v,10,mint,ink,2)
 for(let i=-1;i<=1;i++){let a=Math.atan2(v-y,u-x)+i*.83;line(u+4*cos(a),v+4*sin(a),u+12*cos(a),v+12*sin(a),mint,5)}
}
function mascot(t,pose,look,tilt,talk,prop,gesture){
 // Feet anchored while the chest rises. Tail, scarf and head have separate pivots.
 let breath=2*sin(4*t)
 at(-38,52,sin(t*3)*.08,1,()=>{
 const tail='M9 0 C-70 29 -109 -33 -69 -53 C-38 -68 -24 -25 -53 -21 Q-63 -21 -64 -31'
 path(tail,null,ink,25);path(tail,null,shade,19);path('M-14 3 C-53 7 -86 -12 -79 -34',null,mint,6)})
 for(let i of [-1,1]){line(i*22,46,i*27,74,ink,22);line(i*22,46,i*27,74,shade,15);o(i*30+4,77,22,mint,ink,3,10)}
 at(0,breath,0,1,()=>{
 box(-57,-16,58,72,18,'#c37637',ink,3)
 box(-57,-13,38,27,8,gold,ink,3)
 o(-43,11,4,ink)
 o(0,15,44,mint,ink,3,53);o(6,24,29,'#fff4bd',null,0,34)
 line(-27,-15,30,48,ink,11);line(-27,-15,30,48,'#bf623a',6)
 o(14,31,10,gold,ink,2);star(14,31,.65,ink)
 at(-28,-23,.1*sin(6*t),1,()=>path('M0 0 Q-25 -23 -67 -11 L-57 0 L-69 11 Q-37 3 -7 16Z',orange,ink,3))
 box(-45,-34,91,25,12,orange,ink,3)
 path('M-11 -19 L22 6 L34 -21',orange,ink,3)
 if(gesture?.left) arm(-36,4,...gesture.left); else arm(-36,4,-50+pose*9,34-pose*19)
 at(1,-51,tilt,1,()=>{
 path('M-58 -24 Q-48 -79 4 -73 Q56 -73 65 -24 Q83 23 19 29 Q-68 41 -58 -24Z',mint,ink,3)
 for(let i=0;i<3;i++)o(-50+i*9,-7+(i%2)*7,3.5,shade)
 let blink=Math.max(.045,1-1.15*Math.pow(Math.max(0,cos(t*2.8+2)),100))
 for(let i of [-1,1]){
 let x=i*28+8
 o(x,-21,28,gold,ink,3);o(x,-21,22,'#fffeef',ink,2)
 at(x,-21,0,1,()=>{if(blink<.23){path("M-13 1 Q0 -7 13 1",null,ink,3);return}c.scale(1,blink);o(6*look,-5,13,ink);o(6*look+4,-10,4,'white');o(6*look-5,-1,2,'#8bdcf7')})
 line(x-9,-54-(i>0?4:0),x+7,-57,ink,4)}
 line(7,-22,9,-22,ink,6)
 o(-20,10,8,'#ff9280',null,0,4);o(50,7,7,'#ff9280',null,0,4)
 if(talk>0){o(17,13,9,ink,null,0,4+7*talk);o(17,15+4*talk,5,'#ff8974',null,0,3)}
 else path('M5 11 Q17 23 31 9',null,ink,3)
 })
 let x=53+18*pose,y=29-52*pose
 if(gesture?.right) [x,y]=gesture.right
 if(prop)at(x,y,.27-.13*pose,1,prop)
 arm(34,5,x,y)
 if(gesture?.point){line(x+6,y,x+23,y-5,ink,9);line(x+5,y,x+23,y-5,mint,5)}
 })
}
function net(){
 line(0,11,0,-112,ink,11);line(0,11,0,-112,'#ffac58',6)
 path('M-45 -122 Q-26 -56 14 -83 Q39 -93 45 -122Z','#e3ffff95',ink,2)
 for(let i=-3;i<=3;i++)line(i*11,-121,i*7,-82-Math.abs(i)*4,'#498ca3',1)
 o(0,-123,46,'#ffffff42',ink,7,14);o(0,-123,46,null,orange,3,14)
}
function glass(){
 line(0,7,0,-58,ink,14);line(0,7,0,-58,orange,8)
 o(0,-89,42,'#befaffb8',ink,9);o(0,-89,42,null,gold,4)
 path('M-28 -95 Q-25 -114 -7 -119',null,'white',5)
}
function beam(x,y,u,v,f,color,w=3){
 if(f<=0)return;let a=lerp(x,u,cl(f)),b=lerp(y,v,cl(f))
 c.save();c.shadowColor=color;c.shadowBlur=13;line(x,y,a,b,color,w);o(a,b,w*1.4,'white');c.restore()
}
function space(t){
 grad('#111d45','#074b86')
 for(let i=0;i<47;i++)star((i*137)%361,(i*79)%471,.17+.12*sin(i+t*2),'#a4baff')
 o(180,868,461,'#2485ac','#39ccde',2)
 o(180,868,427,'#175ca9','#79e9ef',6)
 path('M0 493 Q65 436 142 456 L115 482 L130 506 L75 538 L0 508 M215 451 Q324 455 392 508 L302 542 L234 514Z','#3cbea2')
}
function molecule(x,y,s,a){at(x,y,a,s,()=>{for(let i of [-1,1]){o(i*9,0,14,i===1?'#847aff':'#afacff',ink,2);o(i*9-5,-5,4,'#dfdeff')}})}
function draw(t){
 c.setTransform(2,0,0,2,0,0);c.lineJoin=c.lineCap='round'
 let end=20.62
 if(t<10.57||t>=end){
 let finale=t>=end,k=finale?t-end:t
 sky(k)
 let jump=finale?0:60*Math.max(0,1-((k-2.08)/.42)**2)
 let x=finale?138:132+22*sm((t-1)/1.5),y=360-jump
 o(x-13,453,98-jump*.34,'#864b473d',null,0,11)
 let q=finale?.45+.4*sin(k*3):k<3.49?sm((k-.5)*.52):.78+.19*sin(k*3)
 let zoom=finale?1:1+.1*sm((t-6.5)/2)
 at(x,y,0,zoom,()=>mascot(t,q,.9,.08*sin(t*3)-.13,finale&&k>4?-1:.38+.35*sin(t*17),finale?null:k<3.49?net:glass))
 if(!finale){
 if(k>5.8){
 let f=sm((k-5.8)/1.6),r=35*f+310*sm((k-9.6)/.97)
 let u=sm((k-9.6)/.97),angle=.27-.13*q
 let px=lerp(x+zoom*(53+18*q+89*sin(angle)),180,u),py=lerp(y+zoom*(2*sin(4*t)+29-52*q-89*cos(angle)),300,u)
 c.save();c.beginPath();c.arc(px,py,r,0,2*pi);c.clip()
 grad('#163166','#1367a4')
 for(let i=0;i<7;i++)molecule(px+(i-3)*46,py+sin(t*3+i*1.7)*21,.7+.18*cos(i+t),t+i)
 c.restore();if(r>44){o(px,py,r,null,ink,7);o(px,py,r,null,gold,4)}
 }
 let label=k<3.49?'?':k<6.48?'…':'?'
 if(k<9.6)at(293,148+7*sin(3*t),.12,.8,()=>{o(0,0,35,ivory,ink,3);text(label,0,16,48)})
 if(k>2&&k<3.4)for(let i=0;i<4;i++) star(233+16*i,215+22*sin(i*4+t),.9,gold)
 }else{
 let f=sm((k-2.7)/1.2)
 beam(358,76,279,201,f,'#fff5a4',4)
 if(f>.9){molecule(279,201,1,.4*t);beam(266,212,183,281,sm((k-3.8)/1.5),'#1360ed',6)}
 if(k>5.2)star(183,281,1+sin(6*t)*.55,'white')
 }
 } else {
 space(t)
 let k=t-10.57, a=sm((k-2)/1.9)
 o(65,121,45,'#ffcd47','#fff19b',5)
 for(let i=0;i<12;i++)at(65,121,i*pi/6+t*.15,1,()=>line(55,0,64,0,'#ffdb60',4))
 for(let i=0;i<8;i++)molecule(30+(i*93)%312+5*sin(t+i),192+(i*137)%223+6*cos(i+t),.22+.36*a,.6*t+i)
 beam(93,156,185,277,sm(k/3.4),ivory,4)
 molecule(185,277,.5+.67*a,t*.7)
 if(k>4){
 let f=sm((k-4.45)/1.6)
 for(let i of [0,1,2,3,4]){let r=i*1.25+.32
 let pulse=((k-4)*1.3+i*.2)%1
 beam(185,277,185+145*cos(r),277+149*sin(r),f,'#5bbaff',2)
 if(f>.95)o(185+145*pulse*cos(r),277+149*pulse*sin(r),4,'#f2ffff')}
 beam(185,277,291,417,sm((k-4.6)/1.5),'#ff8068',3)
 if(k>6.1){box(144,78,168,44,22,ivory);text('TÁN XẠ',228,108,24)}
 if(k>7.76)for(let i=0;i<4;i++)star(185+120*cos(i*1.25),277+120*sin(i*1.25),1+.48*sin(7*t+i),'#70eeff')
 }
 at(79,389,.06,.62,()=>mascot(t,.6+.36*sin(5*t),1,-.2,.5,null))
 }
}
