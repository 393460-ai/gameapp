// Disposable Chromium regression for Egypt's campaign route and phoenix encounter.
// Practice-only; score requests and campaign/score storage writes fail closed.
// Usage: node scripts/lynx-egypt-regression.mjs [Preview origin/path]
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = (process.argv[2] || `https://${process.env.REPLIT_DEV_DOMAIN}`).replace(/\/$/, "");
const url = `${base}/game.html?embed=1&playtest=1`;
const profile = await mkdtemp(join(tmpdir(), "lynx-egypt-"));
const chrome = spawn(process.env.CHROME_BIN || "/repl/tools/bin/chromium", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`,
  "--window-size=1360,1000", "about:blank",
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
  let requestId = 0;
  const pending = new Map();
  const browserErrors = [];
  const blockedScoreRequests = [];
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown") browserErrors.push(message.params.exceptionDetails.text);
    if (message.method === "Fetch.requestPaused") {
      blockedScoreRequests.push({ method: message.params.request.method, url: message.params.request.url });
      socket.send(JSON.stringify({
        id: ++requestId,
        method: "Fetch.failRequest",
        params: { requestId: message.params.requestId, errorReason: "BlockedByClient" },
      }));
    }
    if (pending.has(message.id)) {
      const result = pending.get(message.id);
      pending.delete(message.id);
      message.error ? result.reject(Error(message.error.message)) : result.resolve(message.result);
    }
  });
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++requestId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const evaluate = async expression => {
    const result = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  const waitFor = async (expression, label, timeoutMs = 15000) => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try { const value = await evaluate(expression); if (value) return value; } catch {}
      await wait(100);
    }
    throw Error(`Timed out waiting for ${label}`);
  };

  await call("Page.enable");
  await call("Runtime.enable");
  await call("Network.enable");
  await call("Fetch.enable", { patterns: [{ urlPattern: "*://*/api/scores*", requestStage: "Request" }] });
  await call("Page.addScriptToEvaluateOnNewDocument", {
    source: `(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='hsl_savegame'||key==='hsl_scores'){window.__blockedCampaignWrites=(window.__blockedCampaignWrites||[]).concat(String(key));throw new DOMException('Blocked by disposable Egypt regression','QuotaExceededError')}return original.call(this,key,value)}})()`,
  });
  await call("Page.navigate", { url });
  await waitFor("Boolean(window.__HSL__)", "game engine");
  const game = expression => evaluate(expression);
  const click = async selector => {
    const rect = await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    assert(rect, `Missing game control ${selector}`);
    await call("Input.dispatchMouseEvent", { type: "mouseMoved", x: rect.x, y: rect.y });
    await call("Input.dispatchMouseEvent", { type: "mousePressed", x: rect.x, y: rect.y, button: "left", clickCount: 1 });
    await call("Input.dispatchMouseEvent", { type: "mouseReleased", x: rect.x, y: rect.y, button: "left", clickCount: 1 });
    await wait(150);
  };
  const key = (type, keyName, code, vk) =>
    call("Input.dispatchKeyEvent", { type, key: keyName, code, windowsVirtualKeyCode: vk });

  assert.equal(await evaluate("window.__HSL__.getPracticeState().enabled"), true, "Playtest did not enable in Preview");
  await waitFor("Boolean(document.querySelector('#playtestMenuButton'))", "Playtest menu button");
  await click("#playtestMenuButton");
  assert.match(await evaluate("document.querySelector('#playtestPanel').innerText"), /Egypt/i);
  assert.doesNotMatch(await evaluate("document.querySelector('#playtestPanel').innerText"), /Volcano|Lava/i);
  await click('button[data-practice-start="12"][data-practice-end="12"]');
  await waitFor("window.__HSL__.getPracticeState().active", "Normal Egypt 5.3 practice shortcut");
  await game("(()=>{window.__heldRaf=[];window.__nativeRaf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>(window.__heldRaf.push(cb),window.__heldRaf.length);__HSL__.setGameState('playing');__HSL__.stepTicks(3);return true})()");

  const roster = await evaluate("STAGES.map(s=>({code:s.code,world:s.world}))");
  assert.equal(roster.length, 16, "Campaign should keep all 16 act slots");
  assert.deepEqual(roster.slice(9).map(s => s.code), ["5.1", "5.2", "5.3", "6.1", "6.2", "6.3", "6.4"]);
  const initial = await game("(()=>{const s=__HSL__.getState();return {...s,practice:__HSL__.getPracticeState()}})()");
  assert.equal(initial.currentLevel, 12);
  assert.equal(initial.stage.code, "5.3");
  assert.equal(initial.practice.active, true);
  assert.equal(initial.difficulty, "normal");
  assert.equal(initial.abilities.dash, true);
  assert.equal(initial.abilities.airDash, true);
  assert.equal(initial.abilities.groundSlam, false, "Ground Slam must remain locked before phase two");

  const dashThroughBoss = async startingHp => {
    await game(`(()=>{const b=egyptPhoenix;b.active=true;b.phase=1;b.firstPhaseDown=false;b.secondPhaseDown=false;b.escapeActive=false;b.state='recover';b.timer=110;b.hp=${startingHp};b.hitCooldown=0;b.hitByDash=false;lynx.x=b.x-160;lynx.y=b.y+24;lynx.dy=0;lynx.grounded=false;lynx.facing=1;lynx.dashCooldown=0;lynx.dashActive=false;lynx.isHit=false;lynx.hitTimer=0;lynx.starTimer=0;keys.ArrowLeft=false;keys.ArrowRight=false;keys.KeyZ=false;window.__dashTrace=[];window.__recordDash=true;__HSL__.observeFixedTicks(()=>{if(window.__recordDash)window.__dashTrace.push({bossHp:egyptPhoenix.hp,state:egyptPhoenix.state,dash:lynx.dashActive,overlap:lynx.x<egyptPhoenix.x+egyptPhoenix.w&&lynx.x+lynx.width>egyptPhoenix.x})});return true})()`);
    const canvas = await evaluate("(()=>{const r=document.querySelector('#gameCanvas').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()");
    await call("Input.dispatchMouseEvent", { type: "mousePressed", x: canvas.x, y: canvas.y, button: "left", clickCount: 1 });
    await key("keyDown", "ArrowRight", "ArrowRight", 39);
    await key("keyDown", "z", "KeyZ", 90);
    await game("__HSL__.stepTicks(1)");
    await key("keyUp", "z", "KeyZ", 90);
    await game("__HSL__.stepTicks(12)");
    await key("keyUp", "ArrowRight", "ArrowRight", 39);
    await call("Input.dispatchMouseEvent", { type: "mouseReleased", x: canvas.x, y: canvas.y, button: "left", clickCount: 1 });
    await game("(()=>{window.__recordDash=false;return true})()");
    return game("({hp:egyptPhoenix.hp,state:egyptPhoenix.state,phase:egyptPhoenix.phase,groundSlam:lynx.groundSlamUnlocked,trace:window.__dashTrace})");
  };

  const firstPass = await dashThroughBoss(2);
  const firstDamageFrames = firstPass.trace.filter((frame, index, rows) =>
    frame.bossHp < (index ? rows[index - 1].bossHp : 2));
  assert.equal(firstPass.hp, 1, "One dash pass should remove one Normal boss HP");
  assert.equal(firstDamageFrames.length, 1, "One dash pass must register only once");
  assert(firstDamageFrames[0].dash && firstDamageFrames[0].overlap, "Damage must occur during the real Dash overlap");

  // Final first-phase hit; the Phoenix falls visibly, then returns with red phase-two tells.
  const phaseOneFinish = await dashThroughBoss(1);
  assert.equal(phaseOneFinish.hp, 0);
  assert.equal(phaseOneFinish.state, "fall");
  await game("(()=>{__HSL__.stepTicks(62);return true})()");
  const resurrection = await game("({phase:egyptPhoenix.phase,state:egyptPhoenix.state,firstDown:egyptPhoenix.firstPhaseDown,hp:egyptPhoenix.hp})");
  assert.equal(resurrection.phase, 2);
  assert.equal(resurrection.firstDown, true);
  assert.equal(resurrection.state, "rise");
  assert(resurrection.hp > 0, "Phoenix did not restore its phase-two health");
  await game("(()=>{__HSL__.stepTicks(70);egyptPhoenix.state='telegraph';egyptPhoenix.timer=1;__HSL__.stepTicks(1);return true})()");
  const secondPattern = await game("({state:egyptPhoenix.state,phase:egyptPhoenix.phase,shots:egyptShots.length})");
  assert.equal(secondPattern.phase, 2);
  assert.equal(secondPattern.state, "sweep", "Resurrected Phoenix should use its distinct red sweep pattern");
  assert(secondPattern.shots >= 3, "Phase-two tell should launch the wider three-shot pattern");

  // Second-phase finishing dash; Ground Slam unlocks only after the second health bar is cleared.
  const phaseTwoFinish = await game("(()=>{const b=egyptPhoenix;b.state='recover';b.timer=100;b.hitCooldown=0;b.hp=1;b.hitByDash=false;lynx.groundSlamUnlocked=false;return true})()");
  assert.equal(phaseTwoFinish, true);
  const finalDash = await (async () => {
    // Reuse the same actual Chromium key path but keep the boss in phase two.
    await game("(()=>{egyptPhoenix.phase=2;egyptPhoenix.state='recover';egyptPhoenix.timer=100;egyptPhoenix.hp=1;egyptPhoenix.hitCooldown=0;egyptPhoenix.hitByDash=false;lynx.x=egyptPhoenix.x-160;lynx.y=egyptPhoenix.y+24;lynx.dy=0;lynx.facing=1;lynx.dashCooldown=0;lynx.dashActive=false;lynx.isHit=false;lynx.hitTimer=0;keys.KeyZ=false;keys.ArrowRight=false;window.__finalTrace=[];__HSL__.observeFixedTicks(()=>window.__finalTrace.push({hp:egyptPhoenix.hp,state:egyptPhoenix.state,dash:lynx.dashActive}))})()");
    const canvas = await evaluate("(()=>{const r=document.querySelector('#gameCanvas').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()");
    await key("keyDown", "ArrowRight", "ArrowRight", 39);
    await key("keyDown", "z", "KeyZ", 90);
    await game("__HSL__.stepTicks(1)");
    await key("keyUp", "z", "KeyZ", 90);
    await game("__HSL__.stepTicks(12)");
    await key("keyUp", "ArrowRight", "ArrowRight", 39);
    return game("({hp:egyptPhoenix.hp,state:egyptPhoenix.state,phase:egyptPhoenix.phase,groundSlam:lynx.groundSlamUnlocked,trace:window.__finalTrace})");
  })();
  assert.equal(finalDash.hp, 0);
  assert.equal(finalDash.state, "fall");
  assert.equal(finalDash.groundSlam, true, "Second-phase defeat should unlock Ground Slam");
  await game("__HSL__.stepTicks(70)");
  const escape = await game("({active:egyptPhoenix.escapeActive,alive:egyptPhoenix.alive,pursuer:egyptPursuerAlive,hp:lynx.hp,checkpoint:Object.assign({},checkpoint),groundSlam:lynx.groundSlamUnlocked,bar:egyptPhoenix.hp})");
  assert.equal(escape.active, true);
  assert.equal(escape.alive, true, "Phoenix should remain alive as the escape pursuer");
  assert.equal(escape.pursuer, true);
  assert.equal(escape.hp, 1, "Underground escape should enforce exactly one heart");
  assert.equal(escape.bar, 0, "Escape must not become a third boss health bar");
  assert.equal(escape.checkpoint.respawnHp, 1, "Escape checkpoint must preserve one-heart retry");

  // Death/retry preserves the special checkpoint and one-heart escape state.
  await game("__HSL__.setHealth(0);__HSL__.setGameState('gameover')");
  await key("keyDown", "r", "KeyR", 82);
  await game("__HSL__.stepTicks(1)");
  await key("keyUp", "r", "KeyR", 82);
  const retry = await game("({state:gameState,hp:lynx.hp,escape:egyptPhoenix.escapeActive,checkpointX:checkpoint.x,respawnHp:checkpoint.respawnHp})");
  assert.equal(retry.state, "playing");
  assert.equal(retry.hp, 1);
  assert.equal(retry.escape, true);
  assert.equal(retry.respawnHp, 1);

  // Normal stage exit handler opens after the escape, without saving practice.
  await game("(()=>{lynx.x=getStage(12).len-110;lynx.y=groundAtEgypt(lynx.x)-lynx.height;lynx.dy=0;lynx.grounded=true;return true})()");
  await key("keyDown", "ArrowRight", "ArrowRight", 39);
  await game("__HSL__.stepTicks(30)");
  await key("keyUp", "ArrowRight", "ArrowRight", 39);
  const exit = await game("({state:gameState,stage:currentLevel,practice:__HSL__.getPracticeState().active})");
  assert.equal(exit.state, "practicecomplete");
  assert.equal(exit.stage, 12);
  assert.equal(exit.practice, true);

  // Isolate a normal campaign exit in the disposable profile; every attempted save remains blocked.
  const campaignNightfall = await game(`(()=>{practiceMode=false;practiceRun=null;__HSL__.loadStage(12);const st=getStage(12),b=egyptPhoenix;b.phase=2;b.firstPhaseDown=true;b.secondPhaseDown=true;b.escapeActive=true;b.escaped=false;b.alive=true;b.hp=0;b.active=false;b.state='pursuit';egyptPursuerAlive=true;lynx.hp=1;lynx.x=st.len-110;lynx.y=groundAtEgypt(lynx.x)-lynx.height;lynx.dy=0;lynx.isHit=false;lynx.hitTimer=0;keys.ArrowRight=true;gameState='playing';__HSL__.stepTicks(4);keys.ArrowRight=false;const exitState={state:gameState,stage:currentLevel,hp:lynx.hp,escape:b.escapeActive,escaped:b.escaped,alive:b.alive,pursuer:egyptPursuerAlive};handleSpaceAction();const transition={state:gameState,id:cutsceneState.id,toWorld:cutsceneState.toWorld,nextStageId:cutsceneState.nextStageId};finishWorldCutscene();const entry={state:gameState,stage:currentLevel,code:getStage(currentLevel).code,phoenixAlive:egyptPhoenix.alive,pursuer:egyptPursuerAlive};const blockedWrites=window.__blockedCampaignWrites||[];return {exitState,transition,entry,blockedWrites}})()`);
  assert.equal(campaignNightfall.exitState.state, "levelclear");
  assert.equal(campaignNightfall.exitState.hp, 1);
  assert.equal(campaignNightfall.exitState.escaped, true);
  assert.equal(campaignNightfall.exitState.alive, true);
  assert.equal(campaignNightfall.exitState.pursuer, true);
  assert.deepEqual(campaignNightfall.transition, { state: "cutscene", id: "5-6", toWorld: 6, nextStageId: 13 });
  assert.equal(campaignNightfall.entry.code, "6.1");
  assert.equal(campaignNightfall.entry.phoenixAlive, true, "The Phoenix should remain alive into Nightfall");
  assert.equal(campaignNightfall.entry.pursuer, true);
  assert(campaignNightfall.blockedWrites.includes("hsl_savegame"), "Synthetic normal campaign save should be blocked");

  // Natural unlock timing and stage-specific starting abilities.
  await game("(()=>{__HSL__.loadStage(10);lynx.airDashUnlocked=false;lynx.airDashAvailable=false;lynx.groundSlamUnlocked=false;lynx.x=359;lynx.y=groundAtEgypt(lynx.x)-lynx.height;lynx.dy=0;__HSL__.stepTicks(1);return true})()");
  const beforeAirDash = await game("__HSL__.getState().abilities");
  assert.equal(beforeAirDash.airDash, false);
  await game("(()=>{lynx.x=360;__HSL__.stepTicks(1);return true})()");
  const airDash = await game("__HSL__.getState().abilities");
  assert.equal(airDash.airDash, true, "Air Dash should unlock at its established 5.1 progression trigger");
  await game("__HSL__.loadStage(11)");
  const causewayAbilities = await game("__HSL__.getState().abilities");
  assert.equal(causewayAbilities.airDash, true);
  assert.equal(causewayAbilities.groundSlam, false);
  await game("(()=>{__HSL__.loadStage(12);lynx.groundSlamUnlocked=false;const b=egyptPhoenix;b.active=true;b.state='recover';b.timer=100;b.hitCooldown=0;b.hitByDash=false;lynx.hp=3;lynx.isHit=false;lynx.hitTimer=0;lynx.dashActive=false;lynx.groundSlamActive=false;lynx.starTimer=0;lynx.x=b.x+(b.w-lynx.width)/2;lynx.y=b.y-lynx.height-2;lynx.dy=5;lynx.grounded=false;keys.ArrowLeft=false;keys.ArrowRight=false;keys.KeyZ=false;return true})()");
  const stompBefore = await game("egyptPhoenix.hp");
  await game("__HSL__.stepTicks(1)");
  const stomp = await game("({hp:egyptPhoenix.hp,dash:lynx.dashActive,groundSlam:lynx.groundSlamUnlocked})");
  assert.equal(stomp.hp, stompBefore - 1, "A timed falling stomp should still damage the Phoenix");
  assert.equal(stomp.dash, false);
  assert.equal(stomp.groundSlam, false, "Stomp should remain separate from the Ground Slam unlock");

  // Distinct horse/camel/phoenix attack states are observable and remain in the Preview engine.
  await game(`(()=>{__HSL__.loadStage(10);const horse=egyptDefenders.find(e=>e.kind==='horse');horse.state='telegraph';horse.timer=1;const hx=horse.x;__HSL__.stepTicks(2);const horseResult={state:horse.state,delta:horse.x-hx};__HSL__.loadStage(11);const camel=egyptDefenders.find(e=>e.kind==='camel');lynx.x=camel.x-120;camel.state='telegraph';camel.timer=1;__HSL__.stepTicks(1);return {horse:horseResult,camel:{state:camel.state,shots:egyptShots.length}}})()`).then(result => {
    assert.equal(result.horse.state, "charge");
    assert(result.horse.delta !== 0, "Horse charge should move as a distinct attack");
    assert(result.camel.shots > 0, "Camel rider should create its visible sandburst");
  });
  await game("__HSL__.loadStage(11)");
  const smallPhoenix = await game("(()=>{const bird=egyptPhoenixes[0];bird.state='telegraph';bird.timer=1;__HSL__.stepTicks(1);return {state:bird.state,shots:egyptShots.length}})()");
  assert.equal(smallPhoenix.state, "dive");

  // Reload the same Preview in a touch-emulated mobile viewport and use real touch events.
  await call("Emulation.setDeviceMetricsOverride", {
    width: 390, height: 844, deviceScaleFactor: 1, mobile: true,
  });
  await call("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  await call("Page.navigate", { url });
  await waitFor("Boolean(window.__HSL__) && Boolean(document.querySelector('#tc-dash'))", "mobile game and touch controls");
  const mobileMenu = await evaluate(`(()=>{const p=document.querySelector('#playtestPanel'),r=p.getBoundingClientRect();return {touch:'ontouchstart' in window,display:getComputedStyle(document.querySelector('#touchControls')).display,panelHidden:p.hidden,panel:{x:r.x,y:r.y,w:r.width,h:r.height},viewport:{w:innerWidth,h:innerHeight}}})()`);
  assert.equal(mobileMenu.touch, true, "Mobile Preview did not expose touch input support");
  assert.equal(mobileMenu.display, "flex", "Functional touch controls were not visible");
  await click("#playtestMenuButton");
  const panelAfterOpen = await evaluate("document.querySelector('#playtestPanel').hidden");
  assert.equal(panelAfterOpen, false, "Mobile Playtest menu did not open");
  await click('button[data-practice-start="10"][data-practice-end="10"]');
  await waitFor("window.__HSL__.getPracticeState().active", "mobile Egypt 5.1 practice shortcut");
  await game("(()=>{window.__HSL__.setGameState('playing');lynx.x=80;lynx.y=groundAtEgypt(80)-lynx.height;lynx.dy=0;lynx.grounded=true;lynx.facing=1;lynx.dashCooldown=0;lynx.dashActive=false;lynx.isHit=false;lynx.hitTimer=0;__HSL__.stepTicks(1);drawGame(performance.now());return true})()");
  const mobileStage = await game("__HSL__.getState().stage.code");
  assert.equal(mobileStage, "5.1");
  const mobileShot = await call("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  const mobileScreenshot = join(tmpdir(), `lynx-egypt-mobile-${Date.now()}.png`);
  await writeFile(mobileScreenshot, Buffer.from(mobileShot.data, "base64"));
  const dashRect = await evaluate("(()=>{const r=document.querySelector('#tc-dash').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}})()");
  assert(dashRect.x >= 0 && dashRect.x <= 390 && dashRect.y >= 0 && dashRect.y <= 844,
    "Mobile Dash touch button is outside the viewport");
  await call("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ id: 1, x: dashRect.x, y: dashRect.y, radiusX: 1, radiusY: 1, force: 1 }] });
  await game("__HSL__.stepTicks(1)");
  const mobileDash = await game("({active:lynx.dashActive,key:keys.KeyZ,practice:__HSL__.getPracticeState().active})");
  await call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  assert.equal(mobileDash.active, true, "Touch Dash did not activate the real Dash move");
  assert.equal(mobileDash.practice, true);
  const jumpRect = await evaluate("(()=>{const r=document.querySelector('#tc-jump').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await game("(()=>{lynx.dashActive=false;lynx.dashCooldown=0;lynx.x=80;lynx.y=groundAtEgypt(80)-lynx.height;lynx.dy=0;lynx.grounded=true;return true})()");
  await call("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ id: 2, x: jumpRect.x, y: jumpRect.y, radiusX: 1, radiusY: 1, force: 1 }] });
  await game("__HSL__.stepTicks(1)");
  const mobileJump = await game("({dy:lynx.dy,state:gameState})");
  await call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  assert(mobileJump.dy < 0, "Touch Jump did not enter the existing jump path");

  const storage = await evaluate("({save:localStorage.getItem('hsl_savegame'),scores:localStorage.getItem('hsl_scores'),blockedWrites:window.__blockedCampaignWrites||[]})");
  assert.equal(storage.save, null);
  assert.equal(storage.scores, null);
  assert.deepEqual(storage.blockedWrites, [], "Practice should not attempt campaign or local-score writes");
  assert(blockedScoreRequests.every(request => ["GET", "HEAD", "OPTIONS"].includes(request.method)),
    "Playtest must not submit score writes");
  assert.deepEqual(browserErrors, []);
  console.log(JSON.stringify({
    preview: url,
    browser: "disposable Chromium; Playtest menu click; score endpoint blocked; campaign/score localStorage writes fail closed",
    route: { acts: roster.map(s => s.code), launch: initial.stage.code, difficulty: initial.difficulty, abilities: initial.abilities },
    attacks: {
      firstDashPass: { before: 2, after: firstPass.hp, singleDamageFrame: firstDamageFrames.length, trace: firstPass.trace },
      firstPhaseFinish: { hp: phaseOneFinish.hp, state: phaseOneFinish.state },
      resurrection,
      phaseTwoTell: secondPattern,
      finalDash: { hp: finalDash.hp, state: finalDash.state, groundSlam: finalDash.groundSlam },
    },
    escape: { start: escape, retry, exit },
    campaignNightfall,
    naturalUnlocks: { beforeAirDash, afterAirDash: airDash, causewayAbilities },
    enemyAttacks: { horse: "telegraph -> charge", camel: "telegraph -> projectile", smallPhoenix, stomp },
    mobile: { viewport: mobileMenu.viewport, touchControls: mobileMenu.display, playtestOpen: !panelAfterOpen, stage: mobileStage, dash: mobileDash, jump: mobileJump, screenshot: mobileScreenshot },
    isolation: { storage, blockedScoreRequests, browserErrors },
  }, null, 2));
} finally {
  socket?.close();
  chrome.kill("SIGTERM");
  await new Promise(resolve => setTimeout(resolve, 250));
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
