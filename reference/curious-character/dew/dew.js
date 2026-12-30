// 360 x 640 stage. The actor, jars and droplets keep their own transforms.
const navy='#10334c',paper='#fff9e6',aqua='#63d9f5',blue='#2281b9',melon='#ff754d';
const ease=(t,a,b)=>sm((t-a)/(b-a));
function tag(s,x,y,size=15,bg=navy,fg=paper){
 c.font='900 '+size+'px "Segoe UI",sans-serif';
 let w=c.measureText(s).width+size*1.6;
 box(x-w/2,y-size*1.05,w,size*1.75,size*.75,bg);
 text(s,x,y+size*.18,size,fg)
}
function spark(x,y,t,size=1){
 let k=cl(t/.14)*(1-ease(t,.2,.58));
 if(!k)return;
 at(x,y,.3*t,k*size,()=>{star(0,0,1.45,gold);star(13,-10,.62,paper)})
}
function lab(t){
 sky(t);box(-2,376,364,270,0,'#ebb276',ink,3);
 for(let j=0;j<6;j++)line(0,400+j*48,360,400+j*48,'#cb804c',1.6);
 path('M0 378 H360 V390 L0 435Z','#ffe2a1');
 for(let j=0;j<4;j++) o(35+80*j,421+(j%2)*35,18,'#bc6a3f33',null,0,2)
}
function drop(x,y,r){
 if(r<.05)return;
 at(x,y,0,r,()=>{
 path('M0 -1.36 C.14 -.69 1.2 .02 .78 .71 C.56 1.14 -.44 1.3 -.79 .67 C-1.14 .04 -.16 -.66 0 -1.36Z','#43bce9',ink,.13);
 o(-.22,.13,.21,'white',null,0,.31);o(.12,.65,.14,'#b1f7ff',null,0,.09)
 })
}
function iceGlass(x,y,z,t,beads){
 at(x,y,0,z,()=>{
 o(0,0,56,'#70422e30',null,0,10);
 const rim='M-49 -138 L-36 -4 Q0 9 36 -4 L49 -138Z';
 path(rim,'#def9ffcf',ink,3);
 c.save();c.clip(new Path2D(rim));
 box(-55,-98,110,100,0,'#83d9f5');
 o(0,-98,47,'#caf6ff','#5195b3',1.3,6)
 for(let [a,b,r] of [[-15,-82,.23],[18,-83,-.22],[-22,-108,-.24],[8,-113,.42],[28,-101,.46]]){
 at(a,b+sin(t*2+a)*1.25,r,1,()=>{
 box(-15,-14,30,28,6,'#e6fcffed','#4b9abd',1.4);path('M-12 9L10 -10V10Z','#aedfff');line(-10,-7,-2,-9,'white',3);
 })}
 line(-37,-137,-26,-12,'#ffffffdd',5);line(39,-125,31,-40,'#ffffff99',2);
 c.restore();o(0,-138,49,'#d7f3ff79',ink,2.6,8);o(0,-138,44,null,'white',1.6,5)
 if(beads){for(let i=0;i<13;i++)drop(-32+(i*23)%64,-34-(i*47)%91,1.8+i%3);drop(7,-65+19*ease(t,.65,2),7)}
 })
}
function actor(t,x,y,z,pose,look,tilt,talk){
 at(x,y,0,z,()=>mascot(t,pose,look,tilt,talk,null))
}
function jar(x,y,k,cold,wet,t){
 at(x,y,0,k,()=>{
 o(0,0,60,'#62382139',null,0,11);
 let color=cold?'#c6efffa6':'#fffde785';
 path('M-41 -138H41V-121Q55 -116 55 -97V-15Q55 0 40 0H-40Q-55 0 -55 -15V-97Q-55 -116 -41 -121Z',color,ink,3);
 o(0,-10,48,null,'#528da6',1.5,6);line(-44,-98,-44,-30,'#ffffffc9',6);line(44,-68,44,-20,'#ffffffb5',3);
 box(-49,-150,98,23,7,cold?'#3999cc':'#ffe089',ink,3);
 for(let i=-4;i<5;i++)line(i*10,-145,i*10,-133,'#17395455',2);
 o(0,-149,47,cold?'#95e4ff':'#ffe9b7',ink,2,5);
 if(wet>0) for(let i=0;i<25;i++){
 let u=cl(wet*1.7-(i*17%23)/30);
 drop(-39+i%5*19+4*sin(i),-104+Math.floor(i/5)*17+4*sin(i*23)+u*u*(i%4)*2, (3+i%4*.87)*u)
 }
 })
}
function caption(shot,cs){
 let w=0;
 for(const part of shot.parts){
 const list=part.split(' ');
 if(cs<shot.ticks[w+list.length]||part===shot.parts.at(-1)){
 let lines=[[]],row=0;
 c.font='900 21px "Segoe UI", sans-serif';
 for(let i=0;i<list.length;i++){
 if(c.measureText([...lines[row],list[i]].join(' ')).width>296){lines.push([]);row++}
 lines[row].push(list[i])
 }
 if(lines.length===2 && lines[1].length===1 && lines[0].length>2)lines[1].unshift(lines[0].pop());
 const h=lines.length*29+16;
 const widest=Math.max(...lines.map(l=>c.measureText(l.join(' ')).width));
 box(180-widest/2-14,535-h/2,widest+28,h,14,'#092841f2');
 for(const [j,l] of lines.entries()){
 let x=180-c.measureText(l.join(' ')).width/2;c.textAlign='left';
 for(let word of l){
 c.fillStyle=cs>=shot.ticks[w]&&cs<shot.ticks[w+1]?'#ffdc54':'#ffffff';
 c.fillText(word,x,542+(j-(lines.length-1)/2)*29);x+=c.measureText(word+' ').width;w++;
 }}
 break;
 }w+=list.length;
 }
}
function dew(cs, clean=false){
 const scenes=window.cues;
 const i=scenes.findLastIndex(s=>s.start<=cs),shot=scenes[i],local=cs-shot.start,t=local/100,u=local/shot.duration;
 const talk=cl((shot.level[Math.floor(local)]||0)*8);
 c.setTransform(2,0,0,2,0,0);c.lineCap=c.lineJoin='round';
 c.save();
 if(i===0){
 c.drawImage(window.flowStill,0,0,360,640);
 tag('Cốc bị thủng à?',180,88,27,navy,gold);
 at(231,175,.14*sin(6*t),ease(t,.28,.52),()=>text('?',0,0,44,navy));
 let r=13+4*sin(6*t);
 o(276,337,r,null,melon,2.6);spark(285,317,t-.64)
 }else if(i===1){
 lab(t);
 actor(t,31,352,1.45,.58,1,.15,talk);
 iceGlass(246,473,2.06,t,false);
 for(let j=0;j<10;j++)drop(202+(j*19)%105,248+(j*31)%157,2+j%4)
 let dy=319+70*ease(t,.6,2.2);
 drop(247,dy,17);spark(258,dy-14,t-1.32);
 tag('Mặt ngoài',235,125,19);
 path('M297 143Q355 189 308 '+(dy-29)+' L271 '+dy,null,melon,4);
 at(273,dy,-.5,1,()=>path('M-6 0L8 -7V7Z',melon))
 }else if(i<=4){
 lab(t);const show=i===2?ease(t,0,.4):1;
 const wet=i===4?1:i===3?ease(t,1.5,3):0;
 let up=i===3?sin(pi*ease(t,.1,1.35))*42:0;
 box(-2,350,364,55,0,"#de965a",ink,2);box(-2,344,364,16,0,"#ffcf87",ink,2);
 o(172,344,69,"#70422e30",null,0,6);
 actor(t,187,264,.92,.42+.35*sin(t*4),sin(t*3),sin(t*2)*.12,talk);
 jar(91,438+180*(1-(i===2?ease(t,.66,1.15):1)),1,false,0,t);
 jar(269,438-up+180*(1-(i===2?ease(t,1.04,1.49):1)),1,true,wet,t);
 if(i===2)tag('Hai lọ khô, đậy kín',180,113,19);
 if(i===3){
 tag('Làm lạnh một lọ',180,112,19);
 for(let q=0;q<8;q++){
 let a=q*pi/4+t*.22;
 at(269+74*cos(a),356-up+88*sin(a),a,cl(sin(pi*u)),()=>{for(let k=0;k<3;k++)at(0,0,k*pi/3,1,()=>line(-7,0,7,0,'#fff',2.2))})
 }}
 if(i===4){tag('Nước từ đâu ra?',180,109,21);spark(317,297,t-.16);spark(234,365,t-.5);spark(301,390,t-.9)}
 if(i>=3){tag('Lọ thường',91,470,14);tag('Lọ lạnh',269,470,14,blue)}
 }else if(i<8){
 grad('#0e2a46','#126e85');
 for(let j=0;j<40;j++)o((j*71)%360,123+j*11,1,'#c7fff92c');
 const dt=(cs-scenes[5].start)/100;
 const wall=348-89*ease(dt,2.55,4.8);
 const cool=ease(dt,4.65,6.5),dew=ease(dt,6.95,9.1);
 if(i===5){tag('Hơi nước',180,115,22,paper,navy);
 at(98,446,0,.79,()=>mascot(t,.88,1,-.2,talk,glass))}
 else tag(i===6?'Không khí lạnh đi':'Ngưng tụ',180,115,21,paper,navy);
 c.save();c.beginPath();c.rect(0,146,360,345);c.clip();
 let glow=c.createLinearGradient(wall-170,0,wall,0);
 glow.addColorStop(0,'#38ccfe00');glow.addColorStop(1,'#68e6ff78');
 c.globalAlpha=cool;c.fillStyle=glow;c.fillRect(wall-170,146,170,345);c.globalAlpha=1;
 for(let j=0;j<58;j++){
 let base=(j*47)%212+18, y=180+(j*73)%269;
 let x=base+16*sin(dt*(1+j%4)*.85+j);
 y+=14*cos(dt*(1+j%3)+j);
 if(i===5&&x<150&&y>340)continue;
 let sink=j%3===0?0:ease(dew,0,.6+.1*(j%4));
 x=lerp(x,wall-10,sink);y=lerp(y,215+48*(j%5),sink);
 let k=(1-sink)*(1.7+j%3*.73);
 if(k>.08){o(x,y,k,'#a6eef8');o(x-1,y-1,k*.48,'#fff')}
 }
 if(dt>2.55){
 let opening=ease(dt,2.55,3.92);
 c.globalAlpha=opening;
 box(wall,152,155,334,17,'#aeebff',paper,3);
 for(let j=0;j<4;j++)at(wall+63,195+j*85,-.3+j*.25,1,()=>{box(-35,-33,70,69,12,'#ddf8ff',blue,2);path('M-30 27L27 -28V26Z','#8ed6eb')});
 line(wall+11,171,wall+11,468,'white',5);
 c.globalAlpha=1;
 for(let j=0;j<5;j++){
 let r=(13+j%3*3)*ease(dew,.12+j*.08,.98);
 if(r>.01)at(wall-r*1.14,215+j*48+(j===3?13*ease(t,2,2.8):0),1.57,1,()=>drop(0,0,r))
 }
 }
 c.restore();
 if(i===6||i===7){tag('Không khí',77,473,13,navy);tag('Thành cốc',287,473,13,blue)}
 }else{
 lab(t);
 const end=i===9;
 const place=end?ease(t,.57,1.64):0;
 const lift=end?38*(ease(t,.14,.57)-ease(t,1.55,1.97)):0;
 const x=135+(end?13*ease(t,.2,1.11):0);
 o(x-12,442,91,'#70422e30',null,0,10);
 actor(t,x,351,1.02,end?(.05+.91*ease(t,1.6,2.17)):.6,1-.9*ease(t,1.54,2.45),-.12+.1*sin(t*4),talk);
 if(end){
 let px=420-145*place;
 o(px,442,63,'#864137',ink,2,14);o(px,436,63,melon,ink,2,14);
 o(px,436,52,null,gold,2,10)
 }else{for(let q=0;q<3;q++)drop(227+q*49,441+5*sin(q),4)}
 iceGlass(275,438-lift-5*place,.99,t,true);
 if(end){
 tag(t<1.42?"Thêm đế lót":"Bàn khô rồi!",180,126,21,navy,gold);spark(227,315,t-2.12);spark(92,225,t-2.33)
 }else{
 tag('Nước từ không khí',180,124,19);
 for(let q=0;q<6;q++){
 let k=(t*.66+q*.166)%1;
 o(344-39*k,317+q*17-29*sin(pi*k),2.7*sm(k),'#fff',blue,1)
 }}
 }
 c.restore();
 if(clean)return;
 tag('TÉP KHÁM PHÁ    /    02',180,40,10.7,navy,paper);
 caption(shot,local);
 box(25,597,310,4,2,'#10334c2e');
 box(25,597,310*(i+u)/scenes.length,4,2,i>=5&&i<=7?gold:ink);
 if(i===9&&u>.925){c.fillStyle='rgba(12,37,53,'+ease(u,.925,1)+')';c.fillRect(0,0,360,640)}
}
