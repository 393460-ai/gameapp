from pathlib import Path
import argparse
from zipfile import ZipFile,ZIP_DEFLATED
parser=argparse.ArgumentParser(description='Export the offline Lynx campaign without leaderboard network access.')
parser.add_argument('output',nargs='?',default='dist/lynx-offline')
d=Path(parser.parse_args().output).resolve()
d.mkdir(parents=True,exist_ok=True)
src=Path(__file__).resolve().parent.parent/'artifacts/high-speed-lynx/public'
s=(src/'game.html').read_text()
for name in ('route-scenery.js','campaign-art.js','campaign-roster.js','campaign-rewards.js'):
 t=(src/name).read_text()
 assert '</script>' not in t
 s=s.replace(f'<script src="{name}"></script>', '<script>\n'+t+'\n</script>')
s=s.replace('<title>Playing - High Speed Lynx</title>','<title>High Speed Lynx | Codex campaign preview</title>')
s=s.replace('</style>','''</style>
<style>
:root{color-scheme:dark;font:15px system-ui,sans-serif}
*{box-sizing:border-box}
body{min-height:100vh;margin:0;padding:clamp(13px,3vw,28px) 12px 120px;background:radial-gradient(ellipse at top,#24415c,#101c31 55%,#091324);color:#dfedff;text-align:left}
.local{width:min(100%,1050px);margin:auto}
.local h1{margin:2px 0 11px;font:900 clamp(29px,5vw,51px)/1 system-ui;color:#f0f7ff;text-shadow:none}
.local header p{margin:0;color:#ffce87;font-weight:800;text-transform:uppercase;letter-spacing:.13em;font-size:10px}
.local .controls,.local .jump{gap:7px;align-items:center;display:flex;flex-wrap:wrap;border:1px solid #405e7c;border-bottom:0;background:#162941;padding:8px 9px}
.local .controls{border-radius:12px 12px 0 0}
.local .controls button,.local .jump button,#campaignShopButton,#gameActionBar button{cursor:pointer;font:750 12px system-ui,sans-serif;background:#233c59;color:#e2efff;border:1px solid #5d7993;border-radius:7px;padding:7px 9px;min-height:32px}
.local .controls button.primary{background:#ffcd85;color:#18253a;border-color:#ffdcad}
.local .controls button:focus-visible,.local .jump button:focus-visible{outline:2px solid #ffcd85}
.local .jump label{font-weight:800;color:#abc2d9;font-size:11px}
.local select{color:#e7f0fb;background:#1c3049;border:1px solid #6584a1;border-radius:6px;padding:6px;max-width:100%;font:700 12px system-ui}
.local #gameCanvas{display:block;max-width:100%;width:100%;height:auto;aspect-ratio:2/1;border-radius:0;border:1px solid #405e7c;box-shadow:none}
.local .foot{padding:9px 10px;border:1px solid #405e7c;border-top:0;border-radius:0 0 12px 12px;background:#14253a;color:#bacfe6;font-size:12px;display:flex;gap:7px 14px;flex-wrap:wrap;justify-content:space-between}
#campaignShopButton,#gameActionBar{position:static;max-width:none;display:contents}
#campaignShopButton:not([hidden]){display:inline-block} #campaignShopButton[hidden],#gameActionBar button[hidden]{display:none!important}
#gameStatus{top:auto;bottom:68px;right:8px;max-width:min(90vw,320px)}
#touchControls{bottom:max(11px,env(safe-area-inset-bottom));left:50%;right:auto;width:min(100vw,900px);transform:translateX(-50%)}
#touchControls .tc-btn{color:#f1f8ff;border-color:#6d91ad;background:#2a405ce8}
body:fullscreen .local,body.fit-window .local{width:100%;max-width:none}
body:fullscreen .local header,body:fullscreen .local .jump,body:fullscreen .local .controls,body:fullscreen .local .foot,
body.fit-window .local header,body.fit-window .local .jump,body.fit-window .local .controls,body.fit-window .local .foot{display:none}
body:fullscreen .local #gameCanvas,body.fit-window .local #gameCanvas{margin:auto;width:min(100vw,200vh)}
@media(max-width:610px){.local .controls,.local .jump{gap:4px;padding:6px}.local .controls button,.local .jump button,#gameActionBar button,#campaignShopButton{min-height:31px;font-size:11px;padding:4px 6px}}
</style>''',1)
s=s.replace('<h1>High Speed Lynx</h1>\n<canvas id="gameCanvas" width="800" height="400"></canvas>\n<br>\n<a href="/" target="_top" class="back-btn">RETURN TO MENU</a>', '''<main class="local">
<header><p>Codex rebuild / Offline preview</p><h1>High Speed Lynx</h1></header>
<div class="controls" id="localControls">
 <button class="primary" id="localNew" type="button">New campaign</button>
 <button id="localContinue" type="button">Continue save</button>
 <button id="localTitle" type="button">Title menu</button>
</div>
<div class="jump"><label for="localAct">Practice any act</label><select id="localAct"></select><button id="localPractice" type="button">Start practice</button></div>
<canvas id="gameCanvas" width="800" height="400" tabindex="0" aria-label="High Speed Lynx game"></canvas>
<div class="foot"><span><strong>← →</strong> Move · <strong>Space</strong> Jump · <strong>Z</strong> Dash · <strong>↑</strong> Climb · <strong>P</strong> Pause · <strong>F</strong> Fullscreen</span><span id="localStatus">Campaign · Offline</span></div>
</main>''')
assert 'localControls' in s
s=s.replace('const playtestAvailable = devPreviewHost && new URLSearchParams(location.search).get("playtest") === "1";','const playtestAvailable = true;')
s=s.replace("const SAVE_KEY = 'hsl_savegame';","const SAVE_KEY = 'hsl_codex_local_campaign_v1';")
s=s.replace('const HSL_REWARD_KEY="hsl_codex_rewards_v1";','const HSL_REWARD_KEY="hsl_codex_local_rewards_v1";')
s=s.replace("    fetch('/api/scores","    offlineScore('/api/scores")
# Keep practice, campaign, and rewards isolated. No network from local files.
script='''
function offlineScore(){return Promise.resolve({ok:true,json:async()=>[]});}
const ctl=document.getElementById("localControls"), sel=document.getElementById("localAct");
ctl.append(document.getElementById("gameActionBar"),document.getElementById("campaignShopButton"));
for(const st of STAGES){
 const o=document.createElement("option");o.value=st.id;o.textContent=st.code+" · "+st.name;sel.append(o);
}
function localMenu(){
 practiceMode=false;practiceRun=null;stopMusic();resetAll();savedGame=loadGame();gameState="start";
 document.getElementById("playtestPanel").hidden=true;
 localUi();
}
function localFocus(){canvas.focus({preventScroll:true});}
document.getElementById("localTitle").addEventListener("click",()=>{localMenu();localFocus();});
document.getElementById("localNew").addEventListener("click",()=>{
 if(localStorage.getItem(SAVE_KEY)&&!window.confirm("Start over? The next campaign save will replace your current offline run."))return;
 localMenu();difficulty="normal";handleSpaceAction();localFocus();
});
document.getElementById("localContinue").addEventListener("click",()=>{practiceMode=false;practiceRun=null;continueFromSave();localFocus();});
document.getElementById("localPractice").addEventListener("click",()=>{
 const n=Number(sel.value);
 startPracticeRun(n,n,getStage(n).name);
 lynx.dashUnlocked=n>=4;lynx.airDashUnlocked=n>=11;lynx.groundSlamUnlocked=n>=13;
 localFocus();
});
let localUiKey="";
function localUi(){
 const st=getStage(currentLevel), key=gameState+"|"+currentLevel+"|"+practiceMode+"|"+checkpoint.active;
 if(localUiKey===key)return;localUiKey=key;
 const label=gameState==="start"?"Campaign · Offline":(practiceMode?"Practice · ":"Campaign · ")+st.code+" "+st.name;
 document.getElementById("localStatus").textContent=label;
 const c=document.getElementById("localContinue");
 c.disabled=!loadGame()||!(gameState==="start"||gameState==="gameover");
}
localUi();
'''
s=s.replace('function drawGame(timestamp) {','function drawGame(timestamp) {\n    if(typeof localUi==="function")localUi();',1)
s=s.replace('function fetchLeaderboard() {','function fetchLeaderboard() {\n    if(location.protocol==="file:")return;',1)
s=s.replace('function saveScore(score) {','function saveScore(score) {\n    if(location.protocol==="file:")return;',1)
s=s.replace('startStage < 10','startStage < 1')
# Remove built-in developer test hooks from the distributed file (the game source retains its existing test harness).
if 'window.__HSL__' in s:
 i=s.index('window.__HSL__');j=s.index('</script>',i);s=s[:i]+s[j:]
