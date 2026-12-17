// Real Chromium Preview flow checks for Save Game, fullscreen, Controls, and isolated practice.
// Usage: node scripts/lynx-save-fullscreen-playtest-test.mjs [http://127.0.0.1:80]
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const base = process.argv[2] || "http://127.0.0.1:80";
const profile = await mkdtemp(join(tmpdir(), "lynx-feature-test-"));
const chrome = spawn(process.env.CHROME_BIN || "/repl/tools/bin/chromium", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--window-size=1360,1000", "about:blank",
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
  const target = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method:"PUT" }).then(r=>r.json());
  socket = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const errors = [];
  const scoreWrites = [];
  socket.addEventListener("message", event => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails);
    if (msg.method === "Network.requestWillBeSent") {
      const r = msg.params.request;
      if (msg.params.request.url.includes("/api/scores") && r.method !== "GET") scoreWrites.push({ url:msg.params.request.url, method:r.method });
    }
    if (pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? p.reject(Error(msg.error.message)) : p.resolve(msg.result);
    }
  });
  await new Promise((resolve,reject)=>{
    socket.addEventListener("open",resolve,{once:true});
    socket.addEventListener("error",reject,{once:true});
  });
  const call = (method, params={}) => new Promise((resolve,reject)=>{
    const n=++id; pending.set(n,{resolve,reject});
    socket.send(JSON.stringify({id:n,method,params}));
  });
  const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
  const evaluate = async expression => {
    const result=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  const waitFor = async (expression, label, timeout=12000) => {
    const until=Date.now()+timeout;
    while(Date.now()<until){
      try { const value=await evaluate(expression); if(value) return value; } catch {}
      await wait(100);
    }
    throw Error(`Timed out waiting for ${label}`);
  };
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Network.enable");
  await call("Page.navigate",{url:base});
  await waitFor("Boolean(document.querySelector('#pn'))","main menu");

  const clickPoint = async (x,y) => {
    await call("Input.dispatchMouseEvent",{type:"mouseMoved",x,y});
    await call("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});
    await call("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});
  };
  const parentRect = async selector => evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}})()`);
  const childRect = async selector => evaluate(`(()=>{const f=document.querySelector('[data-testid="iframe-game"]');if(!f)return null;const d=f.contentDocument,e=d.querySelector(${JSON.stringify(selector)});if(!e)return null;const fr=f.getBoundingClientRect(),r=e.getBoundingClientRect();return{x:fr.x+r.x+r.width/2,y:fr.y+r.y+r.height/2,w:r.width,h:r.height}})()`);
  const clickParent = async selector => {
    const r=await parentRect(selector); assert(r,`Missing parent element ${selector}`);
    await clickPoint(r.x,r.y); await wait(180);
  };
  const clickGame = async selector => {
    const r=await childRect(selector); assert(r,`Missing game element ${selector}`);
    await clickPoint(r.x,r.y); await wait(180);
  };
  const game = expression => evaluate(`(()=>{const f=document.querySelector('[data-testid="iframe-game"]');return f?.contentWindow?.__HSL__ ? f.contentWindow.eval(${JSON.stringify(expression)}) : null})()`);
  const press = async (code,key) => {
    await call("Input.dispatchKeyEvent",{type:"keyDown",code,key,keyCode:code==="Space"?32:code==="Escape"?27:0,windowsVirtualKeyCode:code==="Space"?32:code==="Escape"?27:0});
    await call("Input.dispatchKeyEvent",{type:"keyUp",code,key,keyCode:code==="Space"?32:code==="Escape"?27:0,windowsVirtualKeyCode:code==="Space"?32:code==="Escape"?27:0});
    await wait(250);
  };
  const typeText = async text => {
    await call("Input.dispatchKeyEvent",{type:"keyDown",key:"a",code:"KeyA",modifiers:2,windowsVirtualKeyCode:65});
    await call("Input.dispatchKeyEvent",{type:"keyUp",key:"a",code:"KeyA",modifiers:2,windowsVirtualKeyCode:65});
    await call("Input.insertText",{text});
  };
  const clickGameCanvas = async (x,y) => {
    const r=await evaluate(`(()=>{const f=document.querySelector('[data-testid="iframe-game"]'),c=f?.contentDocument.querySelector('#gameCanvas');if(!c)return null;const fr=f.getBoundingClientRect(),cr=c.getBoundingClientRect();return{x:fr.x+cr.x+${x}/800*cr.width,y:fr.y+cr.y+${y}/400*cr.height}})()`);
    assert(r,"Game canvas not found"); await clickPoint(r.x,r.y); await wait(250);
  };
  const waitGame = async () => waitFor("Boolean(document.querySelector('[data-testid=\"iframe-game\"]')?.contentWindow?.__HSL__)","game engine");

  // Controls tab and actual menu fullscreen are tested with physical browser input.
  await clickParent('button[role="tab"][aria-selected="false"]');
  const controlsVisible = await evaluate("document.querySelector('#controls-title')?.textContent === 'Controls' && document.body.innerText.includes('Ground Slam') && document.body.innerText.includes('Save Game')");
  assert(controlsVisible,"Complete Controls tab did not render");
  await clickParent('button[role="tab"][aria-selected="false"]');
  const playtestDefault = await evaluate("Boolean(document.querySelector('input[type=checkbox]') && !document.querySelector('input[type=checkbox]').checked)");
  assert(playtestDefault,"Development Playtest toggle was not off by default");

  const menuFullscreen = await parentRect('button[aria-label="Enter fullscreen"]');
  assert(menuFullscreen,"Main menu fullscreen button missing");
  await clickPoint(menuFullscreen.x,menuFullscreen.y); await wait(350);
  const menuEntered = await evaluate("Boolean(document.fullscreenElement)");
  let menuFallback = false;
  if (menuEntered) {
    await clickParent('button[aria-label="Exit fullscreen"]');
  } else {
    menuFallback = await evaluate("document.body.innerText.includes('fullscreen is unavailable')");
    assert(menuFallback,"Main-menu fullscreen neither entered nor showed a truthful fallback");
  }
  const menuExited = !await evaluate("Boolean(document.fullscreenElement)");
  assert(menuExited,"Main-menu fullscreen did not exit after the second user click");

  // Normal campaign: use the UI to start, activate a checkpoint, save, reload, and Continue.
  await clickParent("#pn");
  await typeText("BrowserQA");
  await clickParent('[data-testid="button-start"]');
  await waitGame();
  const normalMode = await game("({state:__HSL__.getState().gameState,practice:__HSL__.getPracticeState()})");
  assert.equal(normalMode.state,"start");
  assert.equal(normalMode.practice.enabled,false);
  await evaluate(`document.querySelector('[data-testid="iframe-game"]').contentWindow.focus()`);
  await press("Space"," ");
  await wait(2400);
  await game("(()=>{__HSL__.setHealth(30);__HSL__.setLynxPos(2800,340,0,true);__HSL__.stepTicks(1);return true})()");
  const checkpointState=await game("__HSL__.getState().checkpoint");
  assert(checkpointState?.active,"Test checkpoint was not activated");
  await clickGame("#saveGameButton");
  const saved=await evaluate("JSON.parse(localStorage.getItem('hsl_savegame')||'null')");
  assert(saved,"Save Game did not write a campaign save");
  assert.equal(saved.currentLevel,1);
  assert.equal(saved.checkpointResume.active,true);
  assert.equal(saved.checkpointResume.x,2800);
  const successText=await evaluate("document.querySelector('[data-testid=\"iframe-game\"]')?.contentDocument.querySelector('#gameStatus')?.textContent || ''");
  assert(successText.includes("Act 1.1") && successText.includes("checkpoint at 2,800") && successText.includes("exact midair position is not saved"),`Save confirmation did not state the resume act/checkpoint: ${successText}`);
  const savedString=await evaluate("localStorage.getItem('hsl_savegame')");
  const sentinelScores=JSON.stringify([{playerName:"PRACTICE_SENTINEL",score:123,timestamp:"test"}]);
  await evaluate(`localStorage.setItem('hsl_scores',${JSON.stringify(sentinelScores)})`);

  await call("Page.reload");
  await waitGame();
  await waitFor("document.querySelector('[data-testid=\"iframe-game\"]')?.contentWindow?.__HSL__?.getState()?.gameState === 'start'","game title after reload");
  assert.equal(await game("__HSL__.getState().gameState"),"start");
  await clickGameCanvas(400,339); // Visible Continue slot on the in-game title screen.
  await wait(500);
  const continued=await game("({state:__HSL__.getState().gameState,stage:__HSL__.getState().currentLevel,x:__HSL__.getState().lynx.x,score:__HSL__.getState().lynx.score,checkpoint:__HSL__.getState().checkpoint.active})");
  assert.equal(continued.state,"intro");
  assert.equal(continued.stage,1);
  assert.equal(continued.x,2800);
  assert.equal(continued.checkpoint,true);

  // Storage denial produces an error instead of a false success.
  await game("(()=>{__HSL__.stepTicks(140);return true})()");
  await evaluate(`(()=>{const w=document.querySelector('[data-testid="iframe-game"]').contentWindow;w.__originalSetItem=w.Storage.prototype.setItem;w.Storage.prototype.setItem=function(k,v){if(k==='hsl_savegame')throw new Error('blocked by test');return w.__originalSetItem.call(this,k,v)}})()`);
  await clickGame("#saveGameButton");
  const failureText=await evaluate("document.querySelector('[data-testid=\"iframe-game\"]')?.contentDocument.querySelector('#gameStatus')?.textContent || ''");
  assert(failureText.includes("Save failed") && failureText.includes("not saved"),"Storage failure did not show a truthful failure");
  await evaluate(`(()=>{const w=document.querySelector('[data-testid="iframe-game"]').contentWindow;w.Storage.prototype.setItem=w.__originalSetItem;delete w.__originalSetItem})()`);
  assert.equal(await evaluate("localStorage.getItem('hsl_savegame')"),savedString,"Failed save changed the previous save");

  // Fullscreen from inside the iframe: real click gesture, then visible exit or honest fallback.
  await clickGame("#fullscreenGameButton");
  await wait(500);
  let childFs=await evaluate("Boolean(document.querySelector('[data-testid=\"iframe-game\"]').contentDocument.fullscreenElement)");
  let childFallback=await evaluate("document.querySelector('[data-testid=\"iframe-game\"]').contentDocument.body.classList.contains('fit-window') || document.body.innerText.includes('Fit-to-window is active')");
  assert(childFs||childFallback,"In-game fullscreen neither entered nor reported the fit-to-window fallback");
  if(childFs) await clickGame("#fullscreenGameButton");
  else await clickGame("#fullscreenGameButton");
  await wait(400);
  const childExitState=await evaluate("(()=>{const d=document.querySelector('[data-testid=\"iframe-game\"]').contentDocument;return {fullscreen:Boolean(d.fullscreenElement),fitWindow:d.body.classList.contains('fit-window')}})()");
  const childExited=!childExitState.fullscreen&&!childExitState.fitWindow;
  assert(childExited,"In-game fullscreen or fit-to-window did not exit after the second user click");
  if(await evaluate("Boolean(document.fullscreenElement)")) {
    await call("Runtime.evaluate",{expression:"document.exitFullscreen()",awaitPromise:true});
    await wait(300);
  }

  // Fullscreen on the surrounding Replit Play surface.
  const parentFsButton=await parentRect('button[aria-label="Enter fullscreen"]');
  assert(parentFsButton,"Play page fullscreen button missing");
  await clickPoint(parentFsButton.x,parentFsButton.y); await wait(450);
  const parentEntered=await evaluate("document.fullscreenElement?.id === 'playSurface'");
  const parentFit=await evaluate("document.body.innerText.includes('Fit-to-window mode preserves') || document.querySelector('#playSurface')?.classList.contains('fixed')");
  const parentFsDebug=await evaluate("({active:Boolean(document.fullscreenElement),id:document.fullscreenElement?.id,tag:document.fullscreenElement?.tagName,message:document.body.innerText.slice(-350),rootClass:document.querySelector('#playSurface')?.className})");
  assert(parentEntered||parentFit,`Play page fullscreen neither entered nor showed the fit-to-window fallback: ${JSON.stringify({parentEntered,parentFit,parentFsDebug})}`);
  if(parentEntered) {
    await clickParent('button[aria-label="Exit fullscreen"]');
  } else {
    const exit=await parentRect('button[aria-label="Exit fit-to-window"]');
    if(exit) await clickPoint(exit.x,exit.y);
  }
  await wait(350);
  await wait(250);
  const parentExitState=await evaluate("({fullscreen:Boolean(document.fullscreenElement),fit:document.querySelector('#playSurface')?.classList.contains('fixed')||document.body.innerText.includes('Fit-to-window mode preserves')})");
  const parentExited=!parentExitState.fullscreen&&!parentExitState.fit;
  assert(parentExited,`Play-page fullscreen or fit-to-window did not exit: ${JSON.stringify(parentExitState)}`);
  if(await evaluate("Boolean(document.fullscreenElement)")) await call("Runtime.evaluate",{expression:"document.exitFullscreen()",awaitPromise:true});

  // Explicitly enable dev-only Playtest; each world run is an isolated in-memory session.
  await clickParent('[data-testid="link-back-menu"]');
  await waitFor("Boolean(document.querySelector('#pn'))","return to main menu");
  await clickParent('input[type="checkbox"]');
  await clickParent('[data-testid="button-start"]');
  await waitGame();
  const playtestUrl=await evaluate("document.querySelector('[data-testid=\"iframe-game\"]').src");
  assert(playtestUrl.includes("playtest=1"),"Explicit development toggle did not enable the Playtest menu");
  assert(await evaluate("!document.querySelector('[data-testid=\"iframe-game\"]').contentDocument.querySelector('#playtestMenuButton').hidden"),"Development Playtest menu button is hidden after opt-in");
  const campaignBeforePractice=await evaluate("localStorage.getItem('hsl_savegame')");
  const scoresBeforePractice=await evaluate("localStorage.getItem('hsl_scores')");

  await clickGame("#playtestMenuButton");
  await clickGame('button[data-practice-start="10"][data-practice-end="12"]');
  await wait(400);
  const egypt=await game("({state:__HSL__.getState().gameState,stage:__HSL__.getState().currentLevel,practice:__HSL__.getPracticeState(),abilities:__HSL__.getState().abilities})");
  assert.equal(egypt.practice.active,true);
  assert.equal(egypt.stage,10);
  assert.equal(egypt.practice.run.endStage,12);
  assert.equal(egypt.abilities.dash,true,"Egypt starts with the campaign Dash ability already earned");
  assert.equal(egypt.abilities.airDash,false,"Egypt full run should earn Air Dash naturally in 5.1");
  assert.equal(egypt.abilities.groundSlam,false,"Egypt full run should earn Ground Slam only after the phoenix's second phase");
  const practiceNotice=await evaluate("document.querySelector('[data-testid=\"iframe-game\"]')?.contentDocument.querySelector('#gameStatus')?.textContent || ''");
  assert(egypt.practice.active && practiceNotice.includes("Practice run started") && practiceNotice.includes("Campaign saves and scores are disabled"),
    "Practice start did not expose its active no-save/no-score status");
  await game("(()=>{__HSL__.unlockAirDash();__HSL__.unlockGroundSlam();__HSL__.saveGame();return true})()");
  // The browser profile is disposable; compare its campaign and score data before and after practice.
  const practiceStorage=await evaluate("({save:localStorage.getItem('hsl_savegame'),scores:localStorage.getItem('hsl_scores')})");
  assert.equal(practiceStorage.save,campaignBeforePractice,"Egypt practice overwrote campaign save");
  assert.equal(practiceStorage.scores,scoresBeforePractice,"Egypt practice overwrote local score records");
  assert.equal(await game("__HSL__.getPracticeState().active"),true);

  await clickParent('[data-testid="link-back-menu"]');
  await waitFor("Boolean(document.querySelector('#pn'))","return to main menu from practice");
  await clickParent('input[type="checkbox"]');
  await clickParent('[data-testid="button-start"]');
  await waitGame();
  await clickGame("#playtestMenuButton");
  await clickGame('button[data-practice-start="13"][data-practice-end="16"]');
  const nightfall=await game("({stage:__HSL__.getState().currentLevel,practice:__HSL__.getPracticeState(),abilities:__HSL__.getState().abilities})");
  assert.equal(nightfall.practice.active,true);
  assert.equal(nightfall.stage,13);
  assert.equal(nightfall.practice.run.endStage,16);
  assert.equal(nightfall.abilities.airDash,true);
  assert.equal(nightfall.abilities.groundSlam,true);
  assert.equal(nightfall.abilities.dash,true);
  // Force the ordinary last-act exit check in the test tab, verifying practice cannot submit a real score.
  await game("(()=>{__HSL__.loadStage(16);__HSL__.setHealth(9999);__HSL__.setLynxPos(17860,310,0,true);__HSL__.setKeys({ArrowRight:true});__HSL__.stepTicks(12);__HSL__.setKeys({ArrowRight:false});return true})()");
  const practiceEnd=await game("({state:__HSL__.getState().gameState,practice:__HSL__.getPracticeState().active})");
  assert.equal(practiceEnd.state,"practicecomplete");
  assert.equal(practiceEnd.practice,true);
  assert.equal(await evaluate("localStorage.getItem('hsl_savegame')"),campaignBeforePractice,"Nightfall practice altered the campaign save");
  assert.equal(await evaluate("localStorage.getItem('hsl_scores')"),scoresBeforePractice,"Nightfall practice altered local scores");
  assert.equal(scoreWrites.length,0,JSON.stringify(scoreWrites));
  assert.equal(errors.length,0,JSON.stringify(errors));

  console.log(JSON.stringify({
    passed:[
      "Controls tab navigates and lists keyboard/touch actions",
      "Main-menu fullscreen entered/exited or showed truthful fallback",
      "Normal Save Game confirms act/checkpoint, reloads, and Continues at that checkpoint",
      "Storage denial shows failure and preserves the prior save",
      "Embedded-game and surrounding Play-page fullscreen entered/exited or used truthful fit-to-window fallback",
      "Dev Playtest is opt-in; Egypt 5.1–5.3 launches with only its naturally earned abilities",
      "Nightfall 6.1–6.4 launches with Dash, Air Dash, and Ground Slam",
      "Practice-stage completion guard cannot alter campaign saves/local scores or POST a leaderboard score"
    ],
    fullscreen:{mainMenu:{entered:menuEntered,fallback:menuFallback,exited:menuExited},embeddedGame:{entered:childFs,fallback:childFallback,exited:childExited},playPage:{entered:parentEntered,fitToWindowFallback:parentFit,exited:parentExited}},
    measurements:{egyptStage:egypt.stage,egyptEnd:egypt.practice.run.endStage,nightfallStage:nightfall.stage,nightfallEnd:nightfall.practice.run.endStage,continuedCheckpointX:continued.x},
    scoreWrites,
    uncaughtErrors:errors.length,
    playtestUrl
  },null,2));
} finally {
  socket?.close();
  chrome.kill("SIGTERM");
  await new Promise(resolve=>setTimeout(resolve,300));
  await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
