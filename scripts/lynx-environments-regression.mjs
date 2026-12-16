// Isolated Chromium smoke/regression checks for the four rebuilt World 1/2 acts.
// All campaign storage reads/writes and score endpoints are blocked in a disposable profile.
// Usage: node scripts/lynx-environments-regression.mjs [Preview origin]
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const origin = (process.argv[2] || `https://${process.env.REPLIT_DEV_DOMAIN}`).replace(/\/$/, "");
const profile = await mkdtemp(join(tmpdir(), "lynx-environments-"));
const screenshots = await mkdtemp(join(tmpdir(), "lynx-environments-shots-"));
const chrome = spawn(process.env.CHROME_BIN || "/repl/tools/bin/chromium", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--window-size=1360,900", "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });

let socket;
try {
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Chromium startup timed out")), 15000);
    chrome.stderr.on("data", data => {
      const match = String(data).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
    chrome.on("error", reject);
  });
  const target = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" }).then(r => r.json());
  socket = new WebSocket(target.webSocketDebuggerUrl);
  let nextId = 0;
  const pending = new Map();
  const browserErrors = [];
  const blockedScoreRequests = [];
  socket.addEventListener("message", event => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Runtime.exceptionThrown") browserErrors.push(msg.params.exceptionDetails.text);
    if (msg.method === "Network.requestWillBeSent" &&
        msg.params.request.url.includes("/api/scores") &&
        msg.params.request.method !== "GET") blockedScoreRequests.push(msg.params.request.url);
    if (pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? p.reject(Error(msg.error.message)) : p.resolve(msg.result);
    }
  });
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const evaluate = async expression => {
    const result = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  const waitFor = async (expression, label, timeout = 15000) => {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      try { const value = await evaluate(expression); if (value) return value; } catch {}
      await wait(100);
    }
    throw Error(`Timed out waiting for ${label}`);
  };
  const game = expression => evaluate(`(()=>{const h=window.__HSL__;return h?(${expression}):null})()`);
  const key = (type, keyName, code, virtualKey) =>
    call("Input.dispatchKeyEvent", { type, key: keyName, code, windowsVirtualKeyCode: virtualKey });
  const clickCanvas = async () => {
    const rect = await evaluate(`(()=>{const r=document.querySelector('#gameCanvas').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    await call("Input.dispatchMouseEvent", { type: "mouseMoved", x: rect.x, y: rect.y });
    await call("Input.dispatchMouseEvent", { type: "mousePressed", x: rect.x, y: rect.y, button: "left", clickCount: 1 });
    await call("Input.dispatchMouseEvent", { type: "mouseReleased", x: rect.x, y: rect.y, button: "left", clickCount: 1 });
  };
  const tick = n => game(`(()=>{__HSL__.stepTicks(${n});return __HSL__.getState()})()`);
  const snapshot = async name => {
    await evaluate("(()=>{const cb=window.__heldRaf?.shift();window.requestAnimationFrame=window.__nativeRaf;if(cb)window.__nativeRaf(cb);return true})()");
    await wait(180);
    await evaluate("(()=>{window.requestAnimationFrame=cb=>{window.__heldRaf.push(cb);return 0};return true})()");
    await game("(()=>{const w=getStage(currentLevel).world;if(w===1)updateDrawDesert();else if(w===2)updateDrawMountain();return true})()");
    const image = await call("Page.captureScreenshot", { format: "jpeg", quality: 82, captureBeyondViewport: false });
    const path = join(screenshots, `${name}.jpg`);
    await writeFile(path, Buffer.from(image.data, "base64"));
    return path;
  };

  await call("Page.enable");
  await call("Runtime.enable");
  await call("Network.enable");
  await call("Network.setBlockedURLs", { urls: ["*api/scores*"] });
  await call("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  await call("Page.addScriptToEvaluateOnNewDocument", {
    source: `(()=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem;const blocked=new Set(['hsl_savegame','hsl_scores']);Storage.prototype.getItem=function(k){if(blocked.has(String(k)))return null;return get.call(this,k)};Storage.prototype.setItem=function(k,v){if(blocked.has(String(k))){window.__blockedGameWrites=(window.__blockedGameWrites||[]).concat(String(k));throw new DOMException('Blocked disposable environment test storage','QuotaExceededError')}return set.call(this,k,v)}})()`,
  });
  await call("Page.navigate", { url: `${origin}/game.html?embed=1&player=DISPOSABLE_ENV_QA` });
  await waitFor("Boolean(window.__HSL__)", "game engine");
  await call("Runtime.evaluate", { expression: `(()=>{window.__heldRaf=[];window.__nativeRaf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{window.__heldRaf.push(cb);return 0};return true})()` });
  await wait(120);
  await clickCanvas();

  const report = { preview: `${origin}/game.html?embed=1`, isolation: {}, acts: {}, bossChecks: {}, screenshots: {} };
  const stage = async id => {
    await game(`(()=>{__HSL__.loadStage(${id});__HSL__.setHealth(999);__HSL__.setKeys({ArrowLeft:false,ArrowRight:false,ArrowUp:false,ArrowDown:false,KeyZ:false,KeyX:false,KeyC:false});return true})()`);
    await tick(2);
    return game("__HSL__.getState()");
  };
  const exitByRight = async (x, y = 0, stageId) => {
    await game(`(()=>{const s=__HSL__.getState().stage;__HSL__.setLynxPos(${x},${y || "groundAt(0)-lynx.height"},0,true);__HSL__.setKeys({ArrowRight:true});return true})()`);
    await tick(24);
    await game("(()=>{__HSL__.setKeys({ArrowRight:false});return true})()");
    return game("__HSL__.getState()");
  };

  // 1.2: the first oasis gap has real water and physical stepping stones.
  let s = await stage(2);
  assert.equal(s.stage.code, "1.2");
  assert(s.oasis.pools.length >= 5, "Oasis pools were not built");
  assert(s.oasis.stones.length >= 25, "Oasis stone crossings are missing");
  report.acts["1.2"] = { entry: s.stage.code, pools: s.oasis.pools.length, stones: s.oasis.stones.length };
  const pool = s.oasis.pools[0], firstStone = s.oasis.stones.find(p => p.x >= pool.x);
  await game(`(()=>{__HSL__.setLynxPos(${firstStone.x+10},${firstStone.y-s.lynx.height},0,true);__HSL__.setKeys({});cameraX=${pool.x-200};__HSL__.resetClock();return true})()`);
  await tick(2);
  report.screenshots.oasis = await snapshot("act-1-2-oasis-crossing");
  await game(`(()=>{__HSL__.setLynxPos(${pool.x - 52},350,0,true);__HSL__.resetClock();return true})()`);
  await tick(2);
  await key("keyDown", " ", "Space", 32);
  await key("keyDown", "ArrowRight", "ArrowRight", 39);
  await tick(34);
  await key("keyUp", " ", "Space", 32);
  await tick(18);
  await key("keyUp", "ArrowRight", "ArrowRight", 39);
  const oasisCross = await game(`(()=>{const s=__HSL__.getState(),p=s.oasis.stones;const foot=s.lynx.y+s.lynx.height;return{x:s.lynx.x,y:s.lynx.y,gameState:s.gameState,grounded:s.lynx.grounded,onStone:p.some(q=>s.lynx.x+s.lynx.width>q.x&&s.lynx.x<q.x+q.w&&Math.abs(foot-q.y)<3),firstStone:${JSON.stringify(firstStone)}}})()`);
  report.acts["1.2"].crossing = oasisCross;
  assert.equal(oasisCross.gameState, "playing", "Oasis jump should not kill the player");
  assert(oasisCross.onStone || oasisCross.x > pool.x + pool.w, "Player did not land on a stone or clear the first pool");
  s = await stage(2);
  await game(`(()=>{__HSL__.setLynxPos(${s.stage.checkpointX-20},350,0,true);return true})()`);
  await tick(1);
  const oasisCheckpoint = await game("__HSL__.getState().checkpoint");
  assert(oasisCheckpoint.active, "1.2 checkpoint did not activate");
  const oasisExit = await exitByRight(s.stage.len-130, 350, 2);
  assert.equal(oasisExit.gameState, "levelclear", "1.2 exit did not clear the stage");
  report.acts["1.2"].checkpoint = { active: oasisCheckpoint.active, x: oasisCheckpoint.x };
  report.acts["1.2"].exit = oasisExit.gameState;

  // 1.3: cave mouth and cavern art retain the original Scorpion arena/gate.
  s = await stage(3);
  report.acts["1.3"] = { entry: s.stage.code, bossX: s.stage.bossX, lockX: s.stage.lockX };
  report.screenshots.cave = await snapshot("act-1-3-cave-mouth");
  const scorpionGate = await game(`(()=>{__HSL__.setLynxPos(${s.stage.lockX+60},350,0,true);__HSL__.stepTicks(1);const q=__HSL__.getState();return{x:q.lynx.x,limit:q.stage.lockX-q.lynx.width,bossDefeated:q.scorpionBoss.defeated}})()`);
  assert(scorpionGate.x <= scorpionGate.limit && !scorpionGate.bossDefeated, "1.3 gate was not locked before the boss win");
  await game(`(()=>{__HSL__.setLynxPos(${s.stage.checkpointX-20},350,0,true);return true})()`);
  await tick(1);
  const caveCheckpoint = await game("__HSL__.getState().checkpoint");
  assert(caveCheckpoint.active, "1.3 checkpoint did not activate");
  const scorpionBaseX = s.stage.bossX + 580;
  await game(`(()=>{scorpionBoss.active=true;scorpionBoss.x=${scorpionBaseX};scorpionBoss.y=380-scorpionBoss.h;scorpionBoss.state='telegraph';scorpionBoss.stateTimer=40;scorpionBoss.slamX=${scorpionBaseX-72};scorpionBoss.slamW=72;lynx.x=${scorpionBaseX-260};lynx.y=350;lynx.dy=0;lynx.grounded=true;cameraX=${scorpionBaseX-400};__HSL__.resetClock();return true})()`);
  await tick(2);
  report.screenshots.caveTell=await snapshot("act-1-3-cavern-tell");
  const scorpionHits = [];
  for (let i=0;i<3;i++) {
    await game(`(()=>{scorpionBoss.active=true;scorpionBoss.defeated=false;scorpionBoss.x=${scorpionBaseX};scorpionBoss.y=380-scorpionBoss.h;scorpionBoss.state='recover';scorpionBoss.stateTimer=100;scorpionBoss.hitInvulnTimer=0;lynx.isHit=false;lynx.hitTimer=0;lynx.dashActive=false;lynx.x=scorpionBoss.x+20;lynx.y=scorpionBoss.y-lynx.height-2;lynx.dy=2;lynx.grounded=false;keys.KeyZ=false;keys.ArrowLeft=false;keys.ArrowRight=false;return true})()`);
    await tick(1);
    scorpionHits.push(await game("({hp:scorpionBoss.hp,state:scorpionBoss.state,defeated:scorpionBoss.defeated})"));
    if(i===0)report.screenshots.caveArena=await snapshot("act-1-3-cavern-arena");
  }
  assert.equal(scorpionHits.at(-1).defeated, true, "Scorpion did not reach normal defeat logic");
  const caveExit = await exitByRight(s.stage.len-130, 350, 3);
  assert.equal(caveExit.gameState, "levelclear", "1.3 exit did not open after Scorpion defeat");
  report.acts["1.3"].checkpoint = { active: caveCheckpoint.active, x: caveCheckpoint.x };
  report.acts["1.3"].gateBeforeBoss = scorpionGate;
  report.acts["1.3"].stompHits = scorpionHits;
  report.acts["1.3"].exit = caveExit.gameState;

  // 2.2: high snowy terrain, existing checkpoint, avalanche logic, and exit.
  s = await stage(5);
  assert(s.mountain.terrain.some(t => t.y < 240), "2.2 lacks elevated route segments");
  report.acts["2.2"] = { entry: s.stage.code, minTerrainY: Math.min(...s.mountain.terrain.map(t=>t.y)), terrainSegments: s.mountain.terrain.length };
  report.screenshots.snow = await snapshot("act-2-2-snowline");
  await game(`(()=>{__HSL__.setLynxPos(${s.stage.checkpointX-20},groundAt(${s.stage.checkpointX-20})-lynx.height,0,true);return true})()`);
  await tick(1);
  const snowCheckpoint = await game("__HSL__.getState().checkpoint");
  assert(snowCheckpoint.active, "2.2 checkpoint did not activate");
  const snowExit = await exitByRight(s.stage.len-250, 0, 5);
  assert.equal(snowExit.gameState, "levelclear", "2.2 exit did not clear the stage");
  report.acts["2.2"].checkpoint = { active: snowCheckpoint.active, x: snowCheckpoint.x };
  report.acts["2.2"].exit = snowExit.gameState;

  // 2.3: approach and tree ascent use touch controls and no late-game ability unlocks.
  s = await stage(6);
  const giant = s.mountain.climbables.find(o=>o.type==="giantTree");
  assert(giant, "Giant climbable tree is missing");
  assert(s.mountain.platforms.length >= 10, "Branch climb route is incomplete");
  assert.equal(s.abilities.airDash, false, "Fresh 2.3 test unexpectedly has Air Dash");
  assert.equal(s.abilities.groundSlam, false, "Fresh 2.3 test unexpectedly has Ground Slam");
  report.acts["2.3"] = { entry: s.stage.code, giantTree: giant, branchPlatforms: s.mountain.platforms.length, earnedAbilities: s.abilities };
  await game(`(()=>{__HSL__.setLynxPos(${giant.x-200},260,0,true);__HSL__.setHealth(999);cameraX=${giant.x-300};__HSL__.resetClock();return true})()`);
  await tick(2);
  report.screenshots.forest = await snapshot("act-2-3-giant-tree");
  await game(`(()=>{__HSL__.setLynxPos(${giant.x+giant.w/2-15},260,0,true);cameraX=${giant.x-300};__HSL__.resetClock();return true})()`);
  const touchStart = async id => evaluate(`(()=>{const el=document.getElementById(${JSON.stringify(id)});el.dispatchEvent(new Event('touchstart',{bubbles:true,cancelable:true}));return true})()`);
  const touchEnd = async id => evaluate(`(()=>{const el=document.getElementById(${JSON.stringify(id)});el.dispatchEvent(new Event('touchend',{bubbles:true,cancelable:true}));return true})()`);
  await touchStart("tc-up");
  await tick(82);
  await touchEnd("tc-up");
  let climb = await game("__HSL__.getState().lynx");
  assert(climb.isClimbing, "Touch Up did not engage the giant-tree climb");
  assert(climb.y <= giant.climbTopY + 1, "Touch climb did not reach the crown");
  report.acts["2.3"].touchClimb = { started: true, reachedCrown: climb.y <= giant.climbTopY+1, y: climb.y, abilityGates: { airDash:s.abilities.airDash, groundSlam:s.abilities.groundSlam } };
  await touchStart("tc-jump");
  await touchEnd("tc-jump");
  await touchStart("tc-right");
  const ascent = await game(`(()=>{let ticks=0;while(ticks<1100&&lynx.x<15440&&gameState==="playing"){__HSL__.stepTicks(1);ticks++}return {ticks,x:lynx.x,y:lynx.y,state:gameState,grounded:lynx.grounded,abilities:{dash:lynx.dashUnlocked,airDash:lynx.airDashUnlocked,groundSlam:lynx.groundSlamUnlocked}}})()`);
  await touchEnd("tc-right");
  assert(ascent.x >= 15400 && ascent.state === "playing", "Tree-and-branch route did not reach the nest floor");
  report.acts["2.3"].nestArrival = ascent;
  report.screenshots.nest = await snapshot("act-2-3-nest");
  s = await game("__HSL__.getState()");
  await game(`(()=>{__HSL__.setLynxPos(${s.stage.checkpointX-20},180,0,true);return true})()`);
  await tick(1);
  const nestCheckpoint = await game("__HSL__.getState().checkpoint");
  assert(nestCheckpoint.active && nestCheckpoint.x === s.stage.checkpointX, "2.3 main checkpoint did not activate in the nest");
  const eagleGate = await game(`(()=>{__HSL__.setLynxPos(${s.stage.len-100},180,0,true);__HSL__.stepTicks(1);const q=__HSL__.getState();return{x:q.lynx.x,limit:q.stage.lockX-q.lynx.width,bossDefeated:q.eagleBoss.defeated}})()`);
  assert(eagleGate.x <= eagleGate.limit && !eagleGate.bossDefeated, "2.3 nest gate was not locked before the Eagle win");
  await game(`(()=>{eagleBoss.active=true;eagleBoss.defeated=false;eagleBoss.hp=eagleBoss.maxHp;eagleBoss.x=${s.stage.bossX+520};eagleBoss.y=groundAt(eagleBoss.x+eagleBoss.w/2)-eagleBoss.h;eagleBoss.state='recover';eagleBoss.stateTimer=95;eagleBoss.hitInvulnTimer=0;return true})()`);
  const eagleHits = [];
  for(let i=0;i<3;i++){
    await game(`(()=>{eagleBoss.state='recover';eagleBoss.stateTimer=95;eagleBoss.hitInvulnTimer=0;lynx.isHit=false;lynx.hitTimer=0;lynx.dashActive=false;lynx.x=eagleBoss.x+(eagleBoss.w-lynx.width)/2;lynx.y=eagleBoss.y-lynx.height-2;lynx.dy=2;lynx.grounded=false;keys.KeyZ=false;keys.ArrowLeft=false;keys.ArrowRight=false;return true})()`);
    await tick(1);
    eagleHits.push(await game("({hp:eagleBoss.hp,state:eagleBoss.state,defeated:eagleBoss.defeated})"));
  }
  assert.equal(eagleHits.at(-1).defeated, true, "Eagle did not reach normal defeat logic");
  const eagleExit = await exitByRight(s.stage.len-220, 180, 6);
  assert.equal(eagleExit.gameState, "levelclear", "2.3 nest exit did not open after Eagle defeat");
  report.acts["2.3"].checkpoint = { active:nestCheckpoint.active, x:nestCheckpoint.x, y:nestCheckpoint.y };
  report.acts["2.3"].gateBeforeBoss=eagleGate;
  report.acts["2.3"].stompHits = eagleHits;
  report.acts["2.3"].exit = eagleExit.gameState;

  const isolation = await evaluate(`(()=>({save:localStorage.getItem('hsl_savegame'),scores:localStorage.getItem('hsl_scores'),blockedWrites:window.__blockedGameWrites||[],touchControls:getComputedStyle(document.getElementById('touchControls')).display}))()`);
  assert.equal(isolation.save, null);
  assert.equal(isolation.scores, null);
  assert.deepEqual(blockedScoreRequests, []);
  report.isolation = { ...isolation, blockedScoreRequests, browserErrors };
  assert(!browserErrors.length, `Browser errors: ${browserErrors.join("; ")}`);
  console.log(JSON.stringify({ ...report, screenshotDirectory:screenshots }, null, 2));
} finally {
  socket?.close();
  if (chrome.exitCode === null && !chrome.killed) {
    await new Promise(resolve => {
      const timeout=setTimeout(resolve,1500);
      chrome.once("exit",()=>{clearTimeout(timeout);resolve()});
      chrome.kill("SIGTERM");
    });
  }
  await rm(profile, { recursive:true, force:true }).catch(()=>{});
}
