"use strict";
// World 4. Stage IDs 17–21 are independent of campaign order and save-slot keys.
const GREECE_ROSTER={
 17:{guardian:[780,3800,6920,10180,13940,17560],helios:[3060,8240,12680,15850,18410],cerberus:[5200,9750,14910,16920]},
 18:{guardian:[870,3570,6900,9840,14720,18430],cerberus:[1430,3990,5900,8140,10680,14040,17200,19310],helios:[4620,7290,11830,15480,20050]},
 19:{guardian:[700,3420,6280,9560,13030],helios:[1530,4480,7500,10390,13670],cerberus:[5350,11210]},
 20:{guardian:[880,3670,6690,9970,15020,19140],helios:[2170,5310,8170,10940,13750,18020,20220],cerberus:[4570,7300,12430,16230,19480]},
 21:{guardian:[910,4020,7110,9810,12980,14540],helios:[1850,5440,8240,10730,13850,15240],cerberus:[3130,6210,9260,11720,14190]}
};
const GREEK_FOES={
 guardian:{w:36,h:48,tell:32,active:30,recover:56,detect:300,color:"#FFDEA0"},
 cerberus:{w:79,h:47,tell:38,active:39,recover:60,detect:375,color:"#FFADAB"},
 helios:{w:46,h:62,tell:43,active:34,recover:63,detect:365,color:"#FFE287"}
};
const GREECE_RACE_START=1650, GREECE_RACE_FINISH=10020;
const GREECE_ESCAPE_X=17330;
const GREECE_CUES={
 17:[["ATHENA’S GARDEN","Jump over amber shields, or hit from behind."],["THE OLIVE TERRACES","The low trail winds between the pools. Gold edges mark the fast route."]],
 18:[["LABYRINTH OF KNOSSOS","Race Hermes over the walls or take the lower trail past Cerberus."],["THE HARBOR GATE","Follow the red columns to the ship bound for Athens."]],
 19:[["POSEIDON’S PASSAGE","Stay on deck. Glowing marks warn where lightning will hit."],["LAND AHEAD","Athens is in sight. Poseidon is still between you and the shore."]],
 20:[["ATHENS UNDER WATCH","Zeus is watching from the clouds. Get to the Acropolis."],["ACROPOLIS APPROACH","Cross the market roofs or climb the marble terraces."]],
 21:[["THE ROAD TO OLYMPUS","Reach Zeus’s summit, then get out before the storm closes in."],["THE WESTERN ROAD","Keep moving. The Roman gate is just beyond the aqueduct."]]
};
let greecePlatforms=[],greeceEnemies=[],greeceShots=[],greeceBoss={},greeceStorm={},greeceRace={},greeceCue=null,greeceLastCue=-1;
function groundAtGreece(x,id=currentLevel){
 const v=Math.max(0,x),st=getStage(id);
 if(st.bossX&&v>st.checkpointX-110)return 350; // flat arenas and checkpoint entries
 if(id===17)return 350-9*(1-Math.cos(v/255))-5*(1-Math.cos(v/119));
 if(id===18)return 350-7*(1-Math.cos(v/305));
 if(id===19)return 350-5*(1-Math.cos(v/165));
 if(id===20)return 350-12*(1-Math.cos(v/260))-4*(1-Math.cos(v/87));
 return 350-14*(1-Math.cos(v/390));
}
function greekAct(st=getStage(currentLevel)){return st.id-16;}
function greecePlatform(x,y,w,kind){greecePlatforms.push({x,y,w,h:14,kind});}
function greeceFoes(st,skipX=-1000){
 return Object.entries(GREECE_ROSTER[st.id]).flatMap(([type,homes])=>homes.flatMap(home=>{
  if(nearRouteCheckpoint(home,st)||Math.abs(home-skipX)<240)return [];
  const d=GREEK_FOES[type],ground=groundAtGreece(home+d.w/2,st.id);
  return [{type,home,x:home,y:ground-d.h-(type==="helios"?46:0),ground,w:d.w,h:d.h,dir:-1,mode:"idle",timer:0,hit:false,dead:false}];
 }));
}
function buildGreeceStage(id){
 const st=getStage(id);
 greecePlatforms=[];
 const stride=[0,790,915,1120,845,935][greekAct(st)];
 const end=st.bossX?st.checkpointX-330:st.len-350;
 for(let x=750,i=0;x<end-390;x+=stride,i++){
  if(nearRouteCheckpoint(x+125,st))continue;
  const y=groundAtGreece(x+92,id)-(id===19?42:38);
  if(id===18){
   greecePlatform(x,y,182,"dais");greecePlatform(x+188,y-42,198,"arch");
   if(i%3!==1)greecePlatform(x+397,y-76,156,"arch");
   if(i%3===0)greecePlatform(x+569,y-38,160,"dais");
  }else if(id===19){
   greecePlatform(x,y,164,"deck");
   if(i%2===0){greecePlatform(x+177,y-43,181,"rigging");greecePlatform(x+375,y-12,135,"deck");}
  }else if(id===20||id===21){
   greecePlatform(x,y,180,"marble");
   greecePlatform(x+190,y-35,155,"marble");
   if(i%3!==1)greecePlatform(x+368,y-70,164,"marble");
  }else{
   greecePlatform(x,y,166,"garden");
   if(i%3!==2)greecePlatform(x+179,y-39,150,"garden");
   if(i%3===0)greecePlatform(x+347,y-67,174,"garden");
  }
 }
 if(id===21){
  // Short playable downhill route to the Roman gate, not another boss fight.
  for(const [x,y,w] of [[17710,320,150],[17872,279,166],[18113,317,183],[18600,309,160],[18774,273,185],[19000,309,192]])greecePlatform(x,y,w,"roman");
 }
 placeLevelCoins(175,st.len-270,x=>groundAtGreece(x,id),270);
 for(const p of greecePlatforms){
  if(p.y>303)continue;
  for(let i=0;i<3;i++)coins.push({x:p.x+31+i*38,y:p.y-20,type:i===2?"gold":"silver",collected:false,bobOffset:i*.8});
 }
 placePowerUps(900,st.bossX?st.checkpointX-600:st.len-700,x=>groundAtGreece(x,id),3);
 resetCheckpoint(st.len,x=>groundAtGreece(x,id),st.checkpointX);
 greeceBoss={defeated:false};greeceRace={won:false};
 greeceCue=null;greeceLastCue=-1;
 resetGreeceEncounter(80);
}
function serializeGreeceState(){
 return {defeated:Boolean(greeceBoss.defeated),raceWon:Boolean(greeceRace.won)};
}
function restoreGreeceState(s){
 if(!s||typeof s!=="object")return;
 if(getStage(currentLevel).bossX&&s.defeated===true)greeceBoss.defeated=true;
 if(currentLevel===18&&s.raceWon===true)greeceRace.won=true;
}
function resetGreeceEncounter(x){
 const st=getStage(currentLevel),defeated=Boolean(greeceBoss.defeated),raceWon=Boolean(greeceRace.won);
 greeceEnemies=greeceFoes(st,x);greeceShots=[];
 const zeus=st.id===21,w=zeus?112:96,h=zeus?117:102;
 const hp=st.bossX?(zeus?({easy:5,normal:6,hard:8})[difficulty]:({easy:3,normal:4,hard:5})[difficulty]):0;
 greeceBoss={type:zeus?"zeus":"poseidon",active:false,defeated,hp:defeated?0:hp,maxHp:hp,
  x:(st.bossX||0)+110,y:350-h,w,h,dir:-1,mode:"idle",timer:0,phase:1,attack:0,hit:false,flash:0,anchor:0,marks:[],backGate:0,said:false};
 greeceRace={state:x>=GREECE_RACE_FINISH?"done":x>GREECE_RACE_START?"ready":"wait",won:raceWon,x:Math.max(x+90,GREECE_RACE_START+100),timer:0};
 greeceStorm={tick:0,next:290,mark:null,round:0};
 if(st.id===21&&defeated&&x>=GREECE_ESCAPE_X-1)greeceStorm.next=100;
}
function greekVisualAct(at=cameraX){
 return currentLevel===21&&greeceBoss.defeated&&at>=GREECE_ESCAPE_X-520?6:greekAct();
}
function drawGreeceScenery(cam=cameraX,time=frameCount){
 const options={act:greekVisualAct(cam),width:W,height:H,camera:cam,time,ground:350,terrain:x=>groundAtGreece(x)};
 GreekArt.backdrop(ctx,options);
 GreekArt.floor(ctx,options);
}
function drawGreekBanner(x,y,label,color="#FFF0B2"){
 const sx=x-cameraX;
 if(sx<-230||sx>W+50)return;
 ctx.save();ctx.font="bold 11px system-ui";ctx.textAlign="center";
 const w=Math.max(84,ctx.measureText(label).width+18), ground=groundAtGreece(x);
 ctx.fillStyle="#5D473C";ctx.fillRect(sx-3,y,6,Math.max(0,ground-y));
 ctx.fillStyle="#22233BEF";ctx.fillRect(sx-w/2,y-21,w,24);
 ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.strokeRect(sx-w/2,y-21,w,24);
 ctx.fillStyle=color;ctx.fillText(label,sx,y-5);ctx.restore();
}
function greekMessage(title,body,duration=128){
 greeceCue={title,body,duration,ticks:duration};
}
function tickGreeceMessages(st){
 const group=GREECE_CUES[st.id],later=st.id===21?GREECE_ESCAPE_X:st.len*.72;
 const cue=lynx.x>=later?1:0;
 if(cue!==greeceLastCue){greeceLastCue=cue;greekMessage(...group[cue]);}
}
function drawGreeceMessages(){
 if(!greeceCue||greeceCue.ticks<=0)return;
 const {title,body,ticks}=greeceCue;greeceCue.ticks--;
 ctx.save();ctx.globalAlpha=Math.min(1,ticks/20);ctx.textAlign="left";
 ctx.font="11px system-ui";const w=ctx.measureText(body).width+26;
 ctx.fillStyle="#151831E8";ctx.fillRect(12,103,w,38);
 ctx.fillStyle="#FFE2A1";ctx.fillRect(12,103,3,38);
 ctx.font="bold 10px system-ui";ctx.fillText(title,23,118);
 ctx.font="11px system-ui";ctx.fillStyle="#F5F5FF";ctx.fillText(body,23,133);
 ctx.restore();
}
function greekSprite(e,extra={}){
 GreekArt.sprite(ctx,{type:e.type,x:e.x-cameraX,y:e.y,w:e.w,h:e.h,dir:e.dir,time:frameCount,state:e.mode,phase:e.phase||1,...extra});
}
function greekPlayerCenter(){return lynx.x+lynx.width/2;}
function greekMelee(e,oldFoot){
 const overlapX=lynx.x+lynx.width>e.x+4&&lynx.x<e.x+e.w-4;
 const foot=lynx.y+lynx.height;
 const stomp=overlapX&&lynx.dy>0&&oldFoot<=e.y+17&&foot>=e.y&&lynx.y<e.y;
 const attack=(lynx.dashActive||lynx.airDashActive||lynx.groundSlamActive)&&campaignOverlap(e.x+4,e.y+4,e.w-8,e.h-4);
 return {attack:attack||stomp,stomp};
}
function greekFoeDown(e,stomp){
 e.dead=true;lynx.score+=100;
 registerComboHit(e.x,e.y);spawnParticles(e.x+e.w/2,e.y+e.h*.45,GREEK_FOES[e.type].color,13);
 if(stomp){lynx.dy=-8.5;lynx.grounded=false;}playSfx("stomp",.43);
}
function launchGreekFire(e){
 const d=e.dir,x=e.x+e.w/2,y=e.y+21;
 const lean=Math.max(-1,Math.min(4,(lynx.y+16-y)*.028));
 for(const [delay,dy] of [[0,0],[8,-1.2],[16,1.3]])greeceShots.push({type:"fire",x,y,dx:d*5.2,dy:lean+dy,r:7,life:82,delay,hit:false});
 playSfx("spearTell",.42);
}
function tickGreeceFoes(oldFoot){
 for(const e of greeceEnemies){
  if(e.dead||e.x<cameraX-165||e.x>cameraX+W+170)continue;
  const d=GREEK_FOES[e.type];
  if(e.mode==="idle"){
   if(Math.abs(e.x-greekPlayerCenter())<d.detect&&Math.abs(e.y-lynx.y)<152){
    e.mode="tell";e.timer=d.tell;e.dir=greekPlayerCenter()<e.x+e.w/2?-1:1;
    if(e.type==="cerberus")playSfx("tyrantRoar",.34);
   if(e.type==="guardian")playSfx("armor",.22);
   }
  }else if(--e.timer<=0){
   if(e.mode==="tell"){
    e.mode="active";e.timer=d.active;e.hit=false;if(e.type==="helios")launchGreekFire(e);
   }else if(e.mode==="active"){
    e.mode="recover";e.timer=d.recover;
   }else{
    e.mode="idle";
   }
  }
  if(e.mode==="active"&&e.type!=="helios"){
   e.x=Math.max(e.home-166,Math.min(e.home+166,e.x+e.dir*(e.type==="cerberus"?6.65:4.45)*Math.max(.82,D().enemySpeed)));
  }else if(e.mode==="idle"&&Math.abs(e.x-e.home)>1){
   e.x+=Math.sign(e.home-e.x)*Math.min(1.2,Math.abs(e.home-e.x));
  }
  e.ground=groundAtGreece(e.x+e.w/2);
  const leap=e.type==="cerberus"&&e.mode==="active"?31*Math.sin((1-e.timer/d.active)*Math.PI):0;
  const fly=e.type==="helios"?(e.mode==="recover"?10:31)+5*Math.sin(frameCount*.055+e.home):0;
  e.y=e.ground-e.h-leap-fly;
  if(e.mode==="tell"){
   const xx=e.x-cameraX, mid=xx+e.w/2, charge=1-e.timer/d.tell;
   ctx.save();ctx.globalAlpha=.55+charge*.45;
   artLine(d.color,2,[[mid-8,e.y-8],[mid,e.y-14],[mid+8,e.y-8]]);
   if(e.type==="helios")campaignOval(d.color,mid+e.dir*18,e.y+20,3+charge*6,3+charge*4);
   else artLine(d.color,2,[[mid,e.ground-2],[mid+e.dir*(22+65*charge),e.ground-2]]);
   ctx.restore();
  }
  const braced=(e.type==="guardian"||e.type==="cerberus")&&(e.mode==="tell"||e.mode==="active");
  if(braced){
   drawRushGuard(e,e.dir);
   if(blockEnemyRush(e,e.dir)){greekSprite(e);continue;}
  }
  const hit=greekMelee(e,oldFoot);
  if(hit.attack){greekFoeDown(e,hit.stomp);continue;}
  if((e.mode==="active"||braced)&&e.type!=="helios"&&!e.hit&&campaignOverlap(e.x+9,e.y+8,e.w-18,e.h-8)&&campaignHurt())e.hit=true;
  greekSprite(e);
 }
}
function tickGreekShots(){
 for(let i=greeceShots.length-1;i>=0;i--){
  const q=greeceShots[i];if(q.delay>0){q.delay--;continue;}
  q.x+=q.dx;q.y+=q.dy||0;
  if(q.type==="wave")q.y=groundAtGreece(q.x)-10;
  if(--q.life<=0||q.x<-20||q.x>getStage(currentLevel).len+20){greeceShots.splice(i,1);continue;}
  const x=q.x-cameraX;
  if(x<-75||x>W+75)continue;
  if(q.type==="wave"){
   const col=q.zeus?"#E4CEFF":"#B5E9FF";
   artPoly(q.zeus?"#8666CBAA":"#4099BCAA",[[x-19,q.y+10],[x-8,q.y-8],[x+4,q.y-13],[x+15,q.y-1],[x+19,q.y+10]]);
   artLine(col,2.5,[[x-17,q.y+7],[x-6,q.y-5],[x+4,q.y-10],[x+14,q.y+2]]);
  }else{
   campaignOval("#FD95428A",x-q.dx*1.8,q.y+1,q.r*1.8,q.r*.72);
   campaignOval("#FEAA56",x,q.y,q.r,q.r*.9);campaignOval("#FFF4AA",x+1,q.y-2,q.r*.52,q.r*.43);
  }
  const hit=q.type==="wave"?campaignOverlap(q.x-17,q.y-7,34,17):campaignOverlap(q.x-q.r,q.y-q.r,q.r*2,q.r*2);
  if(hit&&!q.hit&&campaignHurt())q.hit=true;
 }
}
function tickHermesRace(){
 if(currentLevel!==18)return;
 drawGreekBanner(GREECE_RACE_START-126,299,"HERMES CHALLENGE");
 drawGreekBanner(GREECE_RACE_FINISH,299,"FINISH · HARBOR ROAD");
 const r=greeceRace;
 if(r.state==="wait"&&lynx.x>GREECE_RACE_START-275)r.state="ready";
 if(r.state==="ready"&&lynx.x>=GREECE_RACE_START){
  r.state="race";r.x=Math.min(GREECE_RACE_FINISH-60,lynx.x+82);
  greekMessage("HERMES","“Catch me if you can, Speed.” Follow the gold route above Cerberus.",122);
 }
 if(r.state==="wait"||r.state==="done")return;
 if(r.state==="race"){
  const pace=difficulty==="easy"?6.7:difficulty==="hard"?9.35:8.05;
  r.x=Math.min(GREECE_RACE_FINISH,r.x+pace+Math.sin(frameCount*.043)*.8);
  if(lynx.x>=GREECE_RACE_FINISH||r.x>=GREECE_RACE_FINISH){
   const won=lynx.x>=GREECE_RACE_FINISH&&r.x<GREECE_RACE_FINISH;
   r.state="finish";r.timer=145;
   if(won&&!r.won){
    r.won=true;lynx.coins+=25;lynx.score+=350;playSfx("win",.28);saveGame();
   }
   greekMessage(won?"YOU BEAT HERMES":"HERMES REACHED THE GATE",won?"25 bonus coins. Next stop: the harbor.":"The race is optional. Follow the road to the harbor.",140);
  }
 }
 if(r.state==="finish"&&--r.timer<=0)r.state="done";
 const x=r.state==="ready"?r.x:Math.min(GREECE_RACE_FINISH,r.x);
 if(x>cameraX-65&&x<cameraX+W+65){
  const h=52,w=47,y=groundAtGreece(x)-h-(r.state==="race"?Math.max(0,Math.sin(frameCount*.15))*38:0);
  if(r.state==="race")for(let i=1;i<=4;i++)artLine("#FFE9A66F",1+i*.35,[[x-cameraX-i*11,y+h*.55+i],[x-cameraX+8-i*8,y+h*.55+i]]);
  greekSprite({type:"hermes",x,y,w,h,dir:1,mode:r.state==="race"?"active":"idle"});
 }
 if(r.state==="race"){
  ctx.save();ctx.fillStyle="#21243CE3";ctx.fillRect(14,47,190,39);
  ctx.font="bold 10px system-ui";ctx.fillStyle="#FFD983";ctx.textAlign="left";ctx.fillText("RACE HERMES  ·  OPTIONAL",21,60);
  const track=168,frac=x=>Math.max(0,Math.min(1,(x-GREECE_RACE_START)/(GREECE_RACE_FINISH-GREECE_RACE_START)));
  ctx.fillStyle="#7B7D91";ctx.fillRect(23,73,track,2);
  campaignOval("#FFD16E",23+track*frac(r.x),74,4,4);campaignOval("#71DFFF",23+track*frac(lynx.x),74,4.5,4.5);
  ctx.restore();
 }
}

