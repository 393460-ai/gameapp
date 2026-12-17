// Disposable Chromium visual checks for Speed, the Nightfall acts, transitions,
// and readable enemy tells. All screenshots and browser data stay in /tmp.
// Usage: node scripts/lynx-visual-regression.mjs [Preview URL]
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = process.argv[2] || `https://${process.env.REPLIT_DEV_DOMAIN}/`;
const profile = await mkdtemp(join(tmpdir(), "lynx-visual-profile-"));
const snapshots = await mkdtemp(join(tmpdir(), "lynx-visual-snapshots-"));
const chrome = spawn(process.env.CHROME_BIN || "/repl/tools/bin/chromium", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--window-size=1360,1000", "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });

let socket;
try {
  const port = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error("Chromium startup timed out")), 15000);
    chrome.stderr.on("data", data => {
      const match = String(data).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);
      if (match) { clearTimeout(timeout); resolve(match[1]); }
    });
    chrome.on("error", reject);
  });
  const target = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" }).then(r => r.json());
  socket = new WebSocket(target.webSocketDebuggerUrl);
  let requestId = 0;
  const pending = new Map();
  const errors = [];
  const blockedScoreRequests = [];
  socket.addEventListener("message", event => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails.text);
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
  const waitFor = async (expression, label, timeout = 15000) => {
    const deadline = Date.now() + timeout;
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
  await call("Network.setBlockedURLs", { urls: ["*api/scores*"] });
  await call("Page.addScriptToEvaluateOnNewDocument", {
    source: `(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='hsl_savegame'||key==='hsl_scores'){window.__visualBlockedWrites=(window.__visualBlockedWrites||[]).concat(String(key));throw new DOMException('Blocked in disposable visual regression','QuotaExceededError')}return original.call(this,key,value)}})()`,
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
    assert(rect, `Missing main-menu control ${selector}`);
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
  const typePlayerName = async () => {
    await clickParent("#pn");
    await call("Input.dispatchKeyEvent", { type: "keyDown", key: "a", code: "KeyA", modifiers: 2, windowsVirtualKeyCode: 65 });
    await call("Input.dispatchKeyEvent", { type: "keyUp", key: "a", code: "KeyA", modifiers: 2, windowsVirtualKeyCode: 65 });
    await call("Input.insertText", { text: "LynxVisualQA" });
  };
  const enterGame = async () => {
    const checked = await evaluate("Boolean(document.querySelector('input[type=checkbox]')?.checked)");
    if (!checked) await clickParent("input[type=checkbox]");
    await typePlayerName();
    await clickParent('[data-testid="button-start"]');
    await waitFor(`Boolean(document.querySelector(${JSON.stringify(frameSelector)})?.contentWindow?.__HSL__)`, "game engine");
    assert.equal(await game("__HSL__.getPracticeState().enabled"), true, "Development Playtest must be explicitly enabled");
  };
  const startShortcut = async (stageId, expectedAbilities = { dash: true, airDash: true, groundSlam: true }, spawnX = 400) => {
    await clickGame("#playtestMenuButton");
    await clickGame(`button[data-practice-start="${stageId}"][data-practice-end="${stageId}"]`);
    await waitFor(`Boolean(document.querySelector(${JSON.stringify(frameSelector)})?.contentWindow?.__HSL__?.getPracticeState?.().active)`, `practice shortcut ${stageId}`);
    await game(`(()=>{window.__visualHeldRaf=[];window.__visualNativeRaf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=callback=>{window.__visualHeldRaf.push(callback);return window.__visualHeldRaf.length};if(gameState==="intro")__HSL__.stepTicks(140);__HSL__.setGameState("playing");__HSL__.setHealth(9999);__HSL__.setKeys({ArrowLeft:false,ArrowRight:false,KeyZ:false,KeyX:false,KeyC:false});cameraX=0;lynx.x=${spawnX};lynx.y=lynx.ground-lynx.height;lynx.dy=0;lynx.grounded=true;lynx.vx=0;lynx.isHit=false;lynx.hitTimer=0;lynx.dashActive=false;lynx.airDashActive=false;lynx.groundSlamActive=false;return true})()`);
     const state = await game("({state:__HSL__.getState().gameState,stage:__HSL__.getState().currentLevel,practice:__HSL__.getPracticeState(),abilities:__HSL__.getState().abilities,nightfall:__HSL__.getState().nightfall,egypt:__HSL__.getState().egypt})");
    assert.equal(state.stage, stageId, `Shortcut did not start act ${stageId}`);
    assert.equal(state.practice.active, true, `Act ${stageId} must be an isolated practice run`);
    assert.equal(state.practice.run.startStage, stageId);
    assert.equal(state.practice.run.endStage, stageId);
    assert.equal(state.abilities.dash, expectedAbilities.dash, `Act ${stageId} Dash did not match its natural unlock point`);
    assert.equal(state.abilities.airDash, expectedAbilities.airDash, `Act ${stageId} Air Dash did not match its natural unlock point`);
    assert.equal(state.abilities.groundSlam, expectedAbilities.groundSlam, `Act ${stageId} Ground Slam did not match its natural unlock point`);
    return state;
  };
  const returnToMainMenu = async () => {
    await clickParent('[data-testid="link-back-menu"]');
    await waitFor("Boolean(document.querySelector('#pn'))", "return to main menu");
  };
  const saveCanvas = async label => {
    const dataUrl = await game(`(()=>{drawGame(performance.now());return document.getElementById("gameCanvas").toDataURL("image/png")})()`);
    assert(dataUrl?.startsWith("data:image/png;base64,"), `Could not render ${label} canvas snapshot`);
    const path = join(snapshots, `${label}.png`);
    await writeFile(path, Buffer.from(dataUrl.split(",")[1], "base64"));
    return path;
  };
  const humanPixelsNearFirstPerson = async () => game(`(()=>{drawGame(performance.now());const p=__HSL__.getState().nightfall.people[0],c=document.getElementById("gameCanvas"),g=c.getContext("2d"),x=Math.max(0,Math.round(p.x+(p.offset||0)-cameraX-9)),y=Math.max(0,Math.round(p.y-32)),w=Math.min(18,c.width-x),h=Math.min(32,c.height-y),d=g.getImageData(x,y,w,h).data;let skin=0,ink=0,lit=0;for(let i=0;i<d.length;i+=4){const r=d[i],gg=d[i+1],b=d[i+2];if(r>155&&gg>105&&b>70&&r>gg*1.04&&gg>b*1.08)skin++;if(r<60&&gg<70&&b<90)ink++;if(r>150&&gg>120&&b>90)lit++}return {skin,ink,lit,x,y,w,h,person:p,cameraX}})()`);

  await enterGame();
  let firstGame = await game("({state:__HSL__.getState().gameState,playtest:__HSL__.getPracticeState().enabled})");
  assert.equal(firstGame.state, "start");
  await saveCanvas("main-menu");

   const egyptShortcuts = [];
  for (const [stageId, expectedAbilities] of [
     [10, { dash: true, airDash: false, groundSlam: false }],
    [11, { dash: true, airDash: true, groundSlam: false }],
    [12, { dash: true, airDash: true, groundSlam: false }],
  ]) {
    if (stageId !== 10) {
      await returnToMainMenu();
      await enterGame();
    }
    const launched = await startShortcut(stageId, expectedAbilities, stageId === 10 ? 100 : 400);
     await saveCanvas(`5-${stageId - 9}-shortcut`);
    let naturalAirDashUnlock = null;
    if (stageId === 10) {
      naturalAirDashUnlock = await game("(()=>{lynx.x=400;__HSL__.stepTicks(1);return __HSL__.getState().abilities.airDash})()");
       assert.equal(naturalAirDashUnlock, true, "Act 5.1 should unlock Air Dash at its natural trigger");
    }
     egyptShortcuts.push({
       stage: `5.${stageId - 9}`,
      practice: launched.practice.active,
      abilities: launched.abilities,
      naturalAirDashUnlock,
    });
    if (stageId === 10) {
       const tell = await game("(()=>{const e=egyptDefenders.find(x=>x.kind==='horse'&&!x.dead);if(!e)return null;e.state='telegraph';e.timer=40;lynx.x=e.x-120;lynx.y=groundAtEgypt(lynx.x)-lynx.height;lynx.dy=0;lynx.vx=0;cameraX=e.x-300;__HSL__.resetClock();__HSL__.stepTicks(1);drawGame(performance.now());return {kind:e.kind,state:e.state,timer:e.timer,x:e.x,cameraX}})()");
       assert.equal(tell?.state, "telegraph", "Egyptian horse wind-up tell did not render in Act 5.1");
       await saveCanvas("5-1-horse-charge-tell");
       egyptShortcuts.at(-1).horseTell = tell;
       const camelTell = await game("(()=>{const e=egyptDefenders.find(x=>x.kind==='camel'&&!x.dead);if(!e)return null;e.state='telegraph';e.timer=54;lynx.x=e.x-120;lynx.y=groundAtEgypt(lynx.x)-lynx.height;lynx.dy=0;lynx.vx=0;cameraX=e.x-300;__HSL__.resetClock();__HSL__.stepTicks(1);drawGame(performance.now());return {kind:e.kind,state:e.state,timer:e.timer,x:e.x,cameraX}})()");
       assert.equal(camelTell?.state, "telegraph", "Egyptian camel projectile tell did not render in Act 5.1");
       await saveCanvas("5-1-camel-spit-tell");
       egyptShortcuts.at(-1).camelTell = camelTell;
    }
    if (stageId === 11) {
       const tell = await game("(()=>{const b=egyptPhoenixes[0];if(!b)return null;b.state='telegraph';b.timer=20;lynx.x=b.x-120;lynx.y=groundAtEgypt(lynx.x)-lynx.height;lynx.dy=0;lynx.vx=0;cameraX=b.x-300;__HSL__.resetClock();__HSL__.stepTicks(1);drawGame(performance.now());return {state:b.state,timer:b.timer,x:b.x,cameraX}})()");
       assert.equal(tell?.state, "telegraph", "Small phoenix did not show its pre-dive warning in Act 5.2");
       await saveCanvas("5-2-phoenix-warning");
       const dive = await game("(()=>{const b=egyptPhoenixes[0];b.state='dive';b.timer=20;__HSL__.resetClock();__HSL__.stepTicks(1);drawGame(performance.now());return {state:b.state,y:b.y}})()");
       assert.equal(dive.state,"dive", "Small phoenix dive pose did not persist");
       await saveCanvas("5-2-phoenix-dive");
       egyptShortcuts.at(-1).phoenixWarning = tell;
       egyptShortcuts.at(-1).phoenixDive = dive;
    }
    if (stageId === 12) {
       const tell = await game("(()=>{const b=egyptPhoenix;b.active=true;b.state='telegraph';b.timer=30;lynx.x=b.x-180;lynx.y=lynx.ground-lynx.height;lynx.dy=0;lynx.vx=0;cameraX=b.x-250;__HSL__.resetClock();__HSL__.stepTicks(1);drawGame(performance.now());return {phase:b.phase,state:b.state,timer:b.timer,x:b.x,cameraX}})()");
       assert.equal(tell.state, "telegraph", "Phoenix attack tell did not render in Act 5.3");
       await saveCanvas("5-3-phoenix-attack-tell");
       egyptShortcuts.at(-1).phoenixTell = tell;
    }
  }
  await returnToMainMenu();
  await enterGame();

  const acts = [];
  for (const [stageId, label, expectedVariant] of [
     [13, "6-1-market", "street"],
     [14, "6-2-rooftops", "roof"],
     [15, "6-3-plaza", "security"],
     [16, "6-4-evacuation", null],
  ]) {
    if (stageId !== 13) {
      await returnToMainMenu();
      await enterGame();
    }
    const initial = await startShortcut(stageId);
    const beforeReaction = initial.nightfall;
    assert(beforeReaction.people.length >= 12, `Act ${stageId} is missing readable crowd silhouettes`);
    if (stageId === 13 || stageId === 14 || stageId === 15) {
      assert(beforeReaction.groundEnemies.length > 0, `Act ${stageId} has no grounded enemy variant`);
      assert(beforeReaction.groundEnemies.some(e => e.variant === expectedVariant), `Act ${stageId} lacks its ${expectedVariant} enemy variant`);
      assert((beforeReaction.droneVariants[stageId === 13 ? "market" : stageId === 14 ? "roof" : "security"] || 0) > 0,
        `Act ${stageId} lacks its matching aerial enemy variant`);
    }
    if (stageId === 16) {
      assert.equal(initial.nightfall.chaseMech.active, true, "Act 6.4 must start its chase rather than a second boss");
      assert.equal(initial.nightfall.mechBoss.active, false, "Act 6.4 must not become another boss arena");
    }
    await saveCanvas(`${label}-still`);

    const reaction = await game("(()=>{for(const c of nightfallCrowds){c.offset=0;c.reactionState='idle';c.reactionTimer=0;c.reactionDelay=0;c.cooldown=0;c.reactionTotal=0;c.followTimer=0;c.armed=true;c.reactedToSpeed=false;c.speedReactionDone=false;c.fleeTimer=0;c.fleeCooldown=0}for(let i=0;i<12;i++){__HSL__.stepTicks(1);drawGame(performance.now()+i*16)}return __HSL__.getState().nightfall})()");
    assert(reaction.reactedGroups >= 1, `Act ${stageId} crowd did not react to Speed`);
    assert(reaction.reactionStates.cheer > 0, `Act ${stageId} crowd did not visibly cheer/hop`);
    await saveCanvas(`${label}-reaction`);
    const pixels = await humanPixelsNearFirstPerson();
    assert(pixels.skin > 3 && pixels.ink > 3, `Act ${stageId} people were not visibly rendered as human silhouettes: ${JSON.stringify({pixels,firstPeople:reaction.people.slice(0,3),reactionStates:reaction.reactionStates})}`);
    const afterSpeedReaction = stageId === 16
      ? await game("(()=>{for(let i=0;i<90;i++){__HSL__.stepTicks(1);drawGame(performance.now()+i*16);const s=__HSL__.getState().nightfall;if(s.fleeing>0)return {...s,observedFleeAtTick:i}}return __HSL__.getState().nightfall})()")
      : await game("(()=>{for(let i=0;i<46;i++){__HSL__.stepTicks(1);drawGame(performance.now()+i*16)}return __HSL__.getState().nightfall})()");
    assert(afterSpeedReaction.people.some(p => p.reacted && p.reactionDone), `Act ${stageId} did not finish the Speed reaction before following`);
    if (stageId === 16) {
      assert(afterSpeedReaction.fleeing > 0, `Act 6.4 nearby crowds did not scramble from the approaching mech: ${JSON.stringify({states:afterSpeedReaction.reactionStates,people:afterSpeedReaction.people.slice(0,3),chase:afterSpeedReaction.chaseMech,lynx:await game("({x:lynx.x,state:gameState})")})}`);
      assert(afterSpeedReaction.people.some(p => p.reacted && p.reactionDone && p.state === "flee"),
        "Act 5.4 fleeing must follow a visible reaction to Speed");
    }

    let enemyTell = null;
    if (expectedVariant) {
      enemyTell = await game(`(()=>{const e=nightfallGroundEnemies.find(o=>!o.dead&&o.variant===${JSON.stringify(expectedVariant)});if(!e)return null;e.cooldown=0;lynx.x=e.x-100;lynx.y=groundAtNightfall(e.x+e.w/2)-lynx.height;lynx.dy=0;lynx.grounded=true;lynx.vx=0;cameraX=Math.max(0,e.x-220);__HSL__.stepTicks(1);drawGame(performance.now());return {variant:e.variant,type:e.type,state:e.state,x:e.x,playerX:lynx.x}})()`);
      if (enemyTell?.type === "charger") assert.equal(enemyTell.state, "windup", `Act ${stageId} ${expectedVariant} charger did not show its attack anticipation`);
      else assert.equal(enemyTell?.state, "patrol", `Act ${stageId} ${expectedVariant} patrol changed its existing behavior`);
      await saveCanvas(`${label}-enemy-tell`);
    }
    const civilianContact = await game("(()=>{nightfallDrones.length=0;nightfallGroundEnemies.length=0;chaseMech.active=false;const c=nightfallCrowds[0];lynx.x=c.x-16;lynx.y=c.y-20;lynx.dy=0;lynx.grounded=true;lynx.vx=0;lynx.hp=3;lynx.isHit=false;lynx.hitTimer=0;const before=lynx.hp,overlap=lynx.x<c.x+8&&lynx.x+lynx.width>c.x-8&&lynx.y<c.y&&lynx.y+lynx.height>c.y-30;__HSL__.stepTicks(1);return {overlap,before,after:lynx.hp,state:gameState}})()");
    assert.equal(civilianContact.overlap, true, `Act ${stageId} test did not overlap the civilian silhouette`);
    assert.equal(civilianContact.after, civilianContact.before, `Act ${stageId} civilian overlap damaged Speed`);
    assert.equal(civilianContact.state, "playing", `Act ${stageId} civilian overlap interrupted gameplay`);
    const rearm = await game("(()=>{lynx.x=9000;lynx.y=lynx.ground-lynx.height;lynx.dy=0;lynx.vx=0;__HSL__.setKeys({ArrowLeft:false,ArrowRight:false});for(let i=0;i<210;i++)__HSL__.stepTicks(1);return __HSL__.getState().nightfall.people[0]})()");
    assert.equal(rearm.armed, true, `Act ${stageId} crowd did not re-arm after the cooldown and distance reset`);
    acts.push({
      stage: stageId > 12 ? `6.${stageId - 12}` : `${Math.floor((stageId - 1) / 3) + 1}.${((stageId - 1) % 3) + 1}`,
      shortcut: "development Playtest menu",
      practice: initial.practice.active,
      abilities: initial.abilities,
      crowdCount: beforeReaction.people.length,
      cheerState: reaction.reactionStates.cheer,
      humanPixelCounts: pixels,
      civilianOverlap: civilianContact,
      crowdRearmed: rearm.armed,
      enemyVariant: expectedVariant,
      enemyTell,
      fleeingCrowds: afterSpeedReaction.fleeing,
      chaseActive: initial.nightfall.chaseMech.active,
    });
  }

  // Reuse the opted-in disposable practice iframe for earlier-world comparison
  // and cutscene review. These direct visual loads never enter campaign storage.
  const comparisons = [];
  for (const [stageId, label] of [
    [1,"1-1-desert-run"],[2,"1-2-oasis"],[3,"1-3-sandstone-cave"],
    [4,"2-1-alpine-approach"],[5,"2-2-snowline-summit"],[6,"2-3-giantwood-nest"],
    [7,"3-1-neon-rooftops"],[8,"3-2-ruined-city"],[9,"3-3-burning-tower"],
    [10,"5-1-giza-village"],[11,"5-2-causeway-to-giza"],[12,"5-3-pyramid-interior"],
    [13,"6-1-street-market"],[14,"6-2-rain-rooftops"],[15,"6-3-mech-plaza"],[16,"6-4-evacuation"],
  ]) {
    const state = await game(`(()=>{__HSL__.loadStage(${stageId});__HSL__.setHealth(9999);__HSL__.resetClock();__HSL__.stepTicks(1);drawGame(performance.now());return {stage:__HSL__.getState().currentLevel,label:__HSL__.getState().stage.code,abilities:__HSL__.getState().abilities}})()`);
    await saveCanvas(label);
    comparisons.push({stage:state.label,abilities:state.abilities});
  }
  const desertTell = await game("(()=>{__HSL__.loadStage(1);const e=desertObjs.find(o=>o.type==='charger');if(!e)return null;e.state='windup';e.timer=40;lynx.x=e.x-80;lynx.y=lynx.ground-lynx.height;lynx.dy=0;lynx.vx=0;cameraX=e.x-250;__HSL__.resetClock();__HSL__.stepTicks(1);drawGame(performance.now());return {type:e.type,state:e.state,x:e.x,cameraX}})()");
  assert.equal(desertTell?.state, "windup", "Grounded Desert charger did not show its existing warning pose");
  await saveCanvas("1-1-desert-charger-windup");
  const nightfallCompare = await game("(()=>{__HSL__.loadStage(13);drawGame(performance.now());return __HSL__.getState().stage.code})()");
  await saveCanvas("6-1-nightfall-vs-neon");
  comparisons.push({stage:nightfallCompare,comparedAgainst:"3.3"});

  const transitions = [];
  for (const [fromWorld,toWorld,nextStageId] of [[1,2,4],[2,3,7],[3,5,10],[5,6,13]]) {
    const state = await game(`(()=>{__HSL__.startCutscene(${fromWorld},${toWorld},${nextStageId});__HSL__.stepTicks(48);drawGame(performance.now());return __HSL__.getState().cutscene})()`);
    assert(state.title && state.subtitle?.includes("Speed"), `World ${fromWorld} to ${toWorld} transition did not name Speed`);
    assert.equal(state.fromWorld, fromWorld);
    assert.equal(state.toWorld, toWorld);
    await saveCanvas(`transition-${fromWorld}-${toWorld}`);
    transitions.push({fromWorld,toWorld,title:state.title,subtitle:state.subtitle,frame:state.frame});
  }

  const spriteAtlas = await game(`(()=>{const original=ctx,c=document.createElement("canvas");c.width=1100;c.height=90;ctx=c.getContext("2d");ctx.fillStyle="#1A2430";ctx.fillRect(0,0,c.width,c.height);const states=["idle","accelerate","run","brake","jump","fall","land","dash","airdash","slam","hurt"];states.forEach((state,i)=>{drawLynxSprite(8+i*49,10,{frame:20,dir:1,state,speed:5,stridePhase:1.4});drawLynxSprite(8+i*49,52,{frame:20,dir:-1,state,speed:5,stridePhase:1.4})});ctx=original;return c.toDataURL("image/png")})()`);
  assert(spriteAtlas.startsWith("data:image/png;base64,"));
  const spritePath = join(snapshots, "speed-state-atlas.png");
  await writeFile(spritePath, Buffer.from(spriteAtlas.split(",")[1], "base64"));

  // Reduced-motion preference removes hops and arm/run oscillation while retaining
  // the readable static cheer and flee poses.
  await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await game("(()=>{__HSL__.loadStage(13);lynx.x=400;lynx.y=lynx.ground-lynx.height;lynx.vx=0;lynx.dy=0;for(const c of nightfallCrowds){c.reactionState='idle';c.reactionTimer=0;c.reactionDelay=0;c.cooldown=0;c.reactionTotal=0;c.followTimer=0;c.armed=true;c.reactedToSpeed=false;c.speedReactionDone=false}for(let i=0;i<12;i++){__HSL__.stepTicks(1);drawGame(performance.now()+i*16)}return true})()");
  const reduced = await game("__HSL__.getState().nightfall");
  assert.equal(reduced.reducedMotion, true);
  assert(reduced.reactionStates.cheer > 0, "Reduced motion should preserve a readable static cheer");
  await saveCanvas("6-1-reduced-motion");
  await call("Emulation.setEmulatedMedia", { features: [] });

  const frameCost = await game("(()=>{const rows=[];for(const stageId of [9,13,14,15,16]){__HSL__.loadStage(stageId);__HSL__.setHealth(9999);__HSL__.setKeys({ArrowLeft:false,ArrowRight:false,KeyZ:false,KeyX:false,KeyC:false});lynx.x=1200;lynx.y=lynx.ground-lynx.height;lynx.dy=0;lynx.vx=0;cameraX=700;if(stageId===16)chaseMech.x=-5000;const start=performance.now(),ticks=180;for(let i=0;i<ticks;i++)__HSL__.stepTicks(1);const elapsed=performance.now()-start;rows.push({stage:getStage(stageId).code,ticks,totalMs:+elapsed.toFixed(2),avgTickMs:+(elapsed/ticks).toFixed(4),budgetMs:1000/60})}return rows})()");
  assert(frameCost.every(row => row.avgTickMs < row.budgetMs), `Nightfall/world visuals exceeded the fixed-tick frame budget in headless Chromium: ${JSON.stringify(frameCost)}`);

  const isolation = await evaluate(`(()=>{const f=document.querySelector(${JSON.stringify(frameSelector)});return {parentSave:localStorage.getItem("hsl_savegame"),parentScores:localStorage.getItem("hsl_scores"),parentBlocked:window.__visualBlockedWrites||[],frameSave:f?.contentWindow?.localStorage.getItem("hsl_savegame"),frameScores:f?.contentWindow?.localStorage.getItem("hsl_scores"),frameBlocked:f?.contentWindow?.__visualBlockedWrites||[]}})()`);
  assert.equal(isolation.parentSave, null);
  assert.equal(isolation.parentScores, null);
  assert.equal(isolation.frameSave, null);
  assert.equal(isolation.frameScores, null);
  assert.deepEqual(isolation.parentBlocked, []);
  assert.deepEqual(isolation.frameBlocked, []);
  assert.deepEqual(blockedScoreRequests, []);
  assert.deepEqual(errors, []);

  console.log(JSON.stringify({
    preview: base,
    browser: "disposable Chromium profile; score endpoints blocked; campaign/score storage writes fail closed",
      egyptIndividualShortcuts: egyptShortcuts,
    nightfallActs: acts,
    earlierWorldVisuals: comparisons,
    worldTransitions: transitions,
    speedStates: { states: ["idle","accelerate","run","brake","jump","fall","land","dash","airdash","slam","hurt"], directions: ["right","left"], snapshot: spritePath },
    reducedMotion: { honored: reduced.reducedMotion, cheerState: reduced.reactionStates.cheer },
    fixedTickRenderCost: frameCost,
    isolatedStorage: isolation,
    blockedScoreRequests,
    browserErrors: errors.length,
    screenshots: snapshots,
  }, null, 2));
} finally {
  socket?.close();
  chrome.kill("SIGTERM");
  await new Promise(resolve => setTimeout(resolve, 250));
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
