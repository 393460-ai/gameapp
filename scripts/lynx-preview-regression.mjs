// Disposable Chromium checks of the actual Preview engine. No packages or score writes.
// Usage: node scripts/lynx-preview-regression.mjs [http://127.0.0.1:80]
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const base = process.argv[2] || "http://127.0.0.1:80";
const profile = await mkdtemp(join(tmpdir(), "lynx-regression-"));
const chrome = spawn(process.env.CHROME_BIN || "/repl/tools/bin/chromium", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });
let socket;
try {
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Chromium startup timeout")), 15000);
    chrome.stderr.on("data", data => {
      const match = String(data).match(/DevTools listening on ws:\/\/127.0.0.1:(\d+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
    chrome.on("error", reject);
  });
  const target = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method:"PUT" }).then(r=>r.json());
  socket = new WebSocket(target.webSocketDebuggerUrl);
  let nextId = 0, blockedScoreWrites = 0;
  const pending = new Map(), errors = [];
  const call = (method, params={}) => new Promise((resolve,reject)=>{
    const id=++nextId; pending.set(id,{resolve,reject});
    socket.send(JSON.stringify({id,method,params}));
  });
  socket.addEventListener("message", event=>{
    const m=JSON.parse(event.data);
    if(m.method==="Runtime.exceptionThrown") errors.push(m.params.exceptionDetails);
    if(m.method==="Fetch.requestPaused"){
      const p=m.params;
      if(!["GET","HEAD","OPTIONS"].includes(p.request.method)){
        blockedScoreWrites++;
        call("Fetch.failRequest",{requestId:p.requestId,errorReason:"Aborted"}).catch(()=>{});
      } else call("Fetch.continueRequest",{requestId:p.requestId}).catch(()=>{});
    }
    if(pending.has(m.id)){
      const p=pending.get(m.id);pending.delete(m.id);
      m.error?p.reject(Error(m.error.message)):p.resolve(m.result);
    }
  });
  await new Promise((resolve,reject)=>{
    socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true});
  });
  const evaluate = async expression=>{
    const r=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Fetch.enable",{patterns:[{urlPattern:"*://*/api/scores*",requestStage:"Request"}]});
  await call("Page.navigate",{url:`${base}/game.html?embed=1&player=DISPOSABLE_QA`});
  let ready=false;
  for(let i=0;i<100;i++){
    try { ready=await evaluate("Boolean(window.__HSL__)"); } catch {}
    if(ready)break;
    await new Promise(r=>setTimeout(r,100));
  }
  assert(ready,"Game did not initialize");
  const result = await evaluate(`(()=>{
     const h=window.__HSL__, report={};
     report.campaign=STAGES.map(s=>({code:s.code,world:s.world}));
    report.desert=[1,2,3].map(id=>{
      h.loadStage(id);h.setHealth(9999);h.stepTicks(180);
      const objs=h.getDesertObjs();
      return {act:h.getState().stage.code,count:objs.length,
        floating:objs.filter(o=>o.bottom!==380).length,
        types:[...new Set(objs.map(o=>o.type))]};
    });
    report.gates=[3,6,9,12,15].map(id=>{
      h.loadStage(id);h.setHealth(9999);
      const st=h.getState().stage;
      h.setLynxPos(st.len-110,id===3?350:320,0,true);
      h.setKeys({ArrowRight:true});h.stepTicks(2);h.setKeys({ArrowRight:false});
      const s=h.getState();
      return {act:st.code,x:s.lynx.x,limit:st.lockX-30,state:s.gameState};
    });
    report.transitions=[3,6,9,12].map(id=>{
      seenCutscenes=[];h.loadStage(id);h.setHealth(3);h.setGameState("levelclear");
      h.triggerJump();
      const started=h.getState();
      h.stepTicks(100);h.saveGame();
      h.continueFromSave();
      const resumed=h.getState();
      const scoreBefore=h.getState().lynx.score;
      document.dispatchEvent(new KeyboardEvent("keydown",{code:"Space",bubbles:true}));
      const after=h.getState();
      h.setGameState("gameover");h.respawnAtCheckpoint();
      return {id:started.cutscene.id,started:started.gameState,resumed:resumed.gameState,
        target:after.currentLevel,skipState:after.gameState,
        scorePreserved:after.lynx.score===scoreBefore,noReplayOnRetry:h.getState().gameState==="playing"};
    });
    seenCutscenes=[];h.loadStage(3);h.setGameState("levelclear");h.triggerJump();
    h.stepTicks(330);report.auto={act:h.getState().currentLevel,state:h.getState().gameState};
    h.loadStage(3);h.setGameState("levelclear");h.triggerJump();
    report.noReplay={act:h.getState().currentLevel,state:h.getState().gameState};
    h.loadStage(6);h.setGameState("levelclear");h.triggerJump();
    document.getElementById("gameCanvas").dispatchEvent(new Event("touchstart",{bubbles:true,cancelable:true}));
    report.touchSkip={act:h.getState().currentLevel,state:h.getState().gameState};
    localStorage.setItem("hsl_savegame",JSON.stringify({currentLevel:10,nextLevel:11,score:4200,hp:3,
      coins:45,dashUnlocked:true,airDashUnlocked:true,groundSlamUnlocked:false,difficulty:"normal"}));
     h.continueFromSave();report.oldSave={act:h.getState().currentLevel,code:h.getState().stage.code,
       world:h.getState().stage.world,score:h.getState().lynx.score,abilities:h.getState().abilities};
    report.checkpoints=[1,4,7,11,16].map(id=>{
      h.loadStage(id);h.setHealth(3);h.setLynxPos(2800,120,0,false);h.stepTicks(1);
      const activated=h.getState().checkpoint;
      h.setGameState("gameover");h.respawnAtCheckpoint();
      return {act:id,active:activated.active,x:activated.x,retryX:h.getState().lynx.x,
        state:h.getState().gameState};
    });
    report.pacing=[1,2,4,7,10,13,16].map(id=>{
      h.loadStage(id);h.setHealth(9999);h.setKeys({ArrowRight:true});
      let ticks=0;const stop=h.getState().stage.len-115;
      const oasisJumpPoints=id===2?oasisPools.map(pool=>pool.x-40):[];
      let oasisJumpIndex=0;
      let oasisJumpCount=0;
      while(ticks<7200&&h.getState().lynx.x<stop&&h.getState().gameState==="playing"){
        if(id===2){
          // Isolate the stepping-stone route from defender knockback; enemy attacks are tested separately.
          desertObjs.length=0;
          if(oasisJumpIndex<oasisJumpPoints.length&&lynx.x>=oasisJumpPoints[oasisJumpIndex]){
            h.triggerJump();oasisJumpIndex++;oasisJumpCount++;
          }else if(oasisPoolAt(lynx.x+lynx.width/2)&&lynx.grounded){
            h.triggerJump();oasisJumpCount++;
          }
        }else if(ticks%40===0)h.triggerJump();
        h.stepTicks(1);ticks++;
        if(id===2)desertObjs.length=0;
      }
      const s=h.getState();h.setKeys({ArrowRight:false});
      return {act:s.stage.code,seconds:+(ticks/60).toFixed(3),x:s.lynx.x,
        reached:s.lynx.x>=stop||s.gameState==="levelclear"||s.gameState==="win",
        oasisJumps:id===2?oasisJumpIndex:undefined,
        oasisJumpCount:id===2?oasisJumpCount:undefined,
        endState:s.gameState,healthAssisted:true,damageTaken:9999-s.lynx.hp};
    });
    report.rates=[60,144].map(rate=>{
      h.loadStage(1);h.setHealth(3);h.setLynxPos(80,350,0,true);
      h.setKeys({ArrowRight:true});h.resetClock();
      let start=null,end=null,peak=0;
      h.observeFixedTicks(s=>{
        if(start===null&&s.dy<0)start=s.tick;
        if(start!==null&&end===null){peak=Math.max(peak,350-s.y);if(s.dy===0&&s.y===350)end=s.tick;}
      });
      for(let i=0;i<=rate*2;i++){if(i===rate/2)h.triggerJump();h.advanceFrame(i*1000/rate);}
      h.observeFixedTicks(null);const s=h.getState();h.setKeys({ArrowRight:false});
      h.startCutscene(1,2,4);h.resetClock();
      for(let i=0;i<=rate*2;i++)h.advanceFrame(i*1000/rate);
      const sceneFrame=h.getState().cutscene.frame;
      h.loadStage(10);h.setHealth(3);h.resetClock();
      for(let i=0;i<=rate*3;i++)h.advanceFrame(i*1000/rate);
      const e=h.getState().egypt.defenders[0];
      return {rate,distance:s.lynx.x-80,peak:+peak.toFixed(3),jumpTicks:end-start,sceneFrame,
        egyptEnemy:{kind:e.kind,state:e.state,timer:e.timer}};
    });
    localStorage.removeItem("hsl_savegame");h.setGameState("start");h.resetClock();
    return report;
  })()`);
  for(const row of result.desert)assert.equal(row.floating,0,`Floating enemy in ${row.act}`);
  assert.equal(result.campaign.length,16);
  assert.deepEqual(result.campaign.slice(9).map(s=>s.code),["5.1","5.2","5.3","6.1","6.2","6.3","6.4"]);
  assert(!result.campaign.some(s=>s.code.startsWith("4.")),"Volcano acts must not remain in the campaign");
  for(const row of result.gates){assert(row.x<=row.limit,JSON.stringify(row));assert.equal(row.state,"playing");}
  for(const row of result.transitions){
    assert.equal(row.started,"cutscene");assert.equal(row.resumed,"cutscene");
    assert(row.scorePreserved);assert(row.noReplayOnRetry);assert.equal(row.skipState,"intro");
  }
  for(const row of result.checkpoints){assert(row.active,JSON.stringify(row));assert.equal(row.retryX,2800);}
  for(const row of result.pacing)assert(row.reached,`Route not reached: ${JSON.stringify(row)}`);
  assert.equal(result.oldSave.code,"5.2","A legacy act-4 save at the slot boundary should continue into Egypt 5.2");
  assert.equal(result.oldSave.world,5);
  assert.deepEqual({...result.rates[0],rate:0},{...result.rates[1],rate:0});
  assert.equal(errors.length,0,JSON.stringify(errors));
  console.log(JSON.stringify({result,uncaughtErrors:errors.length,blockedScoreWrites},null,2));
} finally {
  socket?.close();chrome.kill("SIGTERM");
  await new Promise(r=>setTimeout(r,300));
  await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
