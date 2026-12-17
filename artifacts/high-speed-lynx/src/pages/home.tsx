import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { Play, Trophy, Info, Crown, Users, Flag, Maximize, Minimize, Keyboard, Smartphone, ShieldAlert } from "lucide-react";
import { useGetLeaderboardSummary, getGetLeaderboardSummaryQueryKey } from "@workspace/api-client-react";
import { Page, usePlayerName } from "@/components/shell";

export default function Home() {
  const [name, setName] = usePlayerName();
  const [tab, setTab] = useState<"menu" | "controls">(() => new URLSearchParams(window.location.search).get("tab") === "controls" ? "controls" : "menu");
  const [playtest, setPlaytest] = useState(false);
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [fullscreenMessage, setFullscreenMessage] = useState("");
  const [, nav] = useLocation();
  const { data, isLoading, isError, refetch } = useGetLeaderboardSummary({ query: { queryKey: getGetLeaderboardSummaryQueryKey(), refetchInterval: 15000 } });

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    const onKey = (event: KeyboardEvent) => {
      if ((event.code === "KeyF" || event.code === "F11") && !event.repeat) {
        event.preventDefault();
        void toggleFullscreen();
      }
    };
    document.addEventListener("fullscreenchange", update);
    window.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("fullscreenchange", update); window.removeEventListener("keydown", onKey); };
  }, [fullscreen]);

  const toggleFullscreen = async () => {
    setFullscreenMessage("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFullscreenMessage("Browser fullscreen is unavailable here. Use the browser's full-window control instead.");
    }
  };

  const start = (e: FormEvent) => {
    e.preventDefault();
    setName(name.trim()); nav(playtest && import.meta.env.DEV ? "/play?playtest=1" : "/play");
  };

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
        <div role="tablist" aria-label="Main menu sections" className="inline-flex rounded-xl border-2 border-secondary bg-card p-1">
          <button role="tab" aria-selected={tab === "menu"} onClick={() => { setTab("menu"); nav("/"); }}
            className={`px-5 py-2 rounded-lg font-arcade text-sm ${tab === "menu" ? "bg-secondary text-secondary-foreground" : "hover:bg-muted"}`}>Menu</button>
          <button role="tab" aria-selected={tab === "controls"} onClick={() => { setTab("controls"); nav("/?tab=controls"); }}
            className={`px-5 py-2 rounded-lg font-arcade text-sm ${tab === "controls" ? "bg-secondary text-secondary-foreground" : "hover:bg-muted"}`}>Controls</button>
        </div>
        <button type="button" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          className="chunky px-4 py-2.5 rounded-xl bg-secondary text-secondary-foreground font-bold flex items-center gap-2">
          {fullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          {fullscreen ? "Exit fullscreen" : "Fullscreen"}
        </button>
      </div>
      {fullscreenMessage && <p role="status" className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-sm">{fullscreenMessage}</p>}
      {tab === "controls" ? (
        <section aria-labelledby="controls-title" className="panel p-6 md:p-8">
          <p className="font-mono text-xs uppercase tracking-[.25em] text-primary font-bold">Field guide</p>
          <h1 id="controls-title" className="font-arcade text-3xl md:text-4xl mt-2">Controls</h1>
          <p className="mt-3 text-muted-foreground">Air Dash and Ground Slam stay locked until earned in the campaign. Buttons remain available on touch devices; locked moves do nothing until unlocked.</p>
          <div className="grid md:grid-cols-2 gap-6 mt-7">
            <ControlGroup icon={<Keyboard className="w-5 h-5" />} title="Keyboard">
              <ControlRow input="← / →" action="Move left / right" />
              <ControlRow input="↑ / ↓" action="Climb or use stage-specific movement" />
              <ControlRow input="Space" action="Jump; start, continue, or advance menus" />
              <ControlRow input="Z" action="Dash (after collecting 10 coins)" />
              <ControlRow input="X" action="Air Dash (earned in Egypt 5.1)" />
              <ControlRow input="C" action="Ground Slam (earned after the phoenix’s second phase in Egypt 5.3)" />
              <ControlRow input="Esc / P" action="Pause or resume" />
              <ControlRow input="↑ / ↓, Enter" action="Choose a pause-menu action" />
              <ControlRow input="R" action="Respawn at an activated checkpoint after game over" />
              <ControlRow input="S" action="Save the current act and checkpoint" />
              <ControlRow input="E" action="Store a nearby power-up" />
              <ControlRow input="Q / M" action="Use a stored Super Star / Magnet" />
              <ControlRow input="Space / Enter" action="Advance a story caption" />
              <ControlRow input="F" action="Toggle fullscreen" />
              <ControlRow input="Space / Enter / Esc" action="Skip a world-transition scene" />
            </ControlGroup>
            <ControlGroup icon={<Smartphone className="w-5 h-5" />} title="Touch">
              <ControlRow input="◀ / ▶" action="Move left / right" />
              <ControlRow input="⬆" action="Climb or stage-specific movement" />
              <ControlRow input="Jump" action="Jump; tap again to advance menus" />
              <ControlRow input="Dash" action="Dash (after collecting 10 coins)" />
              <ControlRow input="Air Dash ↗" action="Air Dash (earned in Egypt 5.1)" />
              <ControlRow input="Ground Slam ⬇" action="Ground Slam (earned after the phoenix’s second phase in Egypt 5.3)" />
              <ControlRow input="Pause" action="Open the pause menu" />
              <ControlRow input="Save Game" action="Save the current act and checkpoint" />
              <ControlRow input="Fullscreen" action="Toggle fullscreen or fit-to-window fallback" />
              <ControlRow input="Pick up / Super Star / Magnet" action="Store a nearby power-up or use one from your inventory" />
              <ControlRow input="Tap the scene" action="Advance a caption or skip a world transition" />
            </ControlGroup>
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <button onClick={() => { setTab("menu"); nav("/"); }} className="chunky px-5 py-3 rounded-xl bg-primary text-primary-foreground font-bold">Back to menu</button>
            <Link href="/play" className="chunky px-5 py-3 rounded-xl bg-accent text-accent-foreground font-bold">Play</Link>
          </div>
        </section>
      ) : (
      <section className="grid lg:grid-cols-[1.3fr_1fr] gap-10 items-center">
        <div>
          <p className="rise font-mono text-xs uppercase tracking-[.3em] text-primary font-bold">Insert coin <span className="blink">_</span></p>
          <h1 className="rise font-arcade text-6xl md:text-8xl leading-[.9] mt-3" style={{ animationDelay: ".08s" }}>
            High<br />Speed<br /><span className="text-primary [-webkit-text-stroke:2px_hsl(250_45%_14%)]">Lynx</span>
          </h1>
          <p className="rise mt-5 max-w-md text-lg" style={{ animationDelay: ".16s" }}>
            Sprint from the desert and alpine peaks through Neon City, Ancient Greece, Egypt, and Nightfall. Twenty-one acts across six worlds, ending with a desperate city escape.
          </p>
          <form onSubmit={start} className="rise mt-8 max-w-md" style={{ animationDelay: ".24s" }}>
            <label htmlFor="pn" className="font-mono text-xs uppercase tracking-wider">Leaderboard name (optional)</label>
            <div className="mt-2 flex flex-col sm:flex-row gap-3">
              <input id="pn" data-testid="input-player-name" maxLength={15} value={name}
                onChange={(e) => setName(e.target.value.slice(0, 15))}
                placeholder="GUEST"
                className="flex-1 h-14 px-4 rounded-xl bg-card border-[2.5px] border-secondary font-arcade text-xl uppercase outline-none focus:ring-4 focus:ring-primary/40 transition" />
              <button data-testid="button-start" className="chunky h-14 px-6 rounded-xl bg-primary text-primary-foreground font-arcade text-lg flex items-center justify-center gap-2">
                <Play className="w-5 h-5" fill="currentColor" /> Play
              </button>
            </div>
            <div className="mt-2 flex justify-between font-mono text-xs">
              <span className="text-muted-foreground">Leave blank to play as a guest.</span>
              <span className="text-muted-foreground">{name.length}/15</span>
            </div>
          </form>
          {import.meta.env.DEV && (
            <label className="rise mt-5 flex items-start gap-3 max-w-md rounded-xl border-2 border-dashed border-primary/60 bg-primary/5 p-4 cursor-pointer">
              <input type="checkbox" checked={playtest} onChange={e => setPlaytest(e.target.checked)} className="mt-1 accent-orange-500" />
              <span>
                <span className="flex items-center gap-2 font-bold"><ShieldAlert className="w-4 h-4 text-primary" /> Enable Playtest menu</span>
                <span className="block mt-1 font-mono text-xs text-muted-foreground">Development Preview only. Starts isolated practice runs; it never saves campaign progress or submits scores.</span>
              </span>
            </label>
          )}
          <div className="rise mt-6 flex flex-wrap gap-3" style={{ animationDelay: ".32s" }}>
            <Link href="/leaderboard" data-testid="link-leaderboard" className="chunky px-4 py-2.5 rounded-xl bg-accent text-accent-foreground font-bold flex items-center gap-2"><Trophy className="w-4 h-4" /> Leaderboard</Link>
            <Link href="/about" data-testid="link-about" className="chunky px-4 py-2.5 rounded-xl bg-card font-bold flex items-center gap-2"><Info className="w-4 h-4" /> About</Link>
            <button type="button" onClick={() => { setTab("controls"); nav("/?tab=controls"); }} className="chunky px-4 py-2.5 rounded-xl bg-card font-bold flex items-center gap-2"><Keyboard className="w-4 h-4" /> Controls</button>
          </div>
        </div>

        <aside className="rise panel p-6 rotate-[1.2deg]" style={{ animationDelay: ".4s" }}>
          <div className="flex items-center justify-between">
            <h2 className="font-arcade text-xl">Arcade Record</h2>
            <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase"><span className="w-2 h-2 rounded-full bg-accent animate-pulse" />Live</span>
          </div>
          {isLoading ? (
            <div className="mt-5 space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-lg bg-muted animate-pulse" />)}</div>
          ) : isError || !data ? (
            <div className="mt-5 text-sm">Couldn't reach the cabinet. <button data-testid="button-retry-summary" onClick={() => refetch()} className="underline font-bold text-primary">Retry</button></div>
          ) : (
            <div className="mt-5 space-y-3">
              <div className="rounded-xl bg-secondary text-secondary-foreground p-4">
                <p className="font-mono text-[10px] uppercase tracking-widest opacity-70 flex items-center gap-1"><Crown className="w-3 h-3" /> High score</p>
                <p className="font-arcade text-4xl text-primary" data-testid="text-top-score">{data.topScore.toLocaleString()}</p>
                <p className="font-mono text-sm" data-testid="text-top-player">{data.topPlayer ?? "Unclaimed — be first"}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Stat icon={<Flag className="w-3 h-3" />} label="Runs" value={data.totalRuns} id="runs" />
                <Stat icon={<Users className="w-3 h-3" />} label="Players" value={data.uniquePlayers} id="players" />
              </div>
            </div>
          )}
        </aside>
      </section>
      )}
    </Page>
  );
}

function Stat({ icon, label, value, id }: { icon: React.ReactNode; label: string; value: number; id: string }) {
  return (
    <div className="rounded-xl border-2 border-secondary p-3 bg-background">
      <p className="font-mono text-[10px] uppercase tracking-widest flex items-center gap-1 text-muted-foreground">{icon}{label}</p>
      <p className="font-arcade text-2xl" data-testid={`text-${id}`}>{value.toLocaleString()}</p>
    </div>
  );
}

function ControlGroup({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return <section className="rounded-xl border-2 border-secondary/25 bg-background p-4">
    <h2 className="font-arcade text-lg flex items-center gap-2">{icon}{title}</h2>
    <dl className="mt-4 divide-y divide-secondary/15">{children}</dl>
  </section>;
}

function ControlRow({ input, action }: { input: string; action: string }) {
  return <div className="py-2.5 grid grid-cols-[minmax(7rem,auto)_1fr] gap-3 items-start text-sm">
    <dt><kbd className="rounded bg-secondary px-2 py-1 font-mono text-xs text-secondary-foreground">{input}</kbd></dt>
    <dd className="text-muted-foreground">{action}</dd>
  </div>;
}
