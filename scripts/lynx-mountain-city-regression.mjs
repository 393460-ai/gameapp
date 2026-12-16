// Disposable Chromium checks for Snowline/Giantwood enemies, avalanche rules,
// and the World 3 ruins/tower routes. Campaign storage and score posts are blocked.
// Usage: node scripts/lynx-mountain-city-regression.mjs [Preview origin]
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const origin=(process.argv[2]||`https://${process.env.REPLIT_DEV_DOMAIN}`).replace(/\/$/,"");
const profile=await mkdtemp(join(tmpdir(),"lynx-mtn-city-"));
const screenshots=await mkdtemp(join(tmpdir(),"lynx-mtn-city-shots-"));
const chrome=spawn(process.env.CHROME_BIN||"/repl/tools/bin/chromium",[
  "--headless=new","--no-sandbox","--disable-gpu","--disable-dev-shm-usage",
  "--remote-debugging-port=0",`--user-data-dir=${profile}`,"--window-size=1360,900","about:blank"
],{stdio:["ignore","ignore","pipe"]});

let socket;
try{
  const port=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error("Chromium startup timed out")),15000);
    chrome.stderr.on("data",data=>{
      const m=String(data).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);
      if(m){clearTimeout(timer);resolve(m[1]);}
    });
    chrome.on("error",reject);
  });
  const target=await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:"PUT"}).then(r=>r.json());
  socket=new WebSocket(target.webSocketDebuggerUrl);
  let nextId=0;
  const pending=new Map(),browserErrors=[],scorePosts=[];
  socket.addEventListener("message",event=>{
    const msg=JSON.parse(event.data);
    if(msg.method==="Runtime.exceptionThrown")browserErrors.push(msg.params.exceptionDetails.text);
    if(msg.method==="Network.requestWillBeSent"&&msg.params.request.url.includes("/api/scores")&&msg.params.request.method!=="GET")scorePosts.push(msg.params.request.url);
    if(pending.has(msg.id)){
      const p=pending.get(msg.id);pending.delete(msg.id);
      msg.error?p.reject(Error(msg.error.message)):p.resolve(msg.result);
    }
  });
  await new Promise((resolve,reject)=>{
    socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true});
  });
  const call=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++nextId;pending.set(id,{resolve,reject});
    socket.send(JSON.stringify({id,method,params}));
    setTimeout(()=>{if(pending.has(id)){pending.delete(id);reject(Error(`CDP timeout: ${method}`));}},15000);
  });
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const evaluate=async expression=>{
    const result=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
    return result.result.value;
  };
  const waitFor=async(expression,label,timeout=15000)=>{
    const deadline=Date.now()+timeout;
    while(Date.now()<deadline){try{const value=await evaluate(expression);if(value)return value;}catch{}await wait(100);}
    throw Error(`Timed out waiting for ${label}`);
  };
  const game=expression=>evaluate(`(()=>{const h=window.__HSL__;return h?(${expression}):null})()`);
  const key=async(type,keyName,code,vk)=>call("Input.dispatchKeyEvent",{type,key:keyName,code,windowsVirtualKeyCode:vk});
  const step=n=>game(`(()=>{__HSL__.stepTicks(${n});return __HSL__.getState()})()`);
  const screenshot=async(name,draw)=>{
    await game(`(()=>{${draw};return true})()`);
    const shot=await call("Page.captureScreenshot",{format:"jpeg",quality:80,captureBeyondViewport:false});
    const path=join(screenshots,`${name}.jpg`);await writeFile(path,Buffer.from(shot.data,"base64"));return path;
  };

  await call("Page.enable");await call("Runtime.enable");await call("Network.enable");
  await call("Network.setBlockedURLs",{urls:["*api/scores*"]});
  await call("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
  await call("Page.addScriptToEvaluateOnNewDocument",{source:`(()=>{const blocked=new Set(['hsl_savegame','hsl_scores']);const g=Storage.prototype.getItem,s=Storage.prototype.setItem;Storage.prototype.getItem=function(k){return blocked.has(String(k))?null:g.call(this,k)};Storage.prototype.setItem=function(k,v){if(blocked.has(String(k))){window.__blockedGameWrites=(window.__blockedGameWrites||[]).concat(String(k));throw new DOMException('blocked disposable test storage','QuotaExceededError')}return s.call(this,k,v)};window.__heldRaf=[];window.requestAnimationFrame=cb=>{window.__heldRaf.push(cb);return window.__heldRaf.length}})()`});
  await call("Page.navigate",{url:`${origin}/game.html?embed=1&player=DISPOSABLE_MTN_CITY_QA`});
  await waitFor("Boolean(window.__HSL__)","game engine");
  await wait(100);

  const report={preview:`${origin}/game.html?embed=1`,isolation:{},snowFox:{},snowPanda:{},forestFox:{},forestPanda:{},avalanche:{},forestNest:{},ruins:{},tower:{},screenshots:{}};
  const setup=async id=>{
    await game(`(()=>{__HSL__.loadStage(${id});difficulty='normal';lynx.hp=lynx.maxHp;lynx.isHit=false;lynx.hitTimer=0;lynx.starTimer=0;lynx.dashActive=false;keys.ArrowLeft=keys.ArrowRight=keys.ArrowUp=keys.ArrowDown=keys.KeyZ=keys.KeyX=keys.KeyC=false;return true})()`);
    await step(2);
    return game("__HSL__.getState()");
  };
  const touchJump=async()=>{
    await game("__HSL__.triggerTouchJump()");
  };

  // Fox: proximity reveals the shrub, telegraph runs, then a touch jump evades the bite.
  for(const [id,label] of [[5,"snowFox"],[6,"forestFox"]]){
    await setup(id);
    const foe=await evaluate(`(()=>{mtnObjs=mtnObjs.filter(x=>x.type==='foxAmbush');const o=mtnObjs.find(x=>x.type==='foxAmbush');lynx.hp=lynx.maxHp=5;lynx.isHit=false;lynx.hitTimer=0;lynx.grounded=true;lynx.dy=0;lynx.x=o.homeX-70;lynx.y=groundAt(lynx.x)-lynx.height;cameraX=Math.max(0,o.x-300);return {homeX:o.homeX,x:o.x,y:o.y,h:o.h,hp:lynx.hp}})()`);
    assert(Number.isFinite(foe.homeX),`${label}: fox home position missing`);
    await step(1);
    let state=await evaluate(`(()=>mtnObjs.find(x=>x.type==='foxAmbush').state)()`);
    assert.equal(state,"warning",`${label}: bush did not telegraph`);
    report[label].warning=state;
    if(id===5)report.screenshots.snowFox=await screenshot("snow-fox-warning","updateDrawMountain()");
    else report.screenshots.forestFox=await screenshot("forest-fox-warning","updateDrawMountain()");
    await step(30);
    await touchJump();
    await step(1);
    const jump=await game("__HSL__.getState().lynx");
    assert(jump.dy<0,`${label}: touch jump did not start`);
    await step(16);
    const outcome=await evaluate(`(()=>{const o=mtnObjs.find(x=>x.type==='foxAmbush');return {state:o.state,hp:lynx.hp,dead:o.dead,hitThisLunge:o.hitThisLunge,x:o.x,playerY:lynx.y,playerDy:lynx.dy,hitTimer:lynx.hitTimer}})()`);
    assert.equal(outcome.hp,5,`${label}: bite hit despite touch jump: ${JSON.stringify(outcome)}`);
    assert(!outcome.dead,`${label}: fox unexpectedly died during dodge`);
    report[label].dodge=outcome;
    await setup(id);
    const stationary=await evaluate(`(()=>{mtnObjs=mtnObjs.filter(x=>x.type==='foxAmbush');const o=mtnObjs.find(x=>x.type==='foxAmbush');lynx.hp=lynx.maxHp=5;lynx.isHit=false;lynx.hitTimer=0;lynx.grounded=true;lynx.dy=0;lynx.x=o.homeX-56;lynx.y=groundAt(lynx.x)-lynx.height;cameraX=Math.max(0,o.x-300);return {fox:o.homeX,hp:lynx.hp}})()`);
    await step(1);await step(50);
    const bite=await evaluate("(()=>{const o=mtnObjs.find(x=>x.type==='foxAmbush');return {hp:lynx.hp,hitThisLunge:o.hitThisLunge,state:o.state,hitTimer:lynx.hitTimer}})()");
    assert.equal(bite.hp,4,`${label}: stationary player did not take the telegraphed bite`);
    assert(bite.hitThisLunge,`${label}: fox did not register one bite per lunge`);
    report[label].hit={...stationary,...bite};
  }

  // Panda: windup and a real emitted cannonball, then touch-jump/right movement to dodge it.
  for(const [id,label] of [[5,"snowPanda"],[6,"forestPanda"]]){
    await setup(id);
    const setupPanda=await evaluate(`(()=>{mtnObjs=mtnObjs.filter(x=>x.type==='pandaCannon');const o=mtnObjs.find(x=>x.type==='pandaCannon');o.cooldown=0;o.state='perched';lynx.hp=lynx.maxHp=5;lynx.isHit=false;lynx.hitTimer=0;lynx.grounded=true;lynx.dy=0;lynx.x=o.x+260;lynx.y=groundAt(lynx.x)-lynx.height;cameraX=Math.max(0,o.x-300);return {x:o.x,y:o.y,playerX:lynx.x,style:o.style}})()`);
    await step(1);
    let phase=await evaluate(`(()=>mtnObjs.find(x=>x.type==='pandaCannon').state)()`);
    assert.equal(phase,"windup",`${label}: panda did not wind up`);
    if(id===5)report.screenshots.snowPanda=await screenshot("snow-panda-windup","updateDrawMountain()");
    else report.screenshots.forestPanda=await screenshot("forest-panda-windup","updateDrawMountain()");
    await step(42);
    const fired=await evaluate("(()=>({phase:mtnObjs.find(x=>x.type==='pandaCannon').state,shots:mtnProjectiles.map(p=>({x:p.x,y:p.y,vx:p.vx,vy:p.vy,life:p.life})),hp:lynx.hp}))()");
    assert(fired.shots.length>0,`${label}: windup did not fire a cannonball`);
    await touchJump();
    await key("keyDown","ArrowRight","ArrowRight",39);
    await step(70);
    await key("keyUp","ArrowRight","ArrowRight",39);
    const dodged=await game("__HSL__.getState()");
    assert.equal(dodged.lynx.hp,5,`${label}: cannonball was not dodged`);
    report[label]={...setupPanda,windup:phase,fired,dodge:{hp:dodged.lynx.hp,playerX:dodged.lynx.x,gameState:dodged.gameState}};
  }

  // 2.2: ordinary travel before/after chase, left-facing without retreat, Dash clamp,
  // one odd-max-HP hit, and no frame-by-frame drain while contact stays latched.
  await setup(5);
  const pre=await evaluate("(()=>{lynx.x=500;lynx.y=groundAt(500)-lynx.height;keys.ArrowLeft=true;__HSL__.stepTicks(1);keys.ArrowLeft=false;return lynx.x})()");
  assert(pre<500,"Normal movement was blocked before avalanche");
  await evaluate("(()=>{mtnObjs=mtnObjs.filter(o=>o.type==='pandaCannon');mtnProjectiles=[{type:'cannonball',x:avalanche.startX-20,y:groundAt(avalanche.startX)-80,vx:2,vy:0,r:11,life:120}];avalanche.active=false;avalanche.started=false;avalanche.cleared=false;avalanche.x=-220;lynx.x=avalanche.startX-5;lynx.y=groundAt(lynx.x)-lynx.height;lynx.dy=0;lynx.grounded=true;keys.ArrowRight=true;return true})()");
  await step(2);await game("(()=>{keys.ArrowRight=false;return true})()");
  const naturalStart=await evaluate("(()=>({active:avalanche.active,started:avalanche.started,x:lynx.x,remainingProjectiles:mtnProjectiles.length}))()");
  assert(naturalStart.active&&naturalStart.started&&naturalStart.remainingProjectiles===0,"Natural chase start left a cannonball in the active route");
  await evaluate("(()=>{const p=mtnObjs.find(o=>o.type==='pandaCannon');if(p){p.x=lynx.x-220;p.state='windup';p.windup=1;p.cooldown=0}cameraX=Math.max(0,lynx.x-300);return true})()");
  await step(1);
  const chasePanda=await evaluate("(()=>({pandaState:mtnObjs.find(o=>o.type==='pandaCannon')?.state,projectiles:mtnProjectiles.length}))()");
  assert(chasePanda.projectiles===0&&chasePanda.pandaState!=="windup","A panda fired during the active avalanche");
  await evaluate("(()=>{lynx.x=5000;lynx.y=groundAt(5000)-lynx.height;avalanche.active=true;avalanche.started=true;avalanche.cleared=false;avalanche.x=4600;avalanche.speed=4.4;avalanche.hitCooldown=0;avalanche.contactLatched=false;lynx.grounded=true;lynx.dy=0;return true})()");
  const activeStart=await game("__HSL__.getState().lynx.x");
  await game("(()=>{keys.ArrowLeft=true;return true})()");await step(4);
  const left=await game("__HSL__.getState()");
  assert(left.lynx.x>=activeStart,"Left input moved backward during avalanche");
  assert.equal(left.lynx.facing,-1,"Left-facing was not retained during chase");
  await game("(()=>{keys.ArrowLeft=false;lynx.dashCooldown=0;lynx.dashActive=false;return true})()");
  const dashStart=await game("__HSL__.getState().lynx.x");
  await game("(()=>{keys.ArrowLeft=true;keys.KeyZ=true;return true})()");await step(3);
  const dashEnd=await game("__HSL__.getState()");
  await game("(()=>{keys.ArrowLeft=false;keys.KeyZ=false;return true})()");
  assert(dashEnd.lynx.x>=dashStart,"Dash moved backward during avalanche");
  const knockback=await evaluate("(()=>{const o=mtnObjs.find(x=>x.type==='foxAmbush')||{type:'foxAmbush',x:5005,y:0,w:34,h:24,homeX:5010,state:'lunge',timer:2,dir:-1,hitThisLunge:false,dead:false};o.x=5005;o.homeX=5010;o.y=lynx.y+lynx.height-o.h/2;o.state='lunge';o.timer=2;o.dir=-1;o.hitThisLunge=false;o.dead=false;mtnObjs=[o];lynx.x=5000;lynx.y=groundAt(5000)-lynx.height;lynx.dy=0;lynx.grounded=true;lynx.isHit=false;lynx.hitTimer=0;lynx.hp=5;avalanche.active=true;avalanche.started=true;avalanche.cleared=false;avalanche.x=3000;avalanche.speed=4.4;cameraX=4700;const before=lynx.x;__HSL__.stepTicks(1);return {before,after:lynx.x,hp:lynx.hp,hit:lynx.isHit,foxState:o.state}})()");
  assert(knockback.hit&&knockback.after>=knockback.before&&knockback.hp===4,"Enemy knockback moved backward during the active avalanche");
  await evaluate("(()=>{mtnObjs=[];return true})()");
  await evaluate("(()=>{avalanche.active=false;avalanche.cleared=true;lynx.x=5000;lynx.y=groundAt(5000)-lynx.height;lynx.isHit=false;lynx.hitTimer=0;keys.ArrowLeft=true;return true})()");
  await step(1);await game("(()=>{keys.ArrowLeft=false;return true})()");
  const post=await game("__HSL__.getState().lynx.x");
  assert(post<5000,"Normal movement remained blocked after avalanche");

  await evaluate(`(()=>{mtnObjs=[];mtnProjectiles=[];difficulty='normal';lynx.maxHp=5;lynx.hp=5;lynx.isHit=false;lynx.hitTimer=0;lynx.grounded=true;lynx.dy=0;avalanche.active=true;avalanche.started=true;avalanche.cleared=false;avalanche.speed=4.4;avalanche.hitCooldown=0;avalanche.hitCueTimer=0;avalanche.lastDamage=0;avalanche.contactLatched=false;avalanche.x=9000;lynx.x=avalanche.x-lynx.width/2;lynx.y=groundAt(lynx.x)-lynx.height;return true})()`);
  await step(1);
  const first=await evaluate("(()=>({hp:lynx.hp,maxHp:lynx.maxHp,damage:avalanche.lastDamage,cue:avalanche.hitCueTimer,latch:avalanche.contactLatched}))()");
  assert.equal(first.damage,3,"Odd maximum health did not round damage up");
  assert.equal(first.hp,2,"Avalanche did not remove half max HP (rounded up)");
  assert(first.cue>0&&first.latch,"Avalanche hit cue or contact latch missing");
  const sustained=await evaluate(`(()=>{const hp=[];for(let i=0;i<24;i++){lynx.x=avalanche.x-lynx.width/2;lynx.y=groundAt(lynx.x)-lynx.height;__HSL__.stepTicks(1);hp.push(lynx.hp)}return {hp,latch:avalanche.contactLatched}})()`);
  assert(sustained.hp.every(h=>h===2),`One sustained contact drained more than one half-max hit: ${JSON.stringify(sustained)}`);
  assert(sustained.latch,"Contact latch did not remain set during sustained overlap");
  const distinct=await evaluate(`(()=>{lynx.x=avalanche.x+500;lynx.y=groundAt(lynx.x)-lynx.height;lynx.isHit=false;lynx.hitTimer=0;__HSL__.stepTicks(1);for(let i=0;i<95;i++){lynx.x=avalanche.x+500;lynx.y=groundAt(lynx.x)-lynx.height;__HSL__.stepTicks(1)}lynx.hp=5;lynx.isHit=false;lynx.hitTimer=0;lynx.x=avalanche.x-lynx.width/2;lynx.y=groundAt(lynx.x)-lynx.height;__HSL__.stepTicks(1);return {hp:lynx.hp,damage:avalanche.lastDamage,latch:avalanche.contactLatched,cooldown:avalanche.hitCooldown}})()`);
  assert.equal(distinct.hp,2,"A separated contact after recovery did not register a new hit");
  report.avalanche={before:5,naturalStart,chasePanda,first,sustainedHp:sustained.hp,secondDistinct:distinct,preChaseX:pre,chaseX:{from:activeStart,to:left.lynx.x},leftFacing:left.lynx.facing,dashX:{from:dashStart,to:dashEnd.lynx.x},knockback,postChaseX:post};

  // Verify retry initializes a fresh active chase at the checkpoint.
  await evaluate("(()=>{checkpoint.active=true;avalanche.active=false;avalanche.cleared=true;avalanche.contactLatched=true;__HSL__.respawnAtCheckpoint();return true})()");
  const retry=await game("__HSL__.getState().avalanche");
  assert(retry.active&&retry.started&&!retry.cleared&&!retry.contactLatched,"2.2 checkpoint retry did not reset chase state");
  report.avalanche.retry={active:retry.active,started:retry.started,cleared:retry.cleared,contactLatched:retry.contactLatched};

  // Preserve the forest floor-to-nest route, nest checkpoint, boss gate, and ordinary exit.
  const forest=await setup(6);
  const tree=forest.mountain.climbables.find(o=>o.type==="giantTree");
  assert(tree,"2.3 tree climb is missing");
  await game(`(()=>{__HSL__.setLynxPos(${tree.x+tree.w/2-15},260,0,true);cameraX=${tree.x-300};return true})()`);
  // The explicit touch-up control starts and completes the climb.
  await game("(()=>{document.getElementById('tc-up').dispatchEvent(new Event('touchstart',{bubbles:true,cancelable:true}));return true})()");
  await step(84);
  await game("(()=>{document.getElementById('tc-up').dispatchEvent(new Event('touchend',{bubbles:true,cancelable:true}));return true})()");
  const crown=await game("__HSL__.getState().lynx");
  assert(crown.isClimbing&&crown.y<=tree.climbTopY+1,"Touch climb did not reach the Giantwood crown");
  await evaluate(`(()=>{lynx.isClimbing=false;lynx.climbTree=null;lynx.x=${forest.stage.checkpointX-35};lynx.y=220-lynx.height;lynx.dy=0;lynx.grounded=true;cameraX=${forest.stage.checkpointX-300};return true})()`);
  await step(1);
  let nestState=await game("__HSL__.getState()");
  assert(nestState.checkpoint.active&&nestState.checkpoint.x===forest.stage.checkpointX,"Eyrie nest checkpoint did not activate");
  await screenshot("giantwood-nest","updateDrawMountain()");
  await game(`(()=>{__HSL__.setLynxPos(${forest.stage.len-110},220-lynx.height,0,true);__HSL__.stepTicks(1);return true})()`);
  nestState=await game("__HSL__.getState()");
  assert(nestState.lynx.x<=nestState.stage.lockX-nestState.lynx.width&&!nestState.eagleBoss.defeated,"Eagle gate did not remain locked before defeat");
  report.forestNest={crown:{climbing:crown.isClimbing,y:crown.y},checkpoint:{active:nestState.checkpoint.active,x:nestState.checkpoint.x},gateLocked:true};

  // 3.2: structurally connected rubble route, one real jump across the first gap,
  // checkpoint activation, and the regular stage exit.
  const ruins=await setup(8);
  const map=await evaluate("(()=>({ground:cityTerrain.filter(t=>t.isGround).map(t=>({x:t.x,y:t.y,w:t.w})),rubble:cityTerrain.filter(t=>t.rubble).map(t=>({x:t.x,y:t.y,w:t.w})),checkpoint:checkpoint.x}))()");
  assert(map.ground.length>20&&map.rubble.length>20,"3.2 ruined street segments or rubble bridges missing");
  const firstGround=map.ground[0],firstBridge=map.rubble.find(t=>t.x<firstGround.x+firstGround.w&&t.x+t.w>firstGround.x+firstGround.w);
  assert(firstBridge,"First street gap has no rubble bridge");
  await evaluate(`(()=>{lynx.hp=999;lynx.x=${firstGround.x+firstGround.w-48};lynx.y=350-lynx.height;lynx.grounded=true;lynx.dy=0;cameraX=Math.max(0,lynx.x-300);return true})()`);
  await key("keyDown","ArrowRight","ArrowRight",39);await key("keyDown"," ","Space",32);await step(1);await key("keyUp"," ","Space",32);await step(34);await key("keyUp","ArrowRight","ArrowRight",39);
  const gapCross=await game("__HSL__.getState()");
  assert.equal(gapCross.gameState,"playing","3.2 first rubble crossing caused a fall");
  assert(gapCross.lynx.x>firstGround.x+firstGround.w-48,"3.2 input did not cross the first street gap");
  await screenshot("fallen-city-ruins","updateDrawCity()");
  await evaluate(`(()=>{lynx.hp=999;lynx.x=${ruins.stage.checkpointX};lynx.y=cityGroundAt(lynx.x,8)-lynx.height;lynx.dy=0;cameraX=lynx.x-300;return true})()`);
  await step(1);
  const ruinCheckpoint=await game("__HSL__.getState().checkpoint");
  assert(ruinCheckpoint.active&&ruinCheckpoint.x===ruins.stage.checkpointX,"3.2 checkpoint failed");
  await evaluate(`(()=>{__HSL__.setLynxPos(${ruins.stage.len-80},350-lynx.height,0,true);return true})()`);await step(2);
  const ruinExit=await game("__HSL__.getState()");
  assert.equal(ruinExit.gameState,"levelclear","3.2 exit did not clear the act");
  report.ruins={groundSegments:map.ground.length,rubbleBridges:map.rubble.length,firstGap:gapCross.lynx.x,checkpoint:{active:ruinCheckpoint.active,x:ruinCheckpoint.x},exit:ruinExit.gameState};

  // 3.3: real key-driven jumps climb the tower floors; checkpoint, rooftop gate,
  // and the existing Guardian defeat/exit path are checked with an assisted final hit.
  const tower=await setup(9);
  const floors=await evaluate("(()=>cityTerrain.filter(t=>t.towerFloor).map(t=>({x:t.x,y:t.y,w:t.w,level:t.towerFloor})) )()");
  assert.equal(floors.length,5,"3.3 does not expose five playable tower floors");
  report.screenshots.towerApproach=await screenshot("guardian-tower-approach","updateDrawCity()");
  await evaluate("(()=>{lynx.x=15000;lynx.y=321;lynx.dy=0;lynx.grounded=true;cameraX=14664;return true})()");
  report.screenshots.towerEntry=await screenshot("guardian-tower-entry","updateDrawCity()");
  await evaluate("(()=>{lynx.hp=999;lynx.x=15420;lynx.y=350-lynx.height;lynx.dy=0;lynx.grounded=true;cameraX=15120;cityBoss.active=false;cityBoss.defeated=false;return true})()");
  for(let floorIndex=0;floorIndex<floors.length;floorIndex++){
    const floor=floors[floorIndex];
    await key("keyDown","ArrowRight","ArrowRight",39);
    await game(`(()=>{for(let i=0;i<120&&lynx.x<${floor.x-35}&&gameState==='playing';i++)__HSL__.stepTicks(1);return {x:lynx.x,y:lynx.y,grounded:lynx.grounded}})()`);
    await key("keyDown"," ","Space",32);await step(1);await key("keyUp"," ","Space",32);
    const climbResult=await game(`(()=>{let ticks=0;while(ticks<70&&!lynx.grounded&&gameState==='playing'){__HSL__.stepTicks(1);ticks++}return {ticks,x:lynx.x,y:lynx.y,grounded:lynx.grounded,feet:lynx.y+lynx.height,state:gameState}})()`);
    await key("keyUp","ArrowRight","ArrowRight",39);
    assert.equal(climbResult.state,"playing",`3.3 climb fell before floor ${floor.level}`);
    assert(climbResult.grounded,`3.3 did not land after jumping toward floor ${floor.level}`);
    assert(climbResult.feet<=floor.y+22,`3.3 floor ${floor.level} did not raise the playable route`);
  }
  let towerState=await game("__HSL__.getState()");
  await evaluate(`(()=>{lynx.x=17000;lynx.y=${190-29};lynx.dy=0;lynx.grounded=true;cameraX=16700;return true})()`);await step(1);
  let towerCheckpoint=await game("__HSL__.getState()");
  assert(towerCheckpoint.checkpoint.active&&towerCheckpoint.checkpoint.x===17000,"3.3 rooftop checkpoint failed");
  await screenshot("guardian-tower-rooftop","updateDrawCity()");
  await evaluate("__HSL__.respawnAtCheckpoint()");
  const roofRespawn=await game("__HSL__.getState()");
  assert.equal(roofRespawn.lynx.y+roofRespawn.lynx.height,190,"3.3 checkpoint respawn did not place Speed on the rooftop");
  await evaluate(`(()=>{lynx.x=${18480};lynx.y=161;lynx.dy=0;lynx.grounded=true;__HSL__.stepTicks(1);return true})()`);
  let gate=await game("__HSL__.getState()");
  assert(gate.lynx.x<=gate.stage.lockX-gate.lynx.width&&!gate.cityBoss.defeated,"3.3 Guardian gate was not locked before defeat");
  // Fight the full Normal HP bar with real jump inputs. Test-only invulnerability
  // and a stationary boss isolate rooftop stomp behavior from body-contact noise.
  const bossStart=await evaluate("(()=>({hp:cityBoss.hp,maxHp:cityBoss.maxHp}))()");
  await evaluate("(()=>{lynx.x=17410;lynx.y=161;lynx.dy=0;lynx.grounded=true;lynx.isHit=true;lynx.hitTimer=10000;cityBoss.active=true;cityBoss.defeated=false;cityBoss.x=17400;cityBoss.y=100;cityBoss.dir=1;cityBoss.speed=0;cityBoss.patrolMin=17300;cityBoss.patrolMax=18100;cityBoss.isHit=false;cityBoss.hitTimer=0;return true})()");
  const bossHits=[];
  for(let i=0;i<bossStart.maxHp;i++){
    await evaluate("(()=>{lynx.x=17410;lynx.y=161;lynx.dy=0;lynx.grounded=true;return true})()");
    await key("keyDown"," ","Space",32);await step(1);await key("keyUp"," ","Space",32);
    const hit=await game(`(()=>{const before=cityBoss.hp;let ticks=0;while(ticks<60&&cityBoss.hp===before&&gameState==='playing'){__HSL__.stepTicks(1);ticks++}return {before,hp:cityBoss.hp,ticks,defeated:cityBoss.defeated}})()`);
    assert(hit.hp<hit.before,`3.3 Normal Guardian did not take stomp ${i+1}`);
    bossHits.push(hit);
    if(hit.defeated)break;
    const recovery=await game("(()=>{let ticks=0;while(ticks<90&&(!lynx.grounded||cityBoss.hitTimer>0)&&gameState==='playing'){__HSL__.stepTicks(1);ticks++}return {ticks,grounded:lynx.grounded,cooldown:cityBoss.hitTimer,hp:cityBoss.hp}})()");
    bossHits.at(-1).afterRecoveryHp=recovery.hp;
  }
  const defeated=await game("__HSL__.getState()");
  assert(defeated.cityBoss.defeated,`3.3 full Normal Guardian HP bar did not reach defeat logic: ${JSON.stringify({bossStart,hits:bossHits,final:defeated.cityBoss})}`);
  await evaluate(`(()=>{__HSL__.setLynxPos(${tower.stage.len-80},161,0,true);return true})()`);await step(2);
  const towerExit=await game("__HSL__.getState()");
  assert.equal(towerExit.gameState,"levelclear","3.3 rooftop exit did not open after Guardian defeat");
  report.tower={floors,climbedTo:{x:towerState.lynx.x,y:towerState.lynx.y},checkpoint:{active:towerCheckpoint.checkpoint.active,x:towerCheckpoint.checkpoint.x},respawnY:roofRespawn.lynx.y,gateLockedBeforeDefeat:true,guardianFight:{start:bossStart,hits:bossHits,assistedInvulnerability:true,stationaryTestBoss:true,defeated:defeated.cityBoss.defeated},exit:towerExit.gameState};

   const isolation=await evaluate(`(()=>({save:localStorage.getItem('hsl_savegame'),scores:localStorage.getItem('hsl_scores'),blockedWrites:window.__blockedGameWrites||[]}))()`);
  assert.equal(isolation.save,null);assert.equal(isolation.scores,null);assert.deepEqual(scorePosts,[]);
  assert(!browserErrors.length,`Browser exceptions: ${browserErrors.join("; ")}`);
  report.isolation={...isolation,scorePosts,browserErrors};
  report.screenshots.directory=screenshots;
  console.log(JSON.stringify(report,null,2));
}finally{
  socket?.close();
  if(chrome.exitCode===null&&!chrome.killed)await new Promise(resolve=>{
    const timer=setTimeout(resolve,1500);chrome.once("exit",()=>{clearTimeout(timer);resolve()});chrome.kill("SIGTERM");
  });
  await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