s=s.replace('</script>\n</body>',script+'\n</script>\n</body>')
assert 'localUi();' in s and 'startStage < 10' not in s and '<script src=' not in s
name='High Speed Lynx - Full Codex Campaign.html'
(d/name).write_text(s)
out=d/'High Speed Lynx - 16 Act Codex Campaign.zip'
readme="""HIGH SPEED LYNX / CODEX CAMPAIGN / OFFLINE PREVIEW

Extract the ZIP, then open "High Speed Lynx - Full Codex Campaign.html" in Chrome or Edge.
Choose New campaign to play the full 16-act route, or use Practice any act to jump
straight to Desert, Mountain, the City, Egypt or Nightfall. Practice does not
save your progress, record scores, or unlock the Replay shop.

Arrow keys or A/D move, Space jumps (tap for a short hop), Z dashes, Up climbs,
P pauses and F opens fullscreen. Air Dash (X) and Ground Slam (C) unlock
throughout the campaign. Mobile uses the on-screen controls.

Save and Continue work in the same browser/file location when local storage is available.
Normal completion banks your run coins and unlocks the Replay shop. The ray blaster
is an optional replay item. Press G or use the touch control when equipped.

This preview does not contact the leaderboard or a website. No installation,
web server, or internet connection is required. It has not been published.
"""
with ZipFile(out,'w',ZIP_DEFLATED) as z:z.writestr(name,s);z.writestr('Start here.txt',readme)
with ZipFile(out) as z:assert z.testzip() is None
print(name,len(s),out)
