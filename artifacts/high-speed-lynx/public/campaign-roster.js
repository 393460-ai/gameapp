"use strict";
// Signature encounters are placed to leave room to read a tell before another attack.
const HSL_ROSTER={
 1:[["beetle",720,3400,6930,14220]],2:[["frog",1460,4150,6910,13105]],
 3:[["scorpion",1230,3730,7030,12610]],
 4:[["goat",1380,4410,8565]],
 6:[["hawk",9950,10480]],
 7:[["skate",1070,2860,6420,13890]],
 8:[["salvage",1360,3360,7050,13550]],
 9:[["lift",15590,16030,16470]],
 12:[["sentry",1450,3580,7040,11900]],
 13:[["crowdBot",1190,3300,7260,13290]],
 14:[["spotDrone",1490,3710,7100,12880]]
};
const HSL_FOES={
 beetle:{w:34,h:21,notice:230,tell:34,hot:36,recover:43,pace:6.5,ink:"#42263a",coat:"#b75d54",accent:"#f3bd68"},
 frog:{w:35,h:23,notice:207,tell:38,hot:36,recover:50,pace:3.5,ink:"#173938",coat:"#5c9f83",accent:"#e2d887"},
 scorpion:{w:43,h:24,notice:150,tell:42,hot:27,recover:53,pace:5.4,ink:"#472039",coat:"#b64962",accent:"#f7a482"},
 goat:{w:39,h:28,notice:249,tell:34,hot:34,recover:51,pace:6.7,ink:"#304354",coat:"#e4e2cd",accent:"#cf9d68"},
 hawk:{w:41,h:22,notice:250,tell:38,hot:34,recover:55,pace:0,ink:"#29394b",coat:"#8e654c",accent:"#efcd8f",air:true},
 skate:{w:42,h:24,notice:268,tell:32,hot:34,recover:46,pace:7.2,ink:"#30234f",coat:"#6056a3",accent:"#76deff"},
 salvage:{w:45,h:28,notice:230,tell:46,hot:35,recover:54,pace:0,ink:"#352b3e",coat:"#6f6470",accent:"#ef9a64"},
 lift:{w:42,h:24,notice:188,tell:39,hot:44,recover:58,pace:0,ink:"#2d3347",coat:"#6c687c",accent:"#ffc987",air:true},
 sentry:{w:32,h:46,notice:152,tell:42,hot:26,recover:53,pace:4.1,ink:"#573a35",coat:"#ac8b67",accent:"#f5ca74"},
 crowdBot:{w:37,h:33,notice:223,tell:43,hot:46,recover:53,pace:0,ink:"#283648",coat:"#6b7281",accent:"#ffba77"},
 spotDrone:{w:43,h:25,notice:254,tell:50,hot:31,recover:61,pace:0,ink:"#253646",coat:"#7d98ad",accent:"#d3e8ff",air:true}
};
let campaignRoster=[], campaignEffects=[], campaignRunVx=0, campaignJumpHeld=false;
let campaignSnowCue=0, campaignEagleCue=0, campaignMusicSafe=0;

