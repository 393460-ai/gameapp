/* Ancient Greece // High Speed Lynx
 * All coordinates are canvas-world pixels unless noted. A fixed simulation tick
 * is passed as time; artwork does not read global game state or alter collisions.
 * backdrop(ctx,{act,width,height,camera,time,ground})
 * floor(ctx,{act,width,height,camera,time,ground,terrain}) terrain(worldX)->screenY
 * platform(ctx,{act,x,y,w,h,time,kind}) with screen coordinates
 * sprite(ctx,{type,x,y,w,h,dir,time,state,phase}) with a screen-space hit rectangle
 * Sprite keys: cerberus, hermes, helios, poseidon, zeus, guardian.
 */
(() => {
"use strict";
const TAU=Math.PI*2, paths=new Map();
const G={
 1:["#497b92","#9cd8d0","#f0d7a1","#e7c89c","#826350","#485263"],
 2:["#1d202f","#504153","#987257","#c6a47b","#74525b","#343241"],
 3:["#3a6e97","#9bc9d5","#f4cd9d","#d3a578","#7d4c56","#3a384f"],
 4:["#4b73a9","#b0d5e1","#f3c79b","#ebc397","#956678","#543851"],
 5:["#2e335b","#7d6ca0","#ffc394","#eed0a0","#956d83","#493d64"],
 6:["#8e739b","#c7979c","#ffd29f","#eac296","#ac776c","#594052"]
};
const num=(x,d=0)=>Number.isFinite(x)?x:d;
const actId=a=>{ if(a==="rome")return 6;const v=String(a??1);return (v.includes(".")?Number(v.split(".").pop()):Number(v))||1;};
function rand(n){const x=Math.sin(n*12.9898+57.23)*43758.5453;return x-Math.floor(x);}
function grad(c,x,y,x2,y2,...colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;}
function oval(c,x,y,rx,ry,fill,line=null,width=1,r=0){if(rx<=0||ry<=0)return;c.beginPath();c.ellipse(x,y,rx,ry,r,0,TAU);c.fillStyle=fill;c.fill();if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke();}}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function path(s){if(!paths.has(s)){if(paths.size>512)paths.delete(paths.keys().next().value);paths.set(s,new Path2D(s));}return paths.get(s);}
function fill(c,p,color,line=null,width=1){const q=typeof p==="string"?path(p):p;c.fillStyle=color;c.fill(q);if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(q);}}
function stroke(c,p,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.stroke(typeof p==="string"?path(p):p);}
function poly(c,points,f,line=null,width=1){c.beginPath();for(let i=0;i<points.length;i++)(i===0?c.moveTo:c.lineTo).call(c,...points[i]);c.closePath();c.fillStyle=f;c.fill();if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke();}}
function line(c,points,s,w=1){c.beginPath();for(let i=0;i<points.length;i++)(i===0?c.moveTo:c.lineTo).call(c,...points[i]);c.lineWidth=w;c.strokeStyle=s;c.stroke();}
function repeats(w,x,spacing,pad,cb){for(let i=Math.floor((x-pad)/spacing);i<=Math.ceil((x+w+pad)/spacing);i++)cb(i*spacing-x,i);}
function cloud(c,x,y,s,color){
 c.save();c.translate(x,y);c.scale(s,s);
 fill(c,"M-68 19Q-78 11-66 5Q-62-5-42-5Q-32-21-12-20Q9-27 25-10Q41-11 49 0Q68-4 70 9Q83 16 70 20Z",color);
 c.restore();
}
function mountain(c,w,cam,base,step,peak,color,seed){
 repeats(w,cam,step,step,(x,i)=>{
  const j=rand(i+seed),p=peak*(.72+j*.51);
  poly(c,[[x-step*.68,base],[x-step*.27,base-p*.44],[x+step*.1,base-p],[x+step*.32,base-p*.72],[x+step*.57,base-p*.49],[x+step*.95,base]],color);
 });
}
function temple(c,x,y,s,stone="#e3c4a6",shadow="#987c85",dark="#63596d",cols=6){
 c.save();c.translate(x,y);c.scale(s,s);
 const w=cols*17+20;
 rect(c,0,-8,w,8,shadow);rect(c,4,-13,w-8,5,stone);rect(c,8,-17,w-16,4,shadow);
 rect(c,14,-62,w-28,47,dark);
 for(let i=0;i<cols;i++){const l=12+i*17;rect(c,l,-61,8,46,stone);rect(c,l+5,-61,3,46,shadow);rect(c,l-2,-62,12,3,stone);rect(c,l-2,-19,12,4,stone);}
 poly(c,[[5,-63],[w/2,-89],[w-5,-63]],stone);poly(c,[[17,-66],[w/2,-82],[w-17,-66]],shadow);
 rect(c,4,-64,w-8,5,dark);rect(c,2,-59,w-4,3,stone);rect(c,w/2-2,-77,4,9,stone);
 c.restore();
}
function tree(c,x,y,s,seed,base="#5f5c52",leaves="#466d60",light="#789877",cypress=false){
 c.save();c.translate(x,y);c.scale(s,s);
 if(cypress){
  fill(c,"M-5 0L-4-15Q-15-20-11-38Q-9-56-2-76Q6-64 10-47Q15-23 7-16L3 0Z",leaves);
  fill(c,"M-5-16Q-4-31-3-62Q-8-55-10-36Q-13-22-5-16Z",light);
 }else{
  fill(c,"M-7 0Q-5-8-4-27L-18-54L-13-57L0-35L15-60L20-60L7-26L7 0Z",base);
  for(let j=0;j<7;j++){const xx=-24+j*8;oval(c,xx,-49-Math.sin(j*.64)*13-rand(seed+j)*7,16-rand(j+seed)*3,8+rand(seed*2+j)*3,j%3===0?light:leaves);}
  for(let j=0;j<14;j++){let xx=-34+rand(seed+j*31)*68,yy=-55-Math.sin((xx+30)/67*Math.PI)*11;oval(c,xx,yy,2+rand(seed+j)*2.8,.8,light);}
 }
 c.restore();
}
function columns(c,w,cam,y,palette,spacing=122,s=1){
 repeats(w,cam,spacing,30,(x,i)=>{
  const h=(146+rand(i+13)*15)*s,ww=22*s;
  rect(c,x-ww*.6,y-h,ww*1.3,h,palette[0]);
  rect(c,x+ww*.26,y-h,ww*.44,h,palette[1]);
  for(const t of [.18,.4,.62])rect(c,x-ww*.6+ww*t,y-h,1*s,h,palette[2]);
  for(const j of [0,5,11])rect(c,x-ww*.68-j*s*.3,y-h-j*s,ww*1.55+j*s*.6,4*s,j%2?palette[1]:palette[0]);
  rect(c,x-ww*.82,y-5*s,ww*1.84,5*s,palette[1]);rect(c,x-ww*.85,y-8*s,ww*1.89,3*s,palette[0]);
 });
}
function waterfall(c,x,y,w,h,time,near){
 const flow=grad(c,x,y,x+w,y,near?"#61a6af":"#7aafb6","#f3f5d0","#a1d8d4","#5796a1");
 fill(c,new Path2D(`M${x+5} ${y}h${w-11}q-2 ${h*.56} 6 ${h}h${-w}q6 ${-h*.54} 5 ${-h}Z`),flow);
 for(let j=0;j<11;j++){
  const xx=x+5+rand(j*23)*Math.max(5,w-8),p=((j/11+time*.009)%1),yy=y+p*h;
  line(c,[[xx,yy],[xx-3*p,Math.min(y+h,yy+12+h*.135)]],j%2?"#ffffffa7":"#326b896f",j%3?1.2:2);
 }
 for(let j=0;j<6;j++){
   const v=Math.sin(time*.027+j*2.1);oval(c,x+w*.43+Math.cos(j)*w*.57,y+h+v*4,w*.29+v*4,4+rand(j*7)*4,"#c7f4ed78");
 }
}
function garden(c,w,h,cam,t,floorY){
 const y=floorY;
 mountain(c,w,cam*.10,y-40,240,168,"#79a3a0",34);
 mountain(c,w,cam*.22,y-16,206,124,"#648d86",48);
 repeats(w,cam*.34,422,200,(x,i)=>{
   const v=rand(i*19+36),f=y-112-v*71;
   poly(c,[[x-40,y-24],[x-22,f+22],[x+20,f+10],[x+42,f],[x+92,f],[x+108,f+26],[x+151,f+30],[x+174,y-10]],"#657f7a");
   poly(c,[[x-22,f+23],[x+88,f+22],[x+137,f+39],[x+148,y-27],[x+95,y-17],[x+42,y-24],[x-31,y-26]],"#54726f");
   line(c,[[x-25,f+28],[x+35,f+18],[x+74,f+20],[x+113,f+35]],"#d1d1a0",2);
   waterfall(c,x+48,f+6,39,y-23-f-6,t+i*5,true);
   waterfall(c,x+96,f+20,13,y-21-f-20,t+i*7,false);
   oval(c,x+70,y-17,87,11,"#8acac1b0");oval(c,x+68,y-14,63,7,"#527b82ae");
   for(let j=0;j<12;j++)line(c,[[x+19+j*9,y-15+rand(j)*13],[x+22+j*9+rand(j+1)*18,y-15+rand(j)*13]],"#cfe0bbac",.78);
 });
 repeats(w,cam*.48,194,80,(x,i)=>{tree(c,x+61,y-20,1.02+rand(i)*.29,i+21,"#635d5a","#537768","#82a283",i%3===1);if(i%4===2)temple(c,x-41,y-38,.85,"#d8cfaa","#948381","#697575",5);});
 // Flower beds and moss soften the stone silhouette without sharing its bright top edge.
 repeats(w,cam*.66,151,80,(x,i)=>{
   const yy=y-7, a=18+rand(i+39)*14, stem=i%2?"#617f6a":"#52706b";
   oval(c,x+53,yy-4,a,6+rand(i+8)*4,"#648778");oval(c,x+34,yy-3,a*.66,5,"#81967f");
   for(let j=0;j<8;j++){
     const u=x+21+rand(i*31+j*17)*67,v=yy-5-rand(j*14+i)*10;
     line(c,[[u,v+8],[u,v]],stem,1);oval(c,u-1,v,1.45,1.1,j%3===0?"#deb4a1":"#d9bd8e");oval(c,u+.8,v-.4,1.15,.9,j%3===0?"#e5afaa":"#e9d6a1");
   }
 });
 repeats(w,cam*.70,267,116,(x,i)=>{
   const u=x+31, b=y-15, s=rand(i+22)*14+21;
   rect(c,u,b-9,50,9,"#ae937d");rect(c,u+7,b-23,36,14,"#ccac85");
   if(i%3===0){
    // Athena's ivory statue: crested helmet, round shield, spear and robe.
    c.save();c.translate(u+25,b-23);
    fill(c,"M-12 0L-6-30L-4-37L6-35L11-18L14 0Z","#cbc7ae","#887980",1.4);
    fill(c,"M-8-35L-9-44L-3-53L5-53L8-46L11-43L4-42L4-35Z","#e1d5ab","#8c7b7c",1.1);
    fill(c,"M-10-43Q-23-55-8-58Q6-57 6-52L-5-51Z","#dfb985","#8d7779",.9);
    oval(c,11,-24,8,10,"#e4c79b","#887980",1.1);
    line(c,[[-12,0],[-14,-60]],"#f6d6a2",1.5);poly(c,[[-14,-65],[-16,-57],[-12,-56]],"#f6d6a2");c.restore();
   }else{
    rect(c,u+17,b-23-s,16,s,"#d3bc9d");rect(c,u+29,b-23-s,4,s,"#987d80");rect(c,u+13,b-25-s,24,4,"#e1ca9e");
   }
 });
}
function maze(c,w,h,cam,t,y){
 rect(c,0,0,w,h,grad(c,0,0,0,h,"#211f31","#44384f","#865e61"));
 const f=y-168;
 // A submerged ceiling and faded frescoes keep the labyrinth enclosed above the player.
 const ceiling=Math.max(15,y-272);
 repeats(w,cam*.22,190,120,(x,i)=>{
  rect(c,x,ceiling-74,187,114,i%2?"#3c3449":"#49394c");
  for(let j=0;j<6;j++)line(c,[[x,ceiling-58+j*16],[x+187,ceiling-58+j*16]],"#332d42",1.1);
  rect(c,x+20,ceiling+9,148,4,"#5f4a57");rect(c,x+20,ceiling+33,148,2,"#5f4a57");
  c.save();c.translate(x+43,ceiling+22);c.globalAlpha=.46;
  for(let j=0;j<4;j++){stroke(c,"M0 8V-7H29V5H7V-3H22V0H13","#9a796c",1);c.translate(27,0);}
  c.restore();
  rect(c,x+9,ceiling+40,169,10,"#2c283b");rect(c,x+5,ceiling+40,180,2,"#6f545c");
 });
 repeats(w,cam*.17,190,90,(x,i)=>{
  const u=x+19;
  rect(c,u,f+20,145,156,i%2?"#594354":"#67495a");
  rect(c,u+3,f+18,146,6,"#83655f");
  c.save();c.translate(u+72,f+100);
  fill(c,"M-47 63V-21Q-44-62 0-66Q45-62 48-21V63Z","#32293e","#a77c68",5);
  fill(c,"M-30 60V-17Q-21-39 2-45Q28-42 32-17V60Z","#292438");
  stroke(c,"M-44-8L-55-13 M-37-29L-48-38 M-21-48L-26-59 M1-57V-71 M23-50L29-63 M40-34L48-43 M45-10L55-12","#705263",2.8);c.restore();
 });
 const stone="#766061";
 repeats(w,cam*.43,86,55,(x,i)=>{
  const q=y-135+23*Math.sin(i*.47);
  rect(c,x,q,79,y-q-12,i%3?stone:"#8c685e");
  rect(c,x,q,79,4,"#a17c69");
  for(let r=0;r<(y-q)/18-1;r++){const a=q+12+r*18;line(c,[[x,a],[x+78,a]],"#4b3e4e",1);line(c,[[x+25+((r%2)*20),a],[x+25+((r%2)*20),a+18]],"#5b4553",.85);}
 });
 columns(c,w,cam*.63,y-13,["#aa826e","#725763","#ca9f7c"],166,.90);
 repeats(w,cam*.60,162,55,(x,i)=>{
  const yy=y-119;oval(c,x+53,yy-1,33,32,"#e9784131");oval(c,x+53,yy-1,20,20,"#ff953632");
  c.save();c.translate(x+53,yy);
  fill(c,"M-8 6L-3 17H3L8 6Z","#4f3a4b","#b1866c",1.2);
  fill(c,"M-7 7Q-13 0-4-7Q-2-8 0-18Q8-11 9-4Q13 1 6 7Z",grad(c,0,-20,0,8,"#ffe997","#ff854b","#a74650"));
  c.rotate(Math.sin(t*.09+i)*.32);fill(c,"M-3 6Q-5 1 0-11Q6-4 4 3L3 6Z","#ffe79a");c.restore();
 });
 rect(c,0,y-31,w,32,grad(c,0,y-31,0,y+1,"#3b2c3700","#362838b0"));
}
function sea(c,w,h,cam,t,y){
 const horizon=Math.min(y-62,h*.50);
 mountain(c,w,cam*.10,horizon+5,290,58,"#718fa6",3);
 mountain(c,w,cam*.16,horizon+9,205,39,"#8aa1aa",12);
 rect(c,0,horizon,w,h-horizon,grad(c,0,horizon,0,h,"#7caeb9","#426d91","#264761"));
 for(let j=0;j<11;j++){
  const d=j/10,yy=horizon+(h-horizon)*d,spacing=30+d*47;
  repeats(w,cam*(.24+d*.16)+t*(.27+d*.08),spacing,48,(x,i)=>{
   const a=(1+d*3)*Math.sin(t*.041+i*.8+j*.52);
   c.beginPath();c.moveTo(x,yy+a);c.quadraticCurveTo(x+spacing*.17,yy-a-4*d,x+spacing*.44,yy+a);c.strokeStyle=j%2?"#d2ebdb83":"#8ec5cf9c";c.lineWidth=.55+d*1.4;c.stroke();
  });
 }
 repeats(w,cam*.44,480,218,(x,i)=>{
   const sx=x+164, by=y-18, dy=-171-rand(i+98)*20;
   c.save();c.translate(sx,by);
   stroke(c,`M0 10V${dy} M-97 2L0 ${dy+12}L100 1`,"#553a4a",2.3);
   const swell=8+Math.sin(t*.036+i*.8)*5;
   c.beginPath();c.moveTo(-64,dy+19);c.quadraticCurveTo(-22-swell,dy+64,-64,dy+115);c.quadraticCurveTo(7,dy+97,63,dy+111);c.quadraticCurveTo(32+swell,dy+63,61,dy+18);c.quadraticCurveTo(0,dy+28,-64,dy+19);c.closePath();
   c.fillStyle=grad(c,-65,dy,65,dy+38,"#eedab4","#e9c69f","#ad857f");c.fill();c.strokeStyle="#755d67";c.lineWidth=2;c.stroke();
   line(c,[[-67,dy+21],[62,dy+20]],"#795663",4);
   line(c,[[-48,dy+95],[-27,dy+89],[24,dy+89],[52,dy+96]],"#a36c68",2);
   c.translate(0,dy+60);
   stroke(c,"M-21-12H17V9H-13V-5H8V2H-5","#a26e67",2.5);
   c.restore();
 });
 repeats(w,cam*.69,260,70,(x,i)=>{
  const sy=y-49;
  line(c,[[x,sy],[x+50,sy+8],[x+106,sy],[x+151,sy+7],[x+207,sy]],"#4b4657",2.2);
  for(const a of [0,105,206]){rect(c,x+a-2,sy-6,6,52,"#87606a");rect(c,x+a-3,sy-6,8,5,"#d3a176");}
 });
}
function athens(c,w,h,cam,t,y){
 const horizon=y-61;
 mountain(c,w,cam*.11,horizon,252,124,"#8797ab",61);
 mountain(c,w,cam*.21,horizon+28,203,91,"#aaa0a5",88);
 repeats(w,cam*.28,423,180,(x,i)=>{
   poly(c,[[x-47,y-46],[x-5,y-103],[x+52,y-118],[x+162,y-119],[x+216,y-70],[x+279,y-48]],"#a48d91");
   if(i%2===0)temple(c,x+31,y-119,1.28,"#e6ceb2","#aa8a93","#877785",7);
   else temple(c,x+62,y-105,.94,"#e2c4a7","#aa8790","#857482",5);
 });
 repeats(w,cam*.51,72,90,(x,i)=>{
   const hh=22+rand(i+9)*44,b=y-21,ww=58+rand(i+107)*20;
   rect(c,x,b-hh,ww,hh,i%3?"#c39a8e":"#d5b09b");
   rect(c,x+ww*.8,b-hh,ww*.2,hh,"#a18087");
   poly(c,[[x-4,b-hh+2],[x+ww*.50,b-hh-19],[x+ww+6,b-hh+2]],i%3?"#b2736e":"#9d6970");
   rect(c,x+ww*.42,b-20,8,20,"#8b707e");
   for(let j=0;j<3;j++)rect(c,x+9+j*16,b-hh+9,6,9,"#947a85");
 });
 repeats(w,cam*.71,232,90,(x,i)=>{tree(c,x+55,y-7,.7,i,"#745965","#756775","#9a8a8c",true);if(i%2)temple(c,x+62,y-8,.55,"#e8c294","#ac8184","#775c78",4);});
 const cx=w*.76+Math.sin(cam*.0008)*42,cy=118+Math.sin(t*.01)*4;
 c.save();
 cloud(c,cx-117,cy-9,1.36,"#e8e1d675");cloud(c,cx+103,cy-21,1.47,"#e8e1d658");
 c.globalAlpha=.30;greekSprite(c,{type:"zeus",x:cx-51,y:cy-69,w:103,h:122,dir:-1,time:t,state:"watch"});
 c.globalAlpha=1;cloud(c,cx+17,cy+46,1.84,"#e2e1d9ed");cloud(c,cx-93,cy+47,1.08,"#e5e2d5c0");
 c.restore();
}
function olympus(c,w,h,cam,t,y){
 const glow=c.createRadialGradient(w*.44,h*.25,3,w*.44,h*.25,w*.48);glow.addColorStop(0,"#ffe0b2b0");glow.addColorStop(1,"#f9c49f00");rect(c,0,0,w,h,glow);
 const hh=y-84;
 mountain(c,w,cam*.097,hh+27,232,180,"#73678d",42);mountain(c,w,cam*.22,hh+49,215,129,"#8c7897",47);
 repeats(w,cam*.17+t*.14,260,100,(x,i)=>{cloud(c,x+25,hh+25+rand(i+57)*42,1.65,"#d7a9afac");});
 repeats(w,cam*.37,425,210,(x,i)=>{
   const ground=hh-27+(i%3)*23;
   poly(c,[[x-62,y-33],[x-18,ground+13],[x+28,ground],[x+165,ground+6],[x+194,ground+33],[x+254,y-30]],"#89718e");
   temple(c,x+2,ground+2,1.17,"#eac9ae","#a07e98","#695d83",8);
 });
 columns(c,w,cam*.65,y-17,["#dbafad","#9b7c9f","#f3c9b0"],165,1.25);
 const late=Math.max(0,Math.min(1,(cam-9600)/4000));
 if(late>0){
   c.save();c.globalAlpha=late*.84;
   repeats(w,cam*.33,108,130,(x,i)=>{
    const b=y-38+(i%2)*8;
    rect(c,x,b-93,115,17,"#ac715e");
    c.save();c.translate(x+48,b);
    fill(c,"M-50 22V-82H66V22H47V-31Q42-62 8-66Q-28-63-32-31V22Z","#c68b74","#a47174",1.5);c.restore();
   });
   c.restore();
 }
}
function backdrop(c,o={}){
 const a=actId(o.act),p=G[a]||G[1],w=num(o.width,c.canvas.width),h=num(o.height,c.canvas.height),cam=num(o.camera),t=num(o.time),y=num(o.ground,h*.87);
 c.save();
 c.lineJoin="round";c.lineCap="round";
 rect(c,0,0,w,h,grad(c,0,0,0,h*.93,p[0],p[1],p[2]));
 if(a!==2){
  const sunX=w*(a===5?.34:a===1?.72:.77),sunY=h*(a===3?.24:.22),r=14+h*.035;
  oval(c,sunX,sunY,r*1.45,r*1.45,"#fff0bb28");oval(c,sunX,sunY,r,r,a===5?"#ffe0a6":"#ffedc1");
  repeats(w,cam*.13+t*.06,255,160,(x,i)=>{cloud(c,x,h*(.18+rand(i+35)*.25),.82+rand(i+120)*.42,a===5?"#d8bbd06c":"#eee8d872");});
 }
 (a===2?maze:a===3?sea:a===4?athens:a===5?olympus:a===6?rome:garden)(c,w,h,cam,t,y);
 c.restore();
}
function floor(c,o={}){
 const a=actId(o.act),p=G[a]||G[1],w=num(o.width,c.canvas.width),h=num(o.height,c.canvas.height),cam=num(o.camera),y=num(o.ground,h*.87);
 const gy=x=>o.terrain?num(o.terrain(cam+x),y):y;
 c.save();c.beginPath();c.moveTo(0,gy(0));
 for(let x=8;x<w;x+=8)c.lineTo(x,gy(x));
 c.lineTo(w,gy(w));c.lineTo(w,h+1);c.lineTo(0,h+1);c.closePath();c.clip();
 rect(c,0,0,w,h,grad(c,0,y-8,0,h,p[4],p[5]));
 repeats(w,cam,46,46,(x,i)=>{
  const top=gy(x+18), l=x+2, j=rand(i+721);
  for(let r=0;r<4;r++){
   const sy=top+r*(a===3?8:13),xx=l-(r%2)*22;
   rect(c,xx,sy,a===3?46:42,a===3?7:11,r%2?(j>.6?p[4]:p[5]):p[4]);
   if(a!==3)line(c,[[xx+7,sy+5],[xx+15,sy+6],[xx+17,sy+3]],r%2?"#eeccab42":"#4e384b5d",.74);
   else {line(c,[[xx+4,sy+2],[xx+41,sy+2]],"#edbd8d60",.9);for(const u of [xx+4,xx+39])oval(c,u,sy+4,1.1,1.1,"#3d394a");}
  }
  if(a===1&&j>.38){for(let k=0;k<5;k++){const u=l+k*6;line(c,[[u,top+1],[u+Math.sin(k)*3,top-4-j*4]],k%2?"#657e69":"#a0af76",1.05);}}
 });
 c.beginPath();c.moveTo(0,gy(0)+.6);for(let x=8;x<w;x+=8)c.lineTo(x,gy(x)+.6);c.lineTo(w,gy(w)+.6);
 c.lineWidth=a===3?4:3;c.strokeStyle=p[3];c.stroke();c.restore();
}
function platform(c,o={}){
 const p=G[actId(o.act)]||G[1],x=o.x,y=o.y,w=o.w,h=num(o.h,16),wood=actId(o.act)===3;
 if(!Number.isFinite(x+y+w)||w<=0||h<=0)return;
 c.save();rect(c,x,y,w,h,grad(c,0,y,0,y+h,p[3],p[4],p[5]));rect(c,x,y,w,Math.min(3,h),p[3]);
 for(let q=12;q<w-4;q+=23){line(c,[[x+q,y+4],[x+q-2,y+h-2]],p[5],.65);if(wood)oval(c,x+q-3,y+5,1,1,"#4e404b");}
 line(c,[[x+2,y+h-1],[x+w-2,y+h-1]],p[5],1.5);
 if(o.kind==="crumble")for(let q=10;q<w-5;q+=22)line(c,[[x+q,y+4],[x+q+4,y+8],[x+q+1,y+11]],"#81546a",.9);
 c.restore();
}
function rome(c,w,h,cam,t,y){
 const horizon=y-81;
 mountain(c,w,cam*.15,horizon+11,244,91,"#af8f98",11);
 mountain(c,w,cam*.24,horizon+23,207,68,"#ba9d9a",66);
 repeats(w,cam*.28,366,180,(x,i)=>{
  c.save();c.translate(x+71,y-64);
  oval(c,51,0,96,15,"#b4827f");
  fill(c,"M-30 0V-62Q-20-87 31-91Q75-93 107-77L134-57V0Z",grad(c,0,-94,0,0,"#e5b58f","#c98774","#976174"),"#936376",1.8);
  fill(c,"M-29-62Q55-79 133-57V-50Q51-69-29-53Z","#e4af8f");
  fill(c,"M-29-36Q53-52 133-35V-29Q55-42-29-29Z","#d49b83");
  for(let j=0;j<8;j++){
   const dx=-22+j*20,dy=-Math.sin(j/7*Math.PI)*12;
   for(const yy of [-48,-22]){
    c.save();c.translate(dx,yy+dy);
    fill(c,"M0 18V5Q6-3 12 4V18Z","#986376","#dba389",1.2);c.restore();
   }
  }
  c.restore();
 });
 repeats(w,cam*.50,100,130,(x,i)=>{
  const b=y-28+(Math.floor(i/6)%2)*11;
  rect(c,x,b-83,106,11,"#b97e77");
  c.save();c.translate(x+48,b);
  fill(c,"M-50 26V-75H65V26H47V-29Q40-55 8-61Q-26-57-31-29V26Z","#c88b78","#a16d76",1.8);
  stroke(c,"M-36 25V-27Q-33-59 8-66Q49-59 53-28V25","#dfaa8d",3);
  for(let k=0;k<5;k++)line(c,[[-49,-63+k*16],[-36,-63+k*16]],"#a67077",1);
  c.restore();
 });
 repeats(w,cam*.72,170,90,(x,i)=>{tree(c,x+49,y-7,.87+rand(i+8)*.39,i,"#785963","#5f696e","#879182",true);if(i%2)tree(c,x+102,y-4,.73,i+21,"#7e5c63","#776e71","#a49288");});
}
const armor="#3f344f", skySteel="#b8cfdf";
function spark(c,x,y,r,k){
 oval(c,x,y,r*1.9,r*1.9,k+"30");
 oval(c,x,y,r,r,k);oval(c,x-r*.28,y-r*.32,r*.32,r*.32,"#fff7d7");
}
function feather(c,p,shade,edge){
 fill(c,p,shade,edge,1.12);
}
function cerberus(c,t,wind,active){
 const edge="#292940", dark=grad(c,0,13,0,68,"#a27c80","#674e6f","#34304c");
 const lit=grad(c,0,15,0,69,"#ce9b83","#986a7a","#4a4061");
 const gait=Math.sin(t*.34)*(active?7:2.2);
 // Linked chain and curled tail lead to the broad hound body.
 stroke(c,"M26 43Q13 48 9 34Q4 20 12 19Q14 21 13 28Q14 36 25 35","#332c46",5.4);
 stroke(c,"M26 42Q15 45 11 34Q6 23 12 20","#936c82",2.5);
 for(let k=0;k<4;k++)oval(c,11+k*4,52+k*2,2.4,3,"#51435d","#95889a",.8,.35);
 for(let i=0;i<4;i++){
  const x=28+i*10,step=(i%2?gait:-gait);
  c.save();c.translate(x,54);c.rotate(step*.05);
  fill(c,"M-5-5L4-5L6 7L2 15L8 18L8 21H-4L-5 15L-4 8Z",i%2?dark:lit,edge,1.7);
  stroke(c,"M-1 11L1 17M1 19H6","#c4978e",.95);c.restore();
 }
 fill(c,"M20 49Q18 39 30 35L44 32L55 34L64 24L75 27L83 39L78 50L70 56L61 59H42L31 64L22 58Z",lit,edge,2.2);
 fill(c,"M48 38L55 30L65 27L68 41L74 47L69 55L63 58L58 54L53 56L52 49L47 48Z",dark,edge,1.3);
 stroke(c,"M28 44Q35 36 44 37M24 50L35 52L42 50 M38 58Q45 53 53 55","#e1aa92",1.2);
 const wolf=(x,y,s,main=false)=>{
  c.save();c.translate(x,y);c.scale(s,s);c.rotate(wind?-.13:0);
  fill(c,"M-10 9L-11-4L-14-17L-8-17L-2-9L6-10L12-16L14-15L14-6L18-1L24 1L27 7L25 12L17 14L9 13L6 19L-6 19Z",main?lit:dark,edge,1.8);
  fill(c,"M-13-16L-7-13L-5-7L-10-7Z M12-14L12-7L7-7Z","#a15d79",edge,.7);
  fill(c,wind?"M11 4L25 4L28 9L22 18L14 18L10 13Z":"M11 7L25 5L25 11L20 15L13 15Z","#402943",edge,1.05);
  for(const x of [14,18,22])fill(c,`M${x} 8l3-.5 -2 3Z`,"#f5dfaf");
  oval(c,25,4,2.4,2,"#40293e");
  spark(c,10,0,1.55,wind?"#ffc768":"#ff9873");
  stroke(c,"M-9 7L-1 11L1 9M0-5L6-6L9-4",main?"#d89e8d":"#b58591",.95);
  stroke(c,"M-7 16L8 12","#b48b85",2.35);oval(c,2,14,1.3,1.3,"#ffe0aa");
  c.restore();
 };
 wolf(55,27,1.00);wolf(64,14,1.03);wolf(70,40,1.16,true);
 if(wind||active){
   for(let j=0;j<4;j++)oval(c,87+j*2,57+Math.sin(j+t*.14)*7,1.2,.8,"#f6a190");
 }
}
function glyph(c,color){
 fill(c,"M0-9L5-3L1 1L6 3L-1 10L-5 6L-1 0L-6-2Z",color);
}
function spear(c,type,wind){
 c.save();const ink="#3f354d";
 if(type==="zeus"){
  c.rotate(wind?-.1:.22);
  fill(c,"M-5 10L4-4L-2-8L8-26L19-24L14-10L21-7L6 8L2 4L-7 13Z",grad(c,0,-25,0,13,"#fff9bb","#f4cb75","#6baecf"),"#525287",1.8);
  stroke(c,"M8-21L5-11L12-8L0 7","#fff4b3",1.3);
 }else if(type==="poseidon"){
  c.rotate(wind?-.14:.12);stroke(c,"M0 29V-34",ink,4.3);stroke(c,"M0 29V-34","#d6b184",2);
  fill(c,"M-10-20V-39L-14-48L-9-45L-5-38L-5-28L-2-26L-2-39L1-48L4-39L4-26L7-28V-38L12-46L15-48L12-39L12-20L5-15H-4Z",grad(c,0,-49,0,-11,"#e6ead2","#7ab9b9","#446b85"),ink,1.7);
  stroke(c,"M0-40V-22 M-8-37V-28 M9-36V-28","#d7f1d4",1);
 }else if(type==="hermes"){
  c.rotate(wind?-.47:.14);stroke(c,"M0 21V-20",ink,3);stroke(c,"M0 21V-20","#d5aa80",1.25);
  stroke(c,"M-1 12Q-9 5 1-1Q9-7-3-12Q-9-14-4-19M1 13Q10 4-1-1Q-9-7 3-12Q9-14 4-19","#73b8a9",1.5);
  feather(c,"M0-18L-6-25L-10-24L-7-18L-3-16Z","#e2e5c9",ink);
  feather(c,"M0-18L6-26L10-25L8-19L4-16Z","#e2e5c9",ink);
 }else if(type==="guardian"){
  c.rotate(wind?-.76:.07);stroke(c,"M0 30V-26",ink,3.5);stroke(c,"M0 30V-26","#bd966a",1.5);
  fill(c,"M-3-25L-6-31L0-43L6-31L3-25Z",grad(c,0,-43,0,-24,"#f0d6aa","#b9948c","#636886"),ink,1.4);
 }
 c.restore();
}
function greekPerson(c,type,t,wind,active,down,phase){
 const zeus=type==="zeus",pose=type==="poseidon",hermes=type==="hermes",helios=type==="helios",guard=type==="guardian";
 const edge="#34304a";
 const s=hermes?["#f1bb93","#b57b77","#845872"]:pose?["#d3d0a4","#829d8a","#4f6874"]:["#f6c598","#bd8176","#7d526d"];
 const a=pose?["#c1e5cc","#5c9d99","#37586f"]:hermes?["#d7b5dc","#9979b8","#5e567f"]:zeus?["#ffebc9","#acbdc5","#575a83"]:helios?["#ffa678","#c86268","#663e67"]:["#f3c691","#b18172","#63486b"];
 const m=grad(c,0,10,0,66,...s), cloth=grad(c,0,11,0,75,...a);
 const belt=grad(c,0,30,0,69,"#ffe4a4","#c3926d","#705278");
 const hair=pose?grad(c,0,-1,0,39,"#d1e9c7","#6bafa0","#365970"):grad(c,0,-3,0,42,"#fff4d5","#c7c1c1","#6b7095");
 const bob=down?3:Math.sin(t*.18)*(active?1.7:.6),step=active?Math.sin(t*.44)*6.8:0;
 c.save();c.translate(0,bob);
 if(helios){
  const rad=c.createRadialGradient(47,22,3,47,22,37);rad.addColorStop(0,"#ffe89880");rad.addColorStop(1,"#ff8d6c00");
  oval(c,47,22,39,35,rad);
  c.save();c.translate(47,22);c.rotate(t*.028);
  for(let j=0;j<12;j++){c.rotate(TAU/12);fill(c,"M-2-23L0-35L4-23Z","#ffe4a0a0","#f8c478",.5);}
  oval(c,0,0,23,23,"#f7bc7541","#fff2a6",2);c.restore();
 }
 const flutter=Math.sin(t*.13)*4;
 fill(c,`M36 26Q27 25 26 34Q17 44 17 ${56+flutter}Q10 ${65+flutter} 5 ${69+flutter}L22 70L29 66L36 70L43 56L43 36Z`,cloth,edge,1.66);
 stroke(c,`M31 31Q26 53 16 ${65+flutter}M37 33Q34 51 31 61`,a[0],1.18);
 for(let i=0;i<2;i++){
  c.save();c.translate(41+i*11,65);c.rotate((i?step:-step)*.042);
  fill(c,"M-5-7H5L7 2L5 10L10 14V17H-4L-5 9L-3 2Z",m,edge,1.55);
  fill(c,"M-5 9L1 7L6 10L5 12L9 14L10 17H-4Z",guard?belt:"#765466",edge,.9);
  stroke(c,"M-3 10L3 11 M-3 13L5 12","#e8b491",.95);
  if(hermes){feather(c,"M-3 13Q-12 10-15 3L-8 7L-7 4L-1 11Z",hair,edge);}
  c.restore();
 }
 fill(c,"M37 24Q42 18 51 19Q61 20 65 28L62 42L58 53L62 65L57 70L48 68L40 72L33 67L37 51L33 36Z",cloth,edge,1.85);
 if(zeus||pose){
  fill(c,"M38 26Q43 21 48 22L59 23L62 30L56 41L51 45L44 45L40 40Z",m,edge,1.18);
  stroke(c,"M43 32L48 34L52 33 M45 38L50 38 M54 36L58 33",s[0],1);
 }
 fill(c,"M36 25L43 22L57 46L57 58L51 60L45 51L41 42L33 32Z",cloth,edge,1.05);
 stroke(c,"M39 28L52 48L54 54 M37 57L42 55L47 59L58 56 M40 64L39 69 M48 63L48 67 M56 62L57 65",a[0],1.3);
 fill(c,"M35 50L42 50L47 53L55 50L60 52L60 57L53 60L38 57L35 55Z",belt,edge,1.15);
 oval(c,49,54,3.1,3.4,"#ffd38e",edge,.85);
 const ax=wind?67:active?69:64,ay=wind?27:active?40:49;
 fill(c,`M57 26Q64 25 66 31L${ax-1} ${ay-2}L${ax+6} ${ay-5}L${ax+9} ${ay}L${ax+3} ${ay+5}L${ax-5} ${ay+5}L61 45L55 38Z`,m,edge,1.4);
 fill(c,`M${ax-1} ${ay-4}L${ax+2} ${ay-5}L${ax+5} ${ay+3}L${ax+2} ${ay+6}Z`,belt,edge,1);
 c.save();c.translate(ax+6,ay-1);if(type!=="helios")spear(c,type,wind);
 else if(wind||active){
  const lamp=c.createRadialGradient(0,0,1,0,0,17);lamp.addColorStop(0,"#fff5b1");lamp.addColorStop(.55,"#ffbe6ac0");lamp.addColorStop(1,"#f56e6c00");
  oval(c,0,0,17,17,lamp);oval(c,0,0,4,4,"#fff8c4");
 }
 c.restore();
 if(guard){
   oval(c,37,42,15,17,grad(c,20,26,49,58,"#f3c991","#b26d70","#654965"),edge,2,.11);
   oval(c,37,42,11.8,13.8,"#805366","#f4c68c",1.1,.11);
   c.save();c.translate(37,42);glyph(c,"#f3c58b");c.restore();
   for(let j=0;j<8;j++){const a2=j*TAU/8;oval(c,37+Math.cos(a2)*13.1,42+Math.sin(a2)*15,1.02,1.02,"#f4c58b",edge,.45);}
 }
 c.save();c.translate(49,17);c.rotate(down?.15:wind?-.14:0);
 if(pose||zeus)fill(c,"M-11 5L-15-5L-14-14L-9-20L2-21L11-18L16-11L13-1L12 8L5 18L-5 12L-9 13Z",hair,edge,1.8);
 fill(c,"M-9-12L-4-16L7-16L13-9L13-3L16 0L12 3L12 7L7 12L0 9L-6 7L-10-1Z",m,edge,1.45);
 if(zeus||pose){
  fill(c,"M-7-5Q-10-10-7-15L-12-13L-10-18L-3-21L6-20L11-18L11-12L5-14L1-11L-3-12L-5-6Z",hair,edge,1.18);
  fill(c,"M-7 0L-4 4L4 4L9 1L13 3L13 8L10 11L8 15L5 15L3 20L0 15L-4 16L-5 12L-9 9Z",hair,edge,1.31);
  stroke(c,"M-8-14L-5-17L0-17 M-1-15L2-18L6-17 M-4 7L-2 12 M2 8L3 15 M7 7L7 12",pose?"#c0e7ca":"#fff0cb",.92);
 }
 if(helios){
  fill(c,"M-10-6L-13-14L-15-24L-8-20L-7-25L-1-22L4-29L9-22L15-24L14-11L10-7Z",belt,edge,1.18);
  stroke(c,"M-11-12L-5-15L0-12L7-16L12-14","#ffe7a3",1.34);
 }else if(hermes){
  fill(c,"M-14-8L-11-14L-9-19Q-2-23 7-20L13-14L17-11L13-8L2-10L-6-8Z",grad(c,0,-22,0,-6,"#d3a8bd","#a77fa6","#645578"),edge,1.4);
  feather(c,"M-7-16Q-14-21-14-28L-11-26L-9-22L-7-25L-5-20L-2-18Z",hair,edge);
 }else if(guard){
  fill(c,"M-11-4L-12-15L-5-22L7-21L13-16L15-8L10-7L10 1L5 0L3-6L-1-4L-2 5L-7 6Z",belt,edge,1.44);
  fill(c,"M-11-17Q-25-26-12-30Q2-33 12-23L15-14L7-20L-4-21Z",grad(c,0,-32,0,-14,"#ea9875","#c36d72","#6c466b"),edge,1.35);
  stroke(c,"M-13-26Q-2-30 6-25 M-10-24Q-4-27 4-23","#f7b28b",1.1);
 }
 if(!guard){stroke(c,"M5-7L10-8L12-7",edge,1.05);spark(c,9,-5,1.25,wind?(zeus?"#a9eafa":"#fff1a2"):zeus?"#d8edef":"#f8ddaa");}
 else oval(c,8,-5,1.3,.8,"#fff1ac");
 c.restore();
 if(wind&&(zeus||pose)){
   for(let j=0;j<4;j++){
     const u=t*.065+j*1.55;const x=ax+7+Math.cos(u)*12,y=ay-13+Math.sin(u)*17;oval(c,x,y,1.1,1.1,zeus?"#fff2b2":"#a4e4d5");
   }
 }
 if(phase>=2&&(zeus||pose))oval(c,48,79,26,3,zeus?"#ffd58c72":"#8de1d884");
 c.restore();
}
function greekSprite(c,o={}){
 const type=o.type,state=String(o.state??""),x=num(o.x),y=num(o.y),w=num(o.w,60),h=num(o.h,60),time=num(o.time);
 if(w<=0||h<=0||!["cerberus","hermes","helios","poseidon","zeus","guardian"].includes(type))return;
 const wind=/tell|wind|telegraph|charge|prepare|cast/.test(state), active=/active|dive|lunge|rush|strike|attack|sweep/.test(state),down=/hurt|recover|down|fall/.test(state);
 c.save();c.translate(x+w*.5,y+h);
 c.scale((o.dir<0?-1:1)*(w/(type==="cerberus"?88:64)), h/83);
 c.translate(-46,-83);c.lineJoin="round";c.lineCap="round";
 if(type==="cerberus")cerberus(c,time,wind,active);else greekPerson(c,type,time,wind,active,down,num(o.phase));
 c.restore();
}
window.GreekArt=Object.freeze({backdrop,floor,platform,sprite:greekSprite});
})();
