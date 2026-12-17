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
 10:[["scarab",680,4120,7150,13420,19500],["jackal",1900,4700,8970,14710,17940]],
 11:[["sandworm",760,3770,6380,11950,17780],["ibis",4780,7960,12540,16450,18850],["tyrant",7250,15420]],
 12:[["scarab",810,4560,9820],["sentry",1450,3580,7040,11900],["sandworm",4120,7450,13220],["tyrant",13790]],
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
 scarab:{w:46,h:31,notice:236,tell:31,hot:32,recover:48,pace:7.4,ink:"#12263f",coat:"#246fb3",accent:"#88eff6",cue:"shellRattle"},
 sandworm:{w:56,h:73,notice:192,tell:44,hot:38,recover:54,pace:0,ink:"#4b2c41",coat:"#bc8262",accent:"#ffd192",cue:"sandRumble"},
 tyrant:{w:124,h:92,notice:310,tell:51,hot:37,recover:76,pace:7.1,ink:"#30323c",coat:"#747e5a",accent:"#ffce82",cue:"tyrantRoar"},
 ibis:{w:54,h:40,notice:270,tell:43,hot:39,recover:60,pace:0,ink:"#36344d",coat:"#eee1c5",accent:"#82daca",air:true,cue:"wingWhistle"},
 jackal:{w:58,h:37,notice:232,tell:34,hot:38,recover:54,pace:4.2,ink:"#463248",coat:"#c68f60",accent:"#ffc09c",cue:"pawScrape"},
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
 if(getStage(id).world===4)return groundAtGreece(x,id);
 return groundAtNightfall(x);
}
function egyptRosterNear(stageId,x,distance){
 return (HSL_ROSTER[stageId]||[]).some(([, ...points])=>points.some(home=>Math.abs(x-home)<distance && !nearRouteCheckpoint(home,getStage(stageId))));
}
function loadCampaignRoster(id, resetAt=null){
 campaignRoster=[];campaignEffects=[];
 for(const [type,...points] of HSL_ROSTER[id]||[]){
  const def=HSL_FOES[type], st=getStage(id);
  for(const x of points){
   if((resetAt!==null&&Math.abs(x-resetAt)<230)||nearRouteCheckpoint(x,st))continue;
   const surface=(id>=10&&id<=12&&type!=="sentry")?350:campaignTerrain(x+def.w/2,id);
   if(!Number.isFinite(surface)||surface>H+15||surface<80)continue;
   const base=def.air?Math.max(52,surface-(type==="lift"?79:131)):surface-def.h;
   campaignRoster.push({type,def,x,y:base,base,home:x,ground:surface,w:def.w,h:def.h,mode:"idle",timer:0,dir:-1,target:x,hit:false,dead:false});
  }
 }
}
function campaignStep(chase=false) {
 const q=Number(keys.ArrowRight)-Number(keys.ArrowLeft);
 const target=(chase?Math.max(0,q):q)*lynx.speed*speedRouteMultiplier();
 if(lynx.dashActive){campaignRunVx=(lynx.facing||1)*lynx.speed*.83;return;}
 const turn=target*campaignRunVx<0;
 const amount=lynx.grounded?(target===0?1.64:turn?2.08:1.30):(target===0?.40:.78);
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
 if(e.type==="sandworm"){
  const center=x+e.w/2, width=10+24*charge;
  artPoly("#6a4139be",[[center-width,e.ground],[center-7,e.ground-7],[center+9,e.ground-8],[center+width,e.ground]]);
  artLine(d.accent,2,[[center-width,e.ground-2],[center-6,e.ground-5],[center+3,e.ground],[center+width,e.ground-2]]);
  for(let j=0;j<6;j++)campaignOval("#ffce8d",center+Math.sin(frameCount*.22+j*3)*width,e.ground-2-(frameCount+j*7)%18,1.5,1);
 }else if(d.air){
  const tx=e.target-cameraX;const gy=campaignTerrain(e.target);
  artPoly(d.accent+"36",[[x+e.w/2,y+e.h],[tx-23,gy],[tx+23,gy]]);
  artLine(d.accent,2,[[tx-23,gy-1],[tx+23,gy-1]]);
  artLine('#ffb278',2,[[tx-23,gy+2],[tx-23+46*charge,gy+2]]);
 }else{
  const foot=e.ground;
  const reach=e.type==="tyrant"?150:e.type==="crowdBot"?68:e.type==="salvage"?91:48;
  artLine(d.accent,1.5,[[x+e.w*.5,foot-1],[x+e.w*.5+e.dir*reach*charge,foot-1]]);
  artLine(d.accent,2,[[x+e.w*.5-6,y-10],[x+e.w*.5,y-15],[x+e.w*.5+6,y-10]]);
 }
}
const HSL_BRACED_BODIES=new Set(["beetle","goat","skate","sentry","scarab","tyrant","crowdBot"]);
const HSL_DANGEROUS_BODIES=new Set(["beetle","goat","skate","salvage","sentry","scarab","tyrant","crowdBot"]);
function drawCampaignFoe(e){
 if(e.mode==="tell")campaignTell(e);
 // The sandworm stays beneath the floor before bursting through it.
 if(e.type==="sandworm"){
  const rise=e.mode==="active"?Math.min(1,(1-e.timer/e.def.hot)*7):e.mode==="recover"?Math.max(0,(e.timer-e.def.recover+13)/13):0;
  if(rise<=0){
   if(e.mode==="idle")artLine("#6e4b45",1.4,[[e.x-cameraX+10,e.ground-1],[e.x-cameraX+23,e.ground-4],[e.x-cameraX+33,e.ground],[e.x-cameraX+45,e.ground-1]]);
   return;
  }
  ctx.save();
  ctx.beginPath();ctx.rect(e.x-cameraX-30,e.ground-110,e.w+60,110);ctx.clip();
  renderEnemySprite({...e,y:e.ground-e.h*rise},frameCount+e.home*.04);
  ctx.restore();return;
 }
 renderEnemySprite(e,frameCount+e.home*.04);
}
function tickCampaignRoster(){
 const id=currentLevel;
 if(gameState!=="playing"||id===15||id===16||(id===5&&avalanche.active)||(id===12&&(egyptPhoenix.active||egyptPhoenix.escapeActive||egyptPhoenix.escaped)))return;
 for(const e of campaignRoster){
  if(e.dead||e.x<cameraX-132||e.x>cameraX+W+155)continue;
  const d=e.def;
  const dangerous=HSL_DANGEROUS_BODIES.has(e.type);
  const pounceLead=dangerous||d.air?90:55;
  if(e.mode==="idle"&&Math.abs(lynx.x-e.x)<d.notice+pounceLead&&Math.abs(lynx.y-e.y)<175){
   e.mode="tell";e.timer=d.tell;e.dir=lynx.x<e.x?-1:1;
   e.target=e.type==="ibis"?lynx.x+lynx.width/2:Math.max(e.home-110,Math.min(e.home+125,lynx.x+lynx.width/2));
   if(d.cue)playSfx(d.cue,.43);
  }else if(e.mode==="tell"&&--e.timer<=0){
   e.mode="active";e.timer=d.hot;e.hit=false;
   if(e.type==="salvage")campaignEffects.push({x:e.x+e.dir*32,y:e.ground-14,w:26,h:14,dx:e.dir*4.7,life:32,kind:"rubble"});
   if(e.type==="sandworm"){spawnParticles(e.x+e.w/2,e.ground-5,d.accent,16);triggerShake(2);}
   if(e.type==="ibis"){
    const aim=e.target, sx=e.x+e.w/2, sy=e.y+e.h*.6, travel=34;
    const gy=currentLevel>=10&&currentLevel<=12?350:campaignTerrain(aim);
    campaignEffects.push({x:sx,y:sy,w:15,h:12,dx:(aim-sx)/travel,dy:(Math.min(358,gy)-sy)/travel,life:40,kind:"sand"});
   }
   if(e.type==="tyrant")triggerShake(3);
   if(e.type==="crowdBot")campaignEffects.push({x:e.x+(e.dir>0?25:-70),y:e.ground-18,w:58,h:18,dx:0,life:39,kind:"barrier"});
  }else if(e.mode==="active"){
   let t=1-e.timer/d.hot;
   if(e.type==="frog")e.y=e.base-Math.sin(t*Math.PI)*53;
   if(e.type==="ibis"){e.y=e.base+Math.sin(t*Math.PI)*17;}
   else if(d.air){
    e.x=e.home+(e.target-e.home)*Math.sin(t*Math.PI);
    e.y=e.base+(e.ground-d.h-e.base-2)*Math.sin(t*Math.PI);
   }else if(d.pace>0){
    const to=e.x+e.dir*d.pace*(difficulty==="hard"?1.22:difficulty==="normal"?1.12:1.03),gy=id>=10&&id<=12&&e.type!=="sentry"?350:campaignTerrain(to+d.w/2);
    if(Math.abs(to-e.home)<(e.type==="tyrant"?250:205)&&Math.abs(gy-e.ground)<43)e.x=to;
    if(e.type==="jackal")e.y=e.ground-d.h-Math.sin(t*Math.PI)*32;
    else if(e.type!=="frog")e.y=gy-d.h;
   }
   if(--e.timer<=0){e.mode="recover";e.timer=d.recover;e.y=e.base;}
  }else if(e.mode==="recover"&&--e.timer<=0){
   e.mode="idle";e.x=e.home;e.y=e.base;
  }
  drawCampaignFoe(e);
  const braced=HSL_BRACED_BODIES.has(e.type)&&(e.mode==="tell"||e.mode==="active");
  if(braced){drawRushGuard(e,e.dir);if(blockEnemyRush(e,e.dir))continue;}
  if(e.mode==="idle"&&e.type==="scorpion")continue;
  const worm=e.type==="sandworm", rise=worm?(e.mode==="active"?Math.min(1,(1-e.timer/e.def.hot)*7):e.mode==="recover"?Math.max(0,(e.timer-e.def.recover+13)/13):0):1;
  if(rise<=0||!campaignOverlap(e.x,worm?e.ground-e.h*rise:e.y,e.w,e.h*rise))continue;
  if(e.type==="tyrant"&&e.mode!=="recover"){
   if(lynx.dashActive&&!e.blocked){playSfx("armor",.35);e.blocked=true;spawnParticles(e.x+e.w*.5,e.y+32,"#ffd393",5);}
   if(!lynx.dashActive)e.blocked=false;
   if(e.mode==="active"&&!e.hit&&campaignHurt())e.hit=true;
   continue;
  }
  if(lynx.dashActive||lynx.groundSlamActive||(lynx.dy>1.2&&lynx.y+lynx.height<e.y+Math.max(12,e.h*.5))){
   e.dead=true;lynx.score+=90;
   if(!lynx.dashActive)lynx.dy=-8;
   spawnParticles(e.x+e.w/2,e.y+5,e.def.accent,9);playSfx('stomp',.4);
  }else if((e.mode==="active"||dangerous&&e.mode==="tell")&&!e.hit&&campaignHurt())e.hit=true;
 }
 for(let i=campaignEffects.length-1;i>=0;i--){
  const e=campaignEffects[i];e.x+=e.dx;e.y+=e.dy||0;
  if(--e.life<1){campaignEffects.splice(i,1);continue;}
  const x=e.x-cameraX;
  if(e.kind==="barrier"){
   artPoly('#ffbd6b5e',[[x,e.y+e.h],[x+5,e.y],[x+e.w-5,e.y],[x+e.w,e.y+e.h]]);
   artLine('#ffd28c',2,[[x+4,e.y],[x+e.w-4,e.y]]);
  }else if(e.kind==="sand"){
   campaignOval("#ae7950aa",x+7,e.y+7,11,6);
   for(let j=0;j<5;j++)campaignOval(j%2?"#e5aa70":"#ffe2a5",x+2+j*3,e.y+5+Math.sin(frameCount*.4+j)*4,2.6,1.6);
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
let campaignBossFeedback=null, campaignBossDashChecked=false, campaignBossWasOpen=false;
function resetBossReadability(){
 campaignBossFeedback=null;campaignBossDashChecked=false;campaignBossWasOpen=false;
}
function campaignCurrentBoss(){
 return currentLevel===3?scorpionBoss:currentLevel===6?eagleBoss:currentLevel===9?cityBoss:currentLevel===12?egyptPhoenix:currentLevel===15?mechBoss:null;
}
function campaignBossReadability(b,oldHp){
 if(!b)return;
 if(!lynx.dashActive&&!lynx.airDashActive)campaignBossDashChecked=false;
 const open=b.active&&((currentLevel===9&&b.laser===null)||b.state==="recover"||b.state==="exposed");
 if(open&&!campaignBossWasOpen&&currentLevel!==9)playSfx("opening",.28);
 campaignBossWasOpen=open;
 if(Number.isFinite(oldHp)&&b.hp<oldHp&&b.x>=cameraX-50&&b.x<=cameraX+W+50){
  campaignBossFeedback={x:b.x+b.w/2,y:b.y-10,label:"−"+(oldHp-b.hp)+" HP",color:"#fff19e",life:28};
  campaignBossDashChecked=true;
 }else if(!campaignBossDashChecked&&b.active&&!b.defeated&&b.hp>0&&currentLevel!==9&&!open&&
           (lynx.dashActive||lynx.airDashActive)&&campaignOverlap(b.x+6,b.y+5,b.w-12,b.h-7)){
  campaignBossFeedback={x:b.x+b.w/2,y:b.y-10,label:"WAIT FOR THE OPENING",color:"#f0f6ff",life:25};
  playSfx("armor",.32);campaignBossDashChecked=true;
 }
 if(campaignBossFeedback){
  const f=campaignBossFeedback;
  ctx.save();ctx.textAlign="center";ctx.font="bold 11px system-ui";
  ctx.globalAlpha=Math.min(1,f.life/12);ctx.strokeStyle="#25253acc";ctx.lineWidth=3;
  const x=Math.max(82,Math.min(W-82,f.x-cameraX)),y=Math.max(91,f.y-(28-f.life)*.7);
  ctx.strokeText(f.label,x,y);ctx.fillStyle=f.color;ctx.fillText(f.label,x,y);ctx.restore();
  if(--f.life<=0)campaignBossFeedback=null;
 }
}