function campaignTerrain(x,id=currentLevel){
 if(id<=3)return lynx.ground+lynx.height;
 if(id<=6)return groundAt(x,id===6&&x>10970);
 if(id<=9)return cityGroundAt(x,id);
 if(id<=12)return groundAtEgypt(x);
 return groundAtNightfall(x);
}
function loadCampaignRoster(id, resetAt=null){
 campaignRoster=[];campaignEffects=[];
 for(const [type,...points] of HSL_ROSTER[id]||[]){
  const def=HSL_FOES[type], st=getStage(id);
  for(const x of points){
   if((resetAt!==null&&Math.abs(x-resetAt)<230)||nearRouteCheckpoint(x,st))continue;
   const surface=campaignTerrain(x+def.w/2,id);
   if(!Number.isFinite(surface)||surface>H+15||surface<80)continue;
   const base=def.air?Math.max(52,surface-(type==="lift"?79:131)):surface-def.h;
   campaignRoster.push({type,def,x,y:base,base,home:x,ground:surface,w:def.w,h:def.h,mode:"idle",timer:0,dir:-1,target:x,hit:false,dead:false});
  }
 }
}
function campaignStep(chase=false) {
 const q=Number(keys.ArrowRight)-Number(keys.ArrowLeft);
 const target=(chase?Math.max(0,q):q)*lynx.speed*1.16;
 if(lynx.dashActive){campaignRunVx=(lynx.facing||1)*lynx.speed*.83;return;}
 const turn=target*campaignRunVx<0;
 const amount=lynx.grounded?(target===0?1.52:turn?1.92:1.24):(target===0?.39:.78);
 campaignRunVx+=Math.sign(target-campaignRunVx)*Math.min(amount,Math.abs(target-campaignRunVx));
 if(chase)campaignRunVx=Math.max(0,campaignRunVx);
 lynx.x+=campaignRunVx;
}
function stopCampaignJump(){
 campaignJumpHeld=false;
 if(gameState==="playing"&&lynx.dy<-5.4&&!lynx.airDashActive)lynx.dy=-5.4;
}
function campaignOval(c,x,y,a,b,r=0){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,a,b,r,0,Math.PI*2);ctx.fill();}
function campaignOverlap(x,y,w,h){
 return lynx.x<x+w&&lynx.x+lynx.width>x&&lynx.y<y+h&&lynx.y+lynx.height>y;
}
function campaignHurt(){
 if(lynx.isHit||lynx.dashActive||lynx.airDashActive||lynx.dashSafeTimer>0||lynx.starTimer>0)return false;
 lynx.hp=Math.max(0,lynx.hp-1);lynx.isHit=true;lynx.dy=-7;
 combo.count=0;combo.multiplier=1;combo.timer=0;
 startPlayerHitTimer();triggerShake(5);playSfx('hit',.65);
 if(lynx.hp===0)gameState="gameover";
 return true;
}
function campaignTell(e){
 const x=e.x-cameraX,y=e.y,d=e.def;
 const charge=1-e.timer/d.tell;
 if(d.air){
  const tx=e.target-cameraX;const gy=campaignTerrain(e.target);
  artPoly(d.accent+"36",[[x+e.w/2,y+e.h],[tx-23,gy],[tx+23,gy]]);
  artLine(d.accent,2,[[tx-23,gy-1],[tx+23,gy-1]]);
  artLine('#ffb278',2,[[tx-23,gy+2],[tx-23+46*charge,gy+2]]);
 }else{
  const foot=campaignTerrain(e.x+e.w/2);
  const reach=e.type==="crowdBot"?68:e.type==="salvage"?91:48;
  artLine(d.accent,1.5,[[x+e.w*.5,foot-1],[x+e.w*.5+e.dir*reach*charge,foot-1]]);
  artLine(d.accent,2,[[x+e.w*.5-6,y-10],[x+e.w*.5,y-15],[x+e.w*.5+6,y-10]]);
 }
}
function drawCampaignFoe(e){
 const x=e.x-cameraX,y=e.y,w=e.w,h=e.h,d=e.def;
 const warm=e.mode==="tell";
 if(warm)campaignTell(e);
 ctx.save();
 const phase=frameCount*.25+e.home*.04;
 if(!d.air)campaignOval(d.ink+"5a",x+w*.5,campaignTerrain(e.x+w*.5)+1,w*.52,3);
 if(e.type==="scorpion"&&e.mode==="idle"){
  for(let j=0;j<3;j++)campaignOval(d.coat+"ae",x+10+j*11,y+h-2,12-j*2,3);
  ctx.restore();return;
 }
 if(e.type==="beetle"){
  campaignOval(d.ink,x+w*.47,y+h*.57,16,10,phase*.04);
  campaignOval(d.coat,x+w*.43,y+h*.48,12,8,phase*.05);
  artLine(d.accent,2,[[x+w*.42,y+4],[x+w*.52,y+11],[x+w*.52,y+17]]);
  campaignOval(d.accent,x+w*.5+e.dir*11,y+10,2,2);
 }else if(e.type==="frog"){
  const bulge=warm?4:0;
  campaignOval(d.ink,x+w*.52,y+14,w*.49,10+bulge);
  campaignOval(d.coat,x+w*.48,y+11,w*.39,8+bulge);
  campaignOval(d.accent,x+w*.53+e.dir*7,y+5-bulge,5,6);
  campaignOval(d.ink,x+w*.54+e.dir*8,y+4-bulge,1.8,2.4);
  artLine(d.ink,2,[[x+6,y+17],[x+2,y+22],[x+18,y+23]]);
 }else if(e.type==="scorpion"){
  campaignOval(d.ink,x+w*.5,y+16,15,8);
  campaignOval(d.coat,x+w*.5,y+13,13,6);
  artLine(d.ink,5,[[x+w*.5-e.dir*14,y+15],[x+w*.5-e.dir*19,y+5],[x+w*.5-e.dir*15,y+1],[x+w*.5-e.dir*7,y+3]]);
  artLine(d.accent,2,[[x+w*.5-e.dir*14,y+14],[x+w*.5-e.dir*18,y+5],[x+w*.5-e.dir*11,y+2]]);
  artPoly(d.coat,[[x+w*.5+e.dir*9,y+14],[x+w*.5+e.dir*22,y+6],[x+w*.5+e.dir*18,y+14],[x+w*.5+e.dir*22,y+20]]);
 }else if(e.type==="goat"){
  campaignOval(d.ink,x+w*.5,y+15,18,11);
  campaignOval(d.coat,x+w*.46,y+12,14,8);
  campaignOval(d.coat,x+w*.5+e.dir*12,y+10,7,7);
  artLine(d.accent,3,[[x+w*.5+e.dir*13,y+6],[x+w*.5+e.dir*10,y-1],[x+w*.5+e.dir*4,y-2]]);
  for(let j=0;j<3;j++){const px=x+9+j*8, k=e.mode==="active"?Math.sin(phase+j)*4:0;artLine(d.ink,3,[[px,y+20],[px+k,y+28],[px+k+3,y+28]]);}
  if(warm&&frameCount%6===0)campaignOval(d.accent,x+e.dir*4,y+h,6,2);
 }else if(e.type==="hawk"){
  const flap=Math.sin(phase)*7,m=x+w/2;
  artPoly(d.ink,[[m-24,y+1-flap],[m-6,y+5],[m,y+9],[m+7,y+5],[m+25,y+1-flap],[m+13,y+16],[m,y+19],[m-15,y+16]]);
  campaignOval(d.coat,m,y+12,13,7);
  artPoly(d.accent,[[m+e.dir*9,y+9],[m+e.dir*19,y+12],[m+e.dir*9,y+14]]);
 }else if(e.type==="sentry"){
  artPoly(d.ink,[[x+1,y+h],[x+4,y+11],[x+10,y+2],[x+23,y],[x+29,y+12],[x+30,y+h]]);
  for(let i=0;i<3;i++)artPoly(d.coat,[[x+5,y+14+i*10],[x+27,y+14+i*10],[x+25,y+22+i*10],[x+7,y+23+i*10]]);
  ctx.fillStyle=e.mode==="idle"?"#605449":d.accent;ctx.fillRect(x+8,y+9,5,3);ctx.fillRect(x+19,y+8,5,3);
 }else{
  const box=e.type==="salvage"||e.type==="crowdBot";
  artPoly(d.ink,[[x+1,y+7],[x+9,y+1],[x+w-7,y+1],[x+w-1,y+9],[x+w-5,y+h-4],[x+5,y+h-4]]);
  artPoly(d.coat,[[x+5,y+8],[x+13,y+4],[x+w-8,y+5],[x+w-4,y+9],[x+w-11,y+h-7],[x+8,y+h-7]]);
  ctx.fillStyle=warm?"#fff3c0":d.accent;ctx.fillRect(x+8,y+9,w-16,3);
  if(d.air){artLine(d.accent,2,[[x+4,y+1],[x-6,y-1],[x-11,y+1]]);artLine(d.accent,2,[[x+w-4,y+1],[x+w+6,y-1],[x+w+11,y+1]]);}
  else{campaignOval(d.ink,x+11,y+h-2,7,3.5);campaignOval(d.ink,x+w-11,y+h-2,7,3.5);}
  if(box){ctx.fillStyle=d.ink;ctx.fillRect(x+w/2-7,y+14,14,8);ctx.fillStyle=d.accent;ctx.fillRect(x+w/2-2,y+15,4,5);}
 }
 ctx.restore();
}
function tickCampaignRoster(){
 const id=currentLevel;
 if(gameState!=="playing"||id===15||id===16||(id===5&&avalanche.active)||(id===12&&(egyptPhoenix.active||egyptPhoenix.escapeActive||egyptPhoenix.escaped)))return;
 for(const e of campaignRoster){
  if(e.dead||e.x<cameraX-132||e.x>cameraX+W+155)continue;
  const d=e.def;
  if(e.mode==="idle"&&Math.abs(lynx.x-e.x)<d.notice&&Math.abs(lynx.y-e.y)<175){
   e.mode="tell";e.timer=d.tell;e.dir=lynx.x<e.x?-1:1;
   e.target=Math.max(e.home-110,Math.min(e.home+125,lynx.x+lynx.width/2));
  }else if(e.mode==="tell"&&--e.timer<=0){
   e.mode="active";e.timer=d.hot;e.hit=false;
   if(e.type==="salvage")campaignEffects.push({x:e.x+e.dir*32,y:e.ground-14,w:26,h:14,dx:e.dir*4.7,life:32,kind:"rubble"});
   if(e.type==="crowdBot")campaignEffects.push({x:e.x+(e.dir>0?25:-70),y:e.ground-18,w:58,h:18,dx:0,life:39,kind:"barrier"});
  }else if(e.mode==="active"){
   let t=1-e.timer/d.hot;
   if(e.type==="frog")e.y=e.base-Math.sin(t*Math.PI)*53;
   if(d.air){
    e.x=e.home+(e.target-e.home)*Math.sin(t*Math.PI);
    e.y=e.base+(e.ground-d.h-e.base-2)*Math.sin(t*Math.PI);
   }else if(d.pace>0){
    const to=e.x+e.dir*d.pace;
    if(Math.abs(to-e.home)<205&&Math.abs(campaignTerrain(to+d.w/2)-e.ground)<43)e.x=to;
    if(e.type!=="frog")e.y=campaignTerrain(e.x+d.w/2)-d.h;
   }
   if(--e.timer<=0){e.mode="recover";e.timer=d.recover;e.y=e.base;}
  }else if(e.mode==="recover"&&--e.timer<=0){
   e.mode="idle";e.x=e.home;e.y=e.base;
  }
  drawCampaignFoe(e);
  if(e.mode==="idle"&&e.type==="scorpion")continue;
  if(!campaignOverlap(e.x,e.y,e.w,e.h))continue;
  if(lynx.dashActive||lynx.groundSlamActive||(lynx.dy>1.2&&lynx.y+lynx.height<e.y+Math.max(12,e.h*.5))){
   e.dead=true;lynx.score+=90;
   if(!lynx.dashActive)lynx.dy=-8;
   spawnParticles(e.x+e.w/2,e.y+5,e.def.accent,9);playSfx('stomp',.4);
  }else if(e.mode==="active"&&!e.hit&&campaignHurt())e.hit=true;
 }
 for(let i=campaignEffects.length-1;i>=0;i--){
  const e=campaignEffects[i];e.x+=e.dx;
  if(--e.life<1){campaignEffects.splice(i,1);continue;}
  const x=e.x-cameraX;
  if(e.kind==="barrier"){
   artPoly('#ffbd6b5e',[[x,e.y+e.h],[x+5,e.y],[x+e.w-5,e.y],[x+e.w,e.y+e.h]]);
   artLine('#ffd28c',2,[[x+4,e.y],[x+e.w-4,e.y]]);
  }else artPoly('#9f837e',[[x,e.y+12],[x+3,e.y+4],[x+15,e.y],[x+26,e.y+7],[x+23,e.y+13]]);
  if(!e.hit&&campaignOverlap(e.x,e.y,e.w,e.h)&&campaignHurt())e.hit=true;
 }
}
function campaignCivilianCrowd(){
 if(currentLevel!==10)return;
 repeatWorld(960,1,(k,sx)=>{
  if(k<1)return;
  for(let j=0;j<3;j++){
   const x=sx+j*24,w=x+cameraX, lift=Math.abs(lynx.x-w)<180?Math.max(0,Math.sin(frameCount*.17+j))*9:0;
   const y=348-lift, col=['#df9d62','#79b0a2','#e1bb79'][j];
   campaignOval('#48443396',x,350,6,2);
   artPoly(col,[[x-6,y],[x-4,y-16],[x+4,y-16],[x+6,y]]);
   campaignOval('#92664c',x,y-20,5,5);
   artLine(col,2.5,[[x-3,y-13],[x-8,y-12-lift],[x-10,y-17-lift]]);
   artLine(col,2.5,[[x+3,y-13],[x+8,y-12-lift],[x+9,y-17-lift]]);
  }
 });
}
function campaignMechBreakaway(){
 if(currentLevel!==16||!chaseMech.active)return;
 const line=chaseMech.x+chaseMech.w*.72;
 if(frameCount%31===0){
  triggerShake(Math.abs(line-lynx.x)<340?4:1);
  if(line>cameraX-100&&line<cameraX+W+80)spawnParticles(line,346,'#b56767',10);
 }
 const x=line-cameraX;
 if(x>0&&x<W)artLine('#ee8874ab',2,[[x-72,350],[x-52,356],[x-35,350],[x-10,363],[x+3,351]]);
 for(let j=0;j<4;j++){
  const at=Math.floor(line/226)*226-j*226-cameraX;
  if(at<-70||at>W+70)continue;
  artLine('#985a65',2,[[at-24,351],[at+5,361],[at+12,350],[at+39,364]]);
  artLine('#5f4b53',2,[[at+5,329],[at-1,347],[at+4,354]]);
  artPoly('#a96b61',[[at+4,331],[at+14,334],[at+11,340],[at+1,338]]);
 }
}
const campaignLinesSeen=new Set();
let campaignLineTicks=0;
const campaignBossLines={
 3:["SANDSTONE SCORPION","“The sand keeps what falls.”"],
 9:["TOWER GUARDIAN","“Unauthorized ascent. Return to street level.”"],
 12:["GIZA PHOENIX","“You carry a spark into my house of ash.”"],
 15:["NIGHTFALL MECH","“Speed identified. Exit routes closing.”"]
};
function campaignBossBanter(){
 const id=currentLevel,line=campaignBossLines[id];
 if(!line||gameState!=="playing")return;
 const active=id===3?scorpionBoss.active:id===9?cityBoss.active:id===12?egyptPhoenix.active:mechBoss.active;
 if(active&&!campaignLinesSeen.has(id)){campaignLinesSeen.add(id);campaignLineTicks=112;}
 if(campaignLineTicks>0){
  campaignLineTicks--;
  // Never obscure the attack line or block controls. This cue is absent on retries.
  ctx.save();ctx.globalAlpha=Math.min(1,campaignLineTicks/14);
  ctx.font="bold 10px system-ui";ctx.textAlign="left";ctx.fillStyle="#142137e3";
  ctx.fillRect(11,104,247,35);ctx.fillStyle="#ffd193";ctx.fillRect(11,104,2,35);
  ctx.fillText(line[0],19,118);ctx.font="11px system-ui";ctx.fillStyle="#ebf3ff";ctx.fillText(line[1],19,132);ctx.restore();
 }
}
