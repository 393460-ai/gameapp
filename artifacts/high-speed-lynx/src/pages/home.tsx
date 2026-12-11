import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { Play, Trophy, Info, Crown, Users, Flag } from "lucide-react";
import { useGetLeaderboardSummary, getGetLeaderboardSummaryQueryKey } from "@workspace/api-client-react";
import { Page, usePlayerName } from "@/components/shell";

export default function Home() {
  const [name, setName] = usePlayerName();
  const [err, setErr] = useState("");
  const [, nav] = useLocation();
  const { data, isLoading, isError, refetch } = useGetLeaderboardSummary({ query: { queryKey: getGetLeaderboardSummaryQueryKey(), refetchInterval: 15000 } });

  const start = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setErr("Enter a name to start your run."); return; }
    setName(name.trim()); nav("/play");
  };

  return (
    <Page>
      <section className="grid lg:grid-cols-[1.3fr_1fr] gap-10 items-center">
        <div>
          <p className="rise font-mono text-xs uppercase tracking-[.3em] text-primary font-bold">Insert coin <span className="blink">_</span></p>
          <h1 className="rise font-arcade text-6xl md:text-8xl leading-[.9] mt-3" style={{ animationDelay: ".08s" }}>
            High<br />Speed<br /><span className="text-primary [-webkit-text-stroke:2px_hsl(250_45%_14%)]">Lynx</span>
          </h1>
          <p className="rise mt-5 max-w-md text-lg" style={{ animationDelay: ".16s" }}>
            Sprint from sunbaked dunes through alpine peaks, the Volcano, and Nightfall City. Sixteen acts across five worlds, ending with a desperate city escape.
          </p>
          <form onSubmit={start} className="rise mt-8 max-w-md" style={{ animationDelay: ".24s" }}>
            <label htmlFor="pn" className="font-mono text-xs uppercase tracking-wider">Player name</label>
            <div className="mt-2 flex flex-col sm:flex-row gap-3">
              <input id="pn" data-testid="input-player-name" maxLength={15} value={name} autoFocus
                onChange={(e) => { setName(e.target.value.slice(0, 15)); setErr(""); }}
                placeholder="LYNXRUNNER"
                className="flex-1 h-14 px-4 rounded-xl bg-card border-[2.5px] border-secondary font-arcade text-xl uppercase outline-none focus:ring-4 focus:ring-primary/40 transition" />
              <button data-testid="button-start" className="chunky h-14 px-6 rounded-xl bg-primary text-primary-foreground font-arcade text-lg flex items-center justify-center gap-2">
                <Play className="w-5 h-5" fill="currentColor" /> Start
              </button>
            </div>
            <div className="mt-2 flex justify-between font-mono text-xs">
              <span className="text-destructive" data-testid="text-name-error">{err}</span>
              <span className="text-muted-foreground">{name.length}/15</span>
            </div>
          </form>
          <div className="rise mt-6 flex gap-3" style={{ animationDelay: ".32s" }}>
            <Link href="/leaderboard" data-testid="link-leaderboard" className="chunky px-4 py-2.5 rounded-xl bg-accent text-accent-foreground font-bold flex items-center gap-2"><Trophy className="w-4 h-4" /> Leaderboard</Link>
            <Link href="/about" data-testid="link-about" className="chunky px-4 py-2.5 rounded-xl bg-card font-bold flex items-center gap-2"><Info className="w-4 h-4" /> About</Link>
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
