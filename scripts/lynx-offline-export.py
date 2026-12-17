import argparse
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

parser=argparse.ArgumentParser(description="Export High Speed Lynx as a playable offline game.")
parser.add_argument("output",nargs="?",default="dist/lynx-offline")
parser.add_argument("--html-name",default="High Speed Lynx.html",help="Keep a previous offline filename to preserve file-local saves.")
args=parser.parse_args()
if Path(args.html_name).name!=args.html_name or not args.html_name.endswith(".html"):
    parser.error("--html-name must be a plain HTML filename")
out=Path(args.output).resolve()
out.mkdir(parents=True,exist_ok=True)
src=Path(__file__).resolve().parent.parent/"artifacts/high-speed-lynx/public"
game=(src/"game.html").read_text()
for name in ("route-scenery.js","campaign-art.js","enemy-sprites.js","campaign-roster.js","campaign-rewards.js","campaign-saves.js","greek-art.js","greece-world.js","campaign-story.js","campaign-inventory.js","campaign-super-star.js"):
    code=(src/name).read_text()
    tag=f'<script src="{name}"></script>'
    assert game.count(tag)==1 and "</script>" not in code
    game=game.replace(tag,"<script>\n"+code+"\n</script>")
game=game.replace("<title>Playing - High Speed Lynx</title>","<title>High Speed Lynx</title>")
game=game.replace("const SAVE_KEY = 'hsl_savegame';","const SAVE_KEY = 'hsl_codex_local_campaign_v1';")
game=game.replace('const HSL_REWARD_KEY="hsl_codex_rewards_v1";','const HSL_REWARD_KEY="hsl_codex_local_rewards_v1";')
game=game.replace("function fetchLeaderboard() {","function fetchLeaderboard() { return;",1)
game=game.replace("function saveScore(score) {","function saveScore(score) { return false;",1)
game=game.replace('<a href="/" target="_top" class="back-btn">RETURN TO MENU</a>', '<p class="offline-controls"><strong>← → / A D</strong> Move · <strong>Space</strong> Jump · <strong>Z</strong> Dash · <strong>↑</strong> Climb · <strong>E</strong> Pick up · <strong>Q</strong> Super Star · <strong>M</strong> Magnet · <strong>P</strong> Pause</p>')
game=game.replace('</style>', '''</style>
<style>
:root{color-scheme:dark}
*{box-sizing:border-box}
body{min-height:100vh;margin:0;padding:14px 12px max(92px,env(safe-area-inset-bottom));background:radial-gradient(ellipse at top,#263f59,#142139 50%,#0b1424);color:#ecf4ff;font-family:system-ui,sans-serif;text-align:center}
h1{margin:11px 0 16px;color:#f5e5c5;font:900 clamp(27px,5vw,45px)/1 system-ui;letter-spacing:-.035em;text-shadow:0 2px 1px #202a44}
#gameCanvas{display:block;width:min(100%,1080px);height:auto;aspect-ratio:2/1;margin:0 auto;border:1px solid #637b98;border-radius:8px;box-shadow:0 12px 27px #091424a8}
.offline-controls{font-size:12px;color:#bfd5eb;margin:0 auto 4px}
#gameActionBar{position:static;max-width:none;margin:12px auto 0;justify-content:center}
#gameActionBar button{color:#e2edfe;border:1px solid #778da8;background:#243b58;text-shadow:none;box-shadow:none;min-height:36px}
#gameStatus{top:auto;bottom:60px;right:7px;max-width:min(90vw,390px)}
#playtestMenuButton,#playtestPanel{display:none!important}
#campaignShopButton{position:static;display:inline-block;margin-top:11px;color:#19253e;background:#f5cd88}
#campaignShopButton[hidden]{display:none}
#touchControls{left:50%;right:auto;width:min(100vw,870px);transform:translateX(-50%);bottom:max(10px,env(safe-area-inset-bottom))}
#touchControls .tc-btn{border-color:#6b89aa;color:#ebf6ff;background:#233b59ed}
body:fullscreen,body.fit-window{padding:0}
body:fullscreen #gameCanvas,body.fit-window #gameCanvas{width:min(100vw,200vh);max-width:100%}
body:fullscreen .offline-controls,body.fit-window .offline-controls{display:none}
@media(max-width:580px){h1{margin-top:0}.offline-controls{font-size:11px}#gameActionBar{margin-top:9px}}
</style>''',1)
if "window.__HSL__" in game:
    i=game.index("window.__HSL__")
    j=game.index("</script>",i)
    game=game[:i]+game[j:]
assert "<script src=" not in game and "Practice any act" not in game
name=args.html_name
(out/name).write_text(game)
instructions="""HIGH SPEED LYNX

Extract the ZIP, then open High Speed Lynx.html in Chrome or Edge. The story
starts automatically. If this copy has a save, opening it again resumes from the
last entered act or checkpoint in your active save file.
Choose Save Files > New Game on an empty file to start at Act 1.1 without
losing your current run. The previous single save is Save 1. Each file keeps
its own act, checkpoints, abilities, run coins, and difficulty. The replay shop
and banked coins are shared. Pause > Restart Campaign replaces only the active file.
To update, extract this ZIP over your previous copy,
keeping the same folder and browser. Save Files lets you choose a run, not an act.

Arrow keys or A/D move. Space jumps (tap for a short hop). Z dashes after 10
coins. Up climbs. X and C become available as you earn their abilities. P pauses;
checkpoints save automatically, or use Save Game from the pause menu. F toggles
fullscreen. Touch controls appear
on mobile. The Act Clear screen advances on its own or when you press Space.

Ancient Greece (World 4) sits between Neon City and Egypt. An older save
already past Greece keeps its exact place; start a new save to run all 21 acts.

Press E near a power-up to store it. Use Q for Super Star or M for Magnet
(or use the buttons). A Super Star lasts 8 seconds and defeats foes and bosses
on contact. Scripted escapes still play out. Advance captions with Space or tap;
Esc skips them. During a caption the fight is paused.

Amber shields block head-on ground dashes. Jump, hit from behind, or wait
for the guard to open. Red hearts are scarce and restore one HP.

Look for gold-edged Speed Routes in every act. They are optional: follow the
coins up to run faster, or stay on the regular path below.

Clear Normal to bank your run coins and open the Replay shop. When equipped,
the ray blaster uses G or the touch ray button. Browser saves and rewards belong
to this browser and game file location. No website, internet, or remote
leaderboard is required.
"""
instructions=instructions.replace("High Speed Lynx.html",name)
with ZipFile(out/"High Speed Lynx.zip","w",ZIP_DEFLATED) as z:
    z.writestr(name,game)
    z.writestr("Start here.txt",instructions)
with ZipFile(out/"High Speed Lynx.zip") as z:
    assert z.testzip() is None
print(out/"High Speed Lynx.zip")