function greekStrike(x,wide,kind){
 return {x,wide,kind,age:0,hit:false};
}
function drawGreekStrike(m,left){
 const x=m.x-cameraX,y=groundAtGreece(m.x),warning=m.age<left,k=m.wide;
 if(x<-k||x>W+k)return;
 ctx.save();
 if(warning){
  const t=m.age/left,phase=.45+.35*Math.sin(m.age*.23)**2;
  ctx.globalAlpha=phase;
  ctx.fillStyle=m.kind==="water"?"#71CBF0":"#FFDC99";
  ctx.fillRect(x-k,y-3,k*2,4);
  artPoly(m.kind==="water"?"#61CFFA6F":"#FFE4A76F",[[x-k,y-1],[x-k*.52,y-16],[x+k*.52,y-16],[x+k,y-1]]);
  artLine("#F7F7FF",2,[[x-k,y+4],[x-k+2*k*t,y+4]]);
  artLine("#F7F7FF",1.5,[[x-7,y-22],[x,y-14],[x+7,y-22]]);
 }else if(m.kind==="water"){
  const u=(m.age-left)/24,h=100*Math.sin(Math.PI*Math.min(1,u));
  ctx.globalAlpha=Math.max(.22,1-u*.7);
  artPoly("#5FCDEEAD",[[x-k,y],[x-k*.57,y-h*.62],[x-4,y-h],[x+k*.39,y-h*.82],[x+k,y]]);
  artLine("#DAF6FF",3,[[x-k*.4,y-3],[x-8,y-h*.69],[x-2,y-h],[x+11,y-h*.81]]);
 }else{
  ctx.globalAlpha=Math.max(.18,1-(m.age-left)/18);
  artLine("#B9A2FF",12,[[x+24,0],[x-12,100],[x+15,135],[x-15,206],[x+5,234],[x,y]]);
  artLine("#F9F3FF",3,[[x+24,0],[x-12,100],[x+15,135],[x-15,206],[x+5,234],[x,y]]);
  campaignOval("#EBE0FFA0",x,y-2,k,6);
 }
 ctx.restore();
}
function greekStrikeCollision(m,left){
 if(m.age===left){playSfx(m.kind==="water"?"sandRumble":"armor",.44);spawnParticles(m.x,groundAtGreece(m.x)-3,m.kind==="water"?"#B3EFFF":"#F5DCFF",9);}
 if(m.age>=left&&m.age<left+(m.kind==="water"?19:8)){
  const floor=groundAtGreece(m.x),h=m.kind==="water"?70:floor;
  if(!m.hit&&campaignOverlap(m.x-m.wide*.67,floor-h,m.wide*1.34,h)&&campaignHurt())m.hit=true;
 }
}
function tickGreeceStorm(st){
 if(greekAct(st)<3)return;
 const a=greeceStorm;
 a.tick++;
 const activeArena=greeceBoss.active&&!greeceBoss.defeated;
 const quiet=nearRouteCheckpoint(lynx.x,st)&&!(st.id===21&&greeceBoss.defeated);
 if(a.mark&&(quiet||activeArena))a.mark=null;
 if(!a.mark&&a.tick>=a.next&&!activeArena&&!quiet){
  const toRome=st.id===21&&greeceBoss.defeated;
  const delay=toRome?245+((a.round*61)%117):515+((a.round*83)%245);
  const dir=campaignRunVx<-.8?-1:1,x=Math.max(170,Math.min(st.len-155,greekPlayerCenter()+dir*(toRome?120:112)));
  if(!nearRouteCheckpoint(x,st)||toRome){
   a.mark=greekStrike(x,26,"lightning");a.next=a.tick+delay;a.round++;
   playSfx("sandRumble",.30);
  }else a.next=a.tick+46;
 }
 const m=a.mark;
 if(!m)return;
 const warn=st.id===21&&greeceBoss.defeated?54:62;
 if(m.age<warn){
  ctx.save();ctx.globalAlpha=.09+.045*Math.sin(m.age*.13);ctx.fillStyle="#36305A";ctx.fillRect(0,0,W,H);ctx.restore();
  for(let i=0;i<24;i++){
   const x=((frameCount*12+i*133-cameraX*.48)%W+W)%W,y=(frameCount*16+i*77)%351;
   artLine("#BFD7E560",1,[[x,y],[x-6,y+15]]);
  }
 }
 drawGreekStrike(m,warn);greekStrikeCollision(m,warn);
 if(++m.age>=warn+20)a.mark=null;
}
function greekBossHit(b,st,stomp){
 if(b.mode!=="exposed"||b.hit||b.defeated)return false;
 b.hit=true;b.hp=Math.max(0,b.hp-1);b.flash=26;
 if(stomp){lynx.grounded=false;lynx.dy=-9;}
 registerComboHit(b.x+30,b.y);triggerShake(4);playSfx("hit",.65);
 spawnParticles(b.x+b.w/2,b.y+b.h*.35,b.type==="zeus"?"#E9C8FF":"#9DEFFF",20);
 if(b.hp>0)return true;
 b.defeated=true;b.active=false;b.marks=[];greeceShots=[];
 lynx.score+=b.type==="zeus"?650:400;
 // Save beyond the opened barrier so a reload doesn't replay a defeated god.
 const forward=st.id===21?GREECE_ESCAPE_X:st.lockX+145;
 checkpoint.x=forward;checkpoint.y=groundAtGreece(forward)-60;checkpoint.active=true;checkpoint.flash=75;
 checkpoint.respawnHp=Math.max(2,lynx.hp);checkpoint.dashUnlocked=lynx.dashUnlocked;
 for(const f of routeCheckpoints){if(f.x<forward)f.active=true;}
 if(st.id===21){
  greeceLastCue=1;greekMessage("ESCAPE TO ROME","Zeus is down. Run for the western gate before the storm hits.",177);
  Object.assign(greeceStorm,{next:greeceStorm.tick+110,mark:null,round:0});
 }else greekMessage("POSEIDON YIELDS","The deck is clear. Head ashore for Athens.",145);
 saveGame();return true;
}
function hitGreeceRay(p,hits){
 const foe=greeceEnemies.find(e=>!e.dead&&hits(p,e));
 if(foe){greekFoeDown(foe,false);return true;}
 return greeceBoss.active&&hits(p,greeceBoss)&&greekBossHit(greeceBoss,getStage(currentLevel),false);
}
function greekBossCharge(b,st){
 b.dir=greekPlayerCenter()<b.x+b.w*.5?-1:1;
 const hard=b.phase===2,zeus=b.type==="zeus";
 b.kind=zeus?(b.attack%3===2?"wave":"lightning"):(b.attack%2===0?"wave":"water");
 b.mode="tell";b.timer=zeus&&hard?51:62;b.tellLength=b.timer;b.hit=false;
 b.marks=[];
 if(b.kind!=="wave"){
  const target=Math.max(b.backGate+36,Math.min(st.lockX-38,greekPlayerCenter()+campaignRunVx*13));
  const left=b.backGate+34,right=st.lockX-34;
  const points=[target];
  if(hard||zeus)points.push(target+(target<(left+right)*.5?121:-121));
  if(zeus&&hard)points.push(target+(target<(left+right)*.5?246:-246));
  b.marks=points.filter(x=>x>=left&&x<=right).map(x=>greekStrike(x,zeus?28:35,b.kind));
 }
 playSfx(zeus?"armor":"sandRumble",.60);
}
function tickGreekBoss(st,oldFoot){
 const b=greeceBoss;
 if(!st.bossX||b.defeated)return;
 const zeus=b.type==="zeus";
 if(!b.active&&lynx.x>=st.bossX-265){
  b.active=true;b.mode="intro";b.timer=143;b.backGate=st.bossX-390;
  b.dir=-1;
  if(!b.said){b.said=true;greekMessage(zeus?"ZEUS":"POSEIDON",
    zeus?"“Defy the sky, and see what it costs you.”":"“No wind carries you past me, little runner.”",132);}
 }
 if(!b.active){
  if(b.x<cameraX+W+75)greekSprite(b);
  return;
 }
 if(b.flash>0)b.flash--;
 if(b.mode==="intro"&&--b.timer<=0)greekBossCharge(b,st);
 else if(b.mode==="tell"&&--b.timer<=0){
  b.mode="strike";b.timer=b.kind==="wave"?44:25;
  if(b.kind==="wave"){
   const mid=b.x+b.w*.5;
   greeceShots.push({type:"wave",x:mid,y:340,dx:b.dir*(zeus?6.4:5.8),life:58,delay:0,zeus,hit:false});
   if(zeus||b.phase===2)greeceShots.push({type:"wave",x:mid,y:340,dx:-b.dir*5,life:40,delay:0,zeus,hit:false});
   playSfx("sandRumble",.57);triggerShake(zeus?4:3);
  }
 }else if(b.mode==="strike"&&--b.timer<=0){
  b.mode="exposed";b.timer=b.phase===2?99:125;b.marks=[];
  playSfx("opening",.6);
 }else if(b.mode==="exposed"){
  const hit=greekMelee(b,oldFoot);
  if(hit.attack)greekBossHit(b,st,hit.stomp);
  if(b.defeated)return;
  if(--b.timer<=0){
   b.mode="reposition";b.timer=46;b.attack++;b.phase=b.hp<=b.maxHp/2&&zeus?2:1;
   const mid=(b.backGate+st.lockX)*.5;
   b.destination=greekPlayerCenter()<mid?mid+122:mid-105;
   b.destination=Math.max(b.backGate+35,Math.min(st.lockX-b.w-20,b.destination));
  }
 }else if(b.mode==="reposition"){
  b.x+=(b.destination-b.x)*.077;b.dir=greekPlayerCenter()<b.x+b.w*.5?-1:1;
  if(--b.timer<=0)greekBossCharge(b,st);
 }
 const float=zeus&&b.mode!=="exposed"?Math.sin(frameCount*.058)*5:0;
 b.y=350-b.h+float;
 for(const m of b.marks){drawGreekStrike(m,b.tellLength-1);greekStrikeCollision(m,b.tellLength-1);m.age++;}
 if(b.mode==="exposed"){
  ctx.save();const mid=b.x-cameraX+b.w*.5;
  ctx.globalAlpha=.19+.05*Math.sin(frameCount*.25);campaignOval("#FFF1AD",mid,b.y+b.h*.57,b.w*.65,b.h*.64);ctx.restore();
  ctx.save();ctx.textAlign="center";ctx.font="bold 10px system-ui";ctx.fillStyle="#24243B";
  ctx.fillRect(mid-41,b.y-22,82,17);ctx.fillStyle="#FFF2B6";ctx.fillText(b.hit?"RECOVERING":"DASH / STOMP",mid,b.y-10);ctx.restore();
 }
 greekSprite(b);
 if(b.flash>0){
  const a=b.flash/26,px=b.x-cameraX+b.w/2,py=b.y-32+(a*16);
  ctx.save();ctx.globalAlpha=a;ctx.textAlign="center";ctx.font="bold 15px system-ui";ctx.lineWidth=4;
  ctx.strokeStyle="#252740";ctx.strokeText("−1 HP",px,py);ctx.fillStyle="#FFF1A4";ctx.fillText("−1 HP",px,py);ctx.restore();
 }
 ctx.save();ctx.fillStyle="#201D36E8";ctx.fillRect(W/2-135,50,270,39);
 ctx.font="bold 11px system-ui";ctx.textAlign="center";ctx.fillStyle="#FFF2B9";
 ctx.fillText(zeus?(b.phase===2?"ZEUS  ·  THUNDER UNLEASHED":"ZEUS  ·  LORD OF THUNDER"):"POSEIDON  ·  AEGEAN CROSSING",W/2,64);
 ctx.fillStyle="#4F486A";ctx.fillRect(W/2-122,72,244,8);
 ctx.fillStyle=b.mode==="exposed"&&!b.hit?"#FFF0A6":zeus?"#C1A2FE":"#8BDFF8";
 ctx.fillRect(W/2-122,72,244*b.hp/b.maxHp,8);ctx.restore();
}
function updateDrawGreece(){
 const st=getStage(currentLevel),len=st.len,previousX=lynx.x;
 let oldFoot=lynx.y+lynx.height;
 updateNewAbilityInput();
 if(lynx.airDashActive){lynx.x+=14*lynx.airDashDir;lynx.dy=0;}
 else{
  lynx.dy=lynx.groundSlamActive?Math.min(23,Math.max(19,lynx.dy+1.8)):lynx.dy+gravity;
  lynx.y+=lynx.dy;campaignStep();
 }
 handleDash();
 const locked=st.bossX&&!greeceBoss.defeated;
 // Once Speed is on the road to Rome, turning around cannot reset the escape.
 const escaping=st.id===21&&greeceBoss.defeated&&previousX>=GREECE_ESCAPE_X;
 const left=escaping?GREECE_ESCAPE_X:locked&&greeceBoss.active?greeceBoss.backGate:0;
 const right=locked?st.lockX:len;
 lynx.x=Math.max(left,Math.min(right-lynx.width,lynx.x));
 const floor=groundAtGreece(lynx.x+lynx.width*.5,st.id);
 let landing=Infinity,feet=lynx.y+lynx.height;
 if(lynx.dy>=0){
  for(const p of greecePlatforms){
   if(lynx.x+lynx.width*.8>p.x&&lynx.x+lynx.width*.2<p.x+p.w&&oldFoot<=p.y+2&&feet>=p.y)
    landing=Math.min(landing,p.y);
  }
  if(feet>=floor)landing=Math.min(landing,floor);
 }
 let grounded=Number.isFinite(landing);
 if(grounded){lynx.y=landing-lynx.height;lynx.dy=0;}
 grounded=landFastLane(grounded);
 updateJumpMechanics(grounded);updateAbilityLanding(grounded);tickAbilityTimers();
 updateCamera(len,previousX);
 drawGreeceScenery();
 const art=greekVisualAct();
 for(const p of greecePlatforms){
  const x=p.x-cameraX;
  if(x+p.w<0||x>W)continue;
  GreekArt.platform(ctx,{act:p.kind==="roman"?6:art,x,y:p.y,w:p.w,h:p.h,time:frameCount,kind:p.kind});
 }
 if(locked&&greeceBoss.active)drawLockedGate(greeceBoss.backGate,"",107,243);
 if(locked)drawLockedGate(st.lockX,st.id===19?"DEFEAT POSEIDON":"DEFEAT ZEUS");
 const label=st.id===21?"ROME":nextCampaignStage()?.code||"EXIT";
 drawFlag(len-100,groundAtGreece(len-100)-79,st.accent,label);
 if(st.id===21&&greeceBoss.defeated)drawGreekBanner(GREECE_ESCAPE_X+157,300,"WESTERN ROAD · ROME");
 if(st.id===17)drawGreekBanner(540,300,"ATHENA’S SACRED GROVE");
 if(st.id===20)drawGreekBanner(510,300,"ATHENS · LOWER AGORA");
 if(st.id===19)drawGreekBanner(520,300,"AEGEAN · BOUND FOR ATHENS");
 tickGreeceMessages(st);tickHermesRace();
 if(!greeceBoss.active||greeceBoss.defeated)tickGreeceFoes(oldFoot);
 tickGreeceStorm(st);tickGreekBoss(st,oldFoot);tickGreekShots();
 drawCoins();drawPowerUps();checkCoinCollect();checkPowerUpCollect();checkCheckpointTouch();drawCheckpoint();
 updateParticles();updateDeathAnims();updateCombo();
 drawGroundSlamImpact();drawLynx();drawHUD(getStageLabel(st.id),st.accent);drawAbilityHUD();drawHpBar();
 drawMiniMap(len,greeceEnemies.filter(e=>!e.dead));drawProgressBar(lynx.x,len);drawGreeceMessages();
 if(gameState==="playing"&&lynx.x>=len-100&&(!st.bossX||greeceBoss.defeated))finishCampaignStage();
}
