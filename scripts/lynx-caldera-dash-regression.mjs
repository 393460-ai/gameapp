// Chromium regression for the Caldera's dash-only vulnerability cycle.
// Uses the development Playtest shortcut, a disposable profile, and in-memory
// engine controls. KeyZ/ArrowRight still travel through Chromium's input path.
// Usage: node scripts/lynx-caldera-dash-regression.mjs [Preview URL]
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = process.argv[2] || `https://${process.env.REPLIT_DEV_DOMAIN}/`;
const profile = await mkdtemp(join(tmpdir(), "lynx-caldera-dash-"));
const chrome = spawn(process.env.CHROME_BIN || "/repl/tools/bin/chromium", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`,
  "--window-size=1360,1000", "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });

let socket;

try {
  const port = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error("Chromium startup timed out")), 15000);
    chrome.stderr.on("data", data => {
      const match = String(data).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);
      if (match) {
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });
    chrome.on("error", reject);
  });
  const target = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" }).then(r => r.json());
  socket = new WebSocket(target.webSocketDebuggerUrl);
  let requestId = 0;
  const pending = new Map();
  const scorePosts = [];
  const browserErrors = [];
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown") browserErrors.push(message.params.exceptionDetails.text);
    if (message.method === "Network.requestWillBeSent" &&
        message.params.request.url.includes("/api/scores") &&
        message.params.request.method === "POST") {
      scorePosts.push(message.params.request.url);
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
      try {
        const value = await evaluate(expression);
        if (value) return value;
      } catch {}
      await wait(100);
    }
    throw Error(`Timed out waiting for ${label}`);
  };

  await call("Page.enable");
  await call("Runtime.enable");
  await call("Network.enable");
  // Block reads and writes to score endpoints. This run never needs leaderboard data.
  await call("Network.setBlockedURLs", { urls: ["*api/scores*"] });
  // The temporary profile is already isolated; also make campaign and score writes fail closed.
  await call("Page.addScriptToEvaluateOnNewDocument", {
    source: `(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='hsl_savegame'||key==='hsl_scores'){window.__blockedCampaignWrites=(window.__blockedCampaignWrites||[]).concat(String(key));throw new DOMException('Blocked by disposable regression','QuotaExceededError')}return original.call(this,key,value)}})()`,
  });
  await call("Page.navigate", { url: base });
  await waitFor("Boolean(document.querySelector('#pn'))", "main menu");

  const clickPoint = async (x, y) => {
    await call("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await call("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await call("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  };
  const parentRect = selector => evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  const clickParent = async selector => {
    const rect = await parentRect(selector);
    assert(rect, `Missing menu control ${selector}`);
    await clickPoint(rect.x, rect.y);
    await wait(180);
  };
  const frameSelector = '[data-testid="iframe-game"]';
  const childRect = selector => evaluate(`(()=>{const f=document.querySelector(${JSON.stringify(frameSelector)}),e=f?.contentDocument.querySelector(${JSON.stringify(selector)});if(!e)return null;const a=f.getBoundingClientRect(),b=e.getBoundingClientRect();return{x:a.x+b.x+b.width/2,y:a.y+b.y+b.height/2}})()`);
  const clickGame = async selector => {
    const rect = await childRect(selector);
    assert(rect, `Missing game control ${selector}`);
    await clickPoint(rect.x, rect.y);
    await wait(180);
  };
  const game = expression => evaluate(`(()=>{const f=document.querySelector(${JSON.stringify(frameSelector)});return f?.contentWindow?.__HSL__?f.contentWindow.eval(${JSON.stringify(expression)}):null})()`);
  const dispatchKey = (type, key, code, virtualKey) => call("Input.dispatchKeyEvent", {
    type, key, code, windowsVirtualKeyCode: virtualKey,
  });
  const focusGame = async () => {
    await evaluate(`document.querySelector(${JSON.stringify(frameSelector)}).contentWindow.focus()`);
    const rect = await childRect("#gameCanvas");
    assert(rect, "Could not focus the game canvas");
    await clickPoint(rect.x, rect.y);
    await wait(50);
  };

  // Start the individual 4.3 shortcut through the real Preview menu.
  await clickParent('input[type="checkbox"]');
  await clickParent("#pn");
  await call("Input.dispatchKeyEvent", { type: "keyDown", key: "a", code: "KeyA", modifiers: 2, windowsVirtualKeyCode: 65 });
  await call("Input.dispatchKeyEvent", { type: "keyUp", key: "a", code: "KeyA", modifiers: 2, windowsVirtualKeyCode: 65 });
  await call("Input.insertText", { text: "CalderaDashRegression" });
  await clickParent('[data-testid="button-start"]');
  await waitFor(`Boolean(document.querySelector(${JSON.stringify(frameSelector)})?.contentWindow?.__HSL__)`, "game engine");
  assert.equal(await game("__HSL__.getPracticeState().enabled"), true, "Development Playtest was not enabled");
  await clickGame("#playtestMenuButton");
  await clickGame('button[data-practice-start="12"][data-practice-end="12"]');
  await wait(2200);
  let initial = await game(`({state:gameState,stage:currentLevel,practice:__HSL__.getPracticeState(),difficulty,boss:__HSL__.getState().volcano.boss,abilities:__HSL__.getState().abilities})`);
  if (initial.state === "intro") {
    await game("(()=>{__HSL__.stepTicks(140);return true})()");
    initial = await game(`({state:gameState,stage:currentLevel,practice:__HSL__.getPracticeState(),difficulty,boss:__HSL__.getState().volcano.boss,abilities:__HSL__.getState().abilities})`);
  }
  assert.equal(initial.stage, 12, "The Playtest did not launch Act 4.3");
  assert.equal(initial.practice.active, true, "Act 4.3 must remain isolated practice");
  assert.equal(initial.difficulty, "normal", "The test must use Normal difficulty");
  assert.equal(initial.boss.maxHp, 8, "Normal Caldera HP should be eight");
  assert.equal(initial.abilities.dash, true, "Act 4.3 should have the earned Dash ability");
  assert.equal(initial.abilities.groundSlam, false, "Ground Slam must not be pre-granted before the boss win");

  // Freeze only this disposable iframe's animation loop. All simulation still runs
  // through the same fixed-tick engine; dash keys are sent as Chromium input events.
  await game(`(()=>{window.__heldRaf=[];window.__nativeRaf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=callback=>{window.__heldRaf.push(callback);return 0};return true})()`);
  await wait(120);
  const stableTickA = await game("__HSL__.getTiming().simulationTickCount");
  await wait(100);
  const stableTickB = await game("__HSL__.getTiming().simulationTickCount");
  assert.equal(stableTickA, stableTickB, "Could not freeze the disposable iframe clock");

  // Activate the real boss from its arena trigger, then wait for its ordinary first
  // patrol -> telegraph -> slam -> recover cycle while keeping the player outside range.
  const activation = await game(`(()=>{const stage=STAGES[11];lynx.x=stage.bossX-549;lynx.y=lynx.ground-lynx.height;lynx.dy=0;lynx.grounded=true;keys.ArrowLeft=false;keys.ArrowRight=false;keys.KeyZ=false;__HSL__.stepTicks(1);lynx.x=15200;lynx.y=lynx.ground-lynx.height;lynx.dy=0;lynx.grounded=true;window.__recordDash=false;window.__pinSafe=true;window.__dashTrace=[];__HSL__.observeFixedTicks(()=>{if(window.__recordDash)window.__dashTrace.push({x:lynx.x,hp:lynx.hp,bossHp:calderaBoss.hp,state:calderaBoss.state,dash:lynx.dashActive,overlap:lynx.x<calderaBoss.x+calderaBoss.w&&lynx.x+lynx.width>calderaBoss.x,groundSlam:lynx.groundSlamUnlocked});if(window.__pinSafe){lynx.x=15200;lynx.y=lynx.ground-lynx.height;lynx.dy=0;lynx.grounded=true;keys.ArrowLeft=false;keys.ArrowRight=false}});return {active:calderaBoss.active,bossX:calderaBoss.x,playerHp:lynx.hp}})()`);
  assert.equal(activation.active, true, "Player did not activate the Caldera arena");
  const waitForRecover = async () => game(`(()=>{let ticks=0;while(ticks<240&&(calderaBoss.state!=="recover"||calderaBoss.hitCooldown>0)&&gameState==="playing"){__HSL__.stepTicks(1);ticks++}return {ticks,state:calderaBoss.state,timer:calderaBoss.timer,cooldown:calderaBoss.hitCooldown,hp:calderaBoss.hp,playerHp:lynx.hp,gameState}})()`);
  const typeOneDashPass = async passNumber => {
    const ready = await waitForRecover();
    assert.equal(ready.state, "recover", `Caldera did not return to a vulnerability window after pass ${passNumber}`);
    assert.equal(ready.cooldown, 0, `Caldera cooldown remained active before pass ${passNumber}`);
    assert(ready.playerHp > 0, `Player died before pass ${passNumber}`);
    const before = await game("({hp:calderaBoss.hp,state:calderaBoss.state,playerHp:lynx.hp,groundSlam:lynx.groundSlamUnlocked})");
    await game(`(()=>{window.__recordDash=true;window.__pinSafe=false;window.__dashTrace=[];lynx.x=calderaBoss.x-lynx.width-60;lynx.y=210;lynx.dy=0;lynx.grounded=false;lynx.facing=1;lynx.dashCooldown=0;lynx.dashActive=false;lynx.isHit=false;lynx.hitTimer=0;keys.ArrowLeft=false;keys.ArrowRight=false;keys.KeyZ=false;return true})()`);
    await focusGame();
    await dispatchKey("keyDown", "ArrowRight", "ArrowRight", 39);
    await dispatchKey("keyDown", "z", "KeyZ", 90);
    await game("__HSL__.stepTicks(1)");
    await dispatchKey("keyUp", "z", "KeyZ", 90);
    await game("__HSL__.stepTicks(12)");
    await dispatchKey("keyUp", "ArrowRight", "ArrowRight", 39);
    const after = await game("({hp:calderaBoss.hp,state:calderaBoss.state,playerHp:lynx.hp,groundSlam:lynx.groundSlamUnlocked,trace:window.__dashTrace})");
    let previousHp = before.hp;
    const damageFrames = [];
    for (const frame of after.trace) {
      if (frame.bossHp < previousHp) damageFrames.push(frame);
      previousHp = frame.bossHp;
    }
    assert.equal(after.hp, before.hp - 1, `Dash pass ${passNumber} must remove exactly one Caldera HP`);
    assert.equal(damageFrames.length, 1, `Dash pass ${passNumber} damaged Caldera more than once`);
    assert(damageFrames[0].dash && damageFrames[0].overlap, `Dash pass ${passNumber} did not hit while dashing through the boss`);
    assert.equal(before.state, "recover", "Dash pass began outside the intended vulnerability window");
    if (passNumber < initial.boss.maxHp) assert.equal(after.groundSlam, false, "Ground Slam unlocked before the finishing hit");
    await game("(()=>{window.__recordDash=false;window.__pinSafe=true;lynx.x=15200;lynx.y=lynx.ground-lynx.height;lynx.dy=0;lynx.grounded=true;return true})()");
    return {
      pass: passNumber,
      bossHp: `${before.hp}->${after.hp}`,
      vulnerability: before.state,
      dashHitFrames: damageFrames.length,
      overlapDuringHit: damageFrames[0].overlap,
      playerHearts: after.playerHp,
      groundSlamUnlocked: after.groundSlam,
    };
  };

  const passes = [];
  for (let pass = 1; pass <= initial.boss.maxHp; pass++) passes.push(await typeOneDashPass(pass));
  const defeated = await game(`({boss:{hp:calderaBoss.hp,defeated:calderaBoss.defeated,active:calderaBoss.active},abilities:__HSL__.getState().abilities,playerHp:lynx.hp,difficulty,stage:currentLevel})`);
  assert.equal(defeated.boss.hp, 0, "Dash-only sequence did not remove all Caldera HP");
  assert.equal(defeated.boss.defeated, true, "Final dash did not run the boss defeat handler");
  assert.equal(defeated.abilities.groundSlam, true, "Final dash did not unlock Ground Slam");

  // Cross the now-open exit using real right-arrow input after moving the disposable
  // test player near the gate; this checks the normal Act 4.3 exit handler without
  // running the entire 17,600-pixel level in the regression.
  await game(`(()=>{const st=STAGES[11];window.__recordDash=false;window.__pinSafe=false;lynx.x=st.len-150;lynx.y=lynx.ground-lynx.height;lynx.dy=0;lynx.grounded=true;return true})()`);
  await focusGame();
  await dispatchKey("keyDown", "ArrowRight", "ArrowRight", 39);
  const exit = await game(`(()=>{let ticks=0;while(ticks<30&&gameState==="playing"){__HSL__.stepTicks(1);ticks++}return {ticks,state:gameState,x:lynx.x,exitLocked:currentLevel===12&&!calderaBoss.defeated,bossDefeated:calderaBoss.defeated,groundSlam:lynx.groundSlamUnlocked}})()`);
  await dispatchKey("keyUp", "ArrowRight", "ArrowRight", 39);
  assert.equal(exit.exitLocked, false, "Caldera exit remained locked after the dash kill");
  assert.equal(exit.state, "practicecomplete", "Player did not pass through the unlocked Act 4.3 exit");

  // Engine-level stomp regression: a correctly timed falling stomp still damages
  // Caldera, without using Dash or Ground Slam.
  const stomp = await game(`(()=>{__HSL__.loadStage(12);calderaBoss.active=true;calderaBoss.state="recover";calderaBoss.timer=95;calderaBoss.hitCooldown=0;calderaBoss.hitByDash=false;lynx.hp=3;lynx.isHit=false;lynx.hitTimer=0;lynx.dashActive=false;lynx.groundSlamUnlocked=false;lynx.groundSlamActive=false;lynx.starTimer=0;lynx.x=calderaBoss.x+(calderaBoss.w-lynx.width)/2;lynx.y=calderaBoss.y-lynx.height-2;lynx.dy=3;lynx.grounded=false;keys.ArrowLeft=false;keys.ArrowRight=false;keys.KeyZ=false;__HSL__.stepTicks(1);return {bossHp:calderaBoss.hp,bossState:calderaBoss.state,playerHp:lynx.hp,dashActive:lynx.dashActive,groundSlam:lynx.groundSlamUnlocked}})()`);
  assert.equal(stomp.bossHp, initial.boss.maxHp - 1, "A timed stomp no longer damages Caldera");
  assert.equal(stomp.dashActive, false, "Stomp regression unexpectedly used Dash");
  assert.equal(stomp.groundSlam, false, "Stomp regression unexpectedly used Ground Slam");

  const storage = await evaluate(`(()=>({save:localStorage.getItem('hsl_savegame'),scores:localStorage.getItem('hsl_scores'),blockedWrites:window.__blockedCampaignWrites||[],iframeBlockedWrites:document.querySelector(${JSON.stringify(frameSelector)})?.contentWindow?.__blockedCampaignWrites||[]}))()`);
  assert.equal(storage.save, null);
  assert.equal(storage.scores, null);
  assert.deepEqual(scorePosts, []);
  assert.deepEqual(browserErrors, []);
  console.log(JSON.stringify({
    preview: base,
    launch: { act: "4.3", practice: initial.practice.active, difficulty: defeated.difficulty, bossHp: initial.boss.maxHp, dashUnlocked: initial.abilities.dash, groundSlamBeforeWin: initial.abilities.groundSlam },
    dashOnlyPasses: passes,
    defeat: defeated,
    exit,
    stompEngineTest: stomp,
    isolation: { storage, scorePosts, browserErrors },
  }, null, 2));
} finally {
  socket?.close();
  chrome.kill("SIGTERM");
  await new Promise(resolve => setTimeout(resolve, 250));
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
