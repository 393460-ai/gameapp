import { useEffect, useState } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Crown, Medal, Award, Play, ArrowLeft, Trophy } from "lucide-react";
import { useListScores, getListScoresQueryKey, useGetLeaderboardSummary, getGetLeaderboardSummaryQueryKey } from "@workspace/api-client-react";
import { Page, usePlayerName } from "@/components/shell";

const PARAMS = { limit: 20 };

export default function Leaderboard() {
  const [me] = usePlayerName();
  const qc = useQueryClient();
  const scores = useListScores(PARAMS, { query: { queryKey: getListScoresQueryKey(PARAMS) } });
  const summary = useGetLeaderboardSummary({ query: { queryKey: getGetLeaderboardSummaryQueryKey() } });
  const [left, setLeft] = useState(15);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: getListScoresQueryKey(PARAMS) });
    qc.invalidateQueries({ queryKey: getGetLeaderboardSummaryQueryKey() });
    setLeft(15);
  };

  useEffect(() => {
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (left <= 0) refresh(); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetching = scores.isFetching || summary.isFetching;
  const meLc = me.trim().toLowerCase();

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[.3em] text-primary font-bold">Hall of speed</p>
          <h1 className="font-arcade text-5xl md:text-6xl mt-1">Leaderboard</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs px-3 py-2 rounded-lg bg-secondary text-secondary-foreground" data-testid="text-countdown">
            Refresh in <span className="text-primary font-bold">{String(Math.max(left, 0)).padStart(2, "0")}s</span>
          </span>
          <button onClick={refresh} data-testid="button-refresh" className="chunky px-4 py-2 rounded-lg bg-accent text-accent-foreground font-bold flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${fetching ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
        {summary.isLoading || !summary.data ? [0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />) : (
          <>
            <SumCard label="Top score" value={summary.data.topScore.toLocaleString()} hot />
            <SumCard label="Top player" value={summary.data.topPlayer ?? "—"} />
            <SumCard label="Total runs" value={summary.data.totalRuns.toLocaleString()} />
            <SumCard label="Players" value={summary.data.uniquePlayers.toLocaleString()} />
          </>
        )}
      </div>

      <div className="panel mt-8 overflow-hidden">
        <div className="grid grid-cols-[56px_1fr_auto] md:grid-cols-[72px_1fr_160px_200px] gap-3 px-4 py-3 bg-secondary text-secondary-foreground font-mono text-[11px] uppercase tracking-widest">
          <span>Rank</span><span>Player</span><span className="text-right">Score</span><span className="hidden md:block text-right">When</span>
        </div>
        {scores.isLoading ? (
          <div className="p-4 space-y-2">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-12 rounded bg-muted animate-pulse" />)}</div>
        ) : scores.isError ? (
          <div className="p-10 text-center">
            <p className="font-bold">The scoreboard went dark.</p>
            <button onClick={() => scores.refetch()} data-testid="button-retry" className="mt-3 chunky px-4 py-2 rounded-lg bg-primary text-primary-foreground font-bold">Retry</button>
          </div>
        ) : !scores.data?.length ? (
          <div className="p-12 text-center">
            <Trophy className="w-10 h-10 mx-auto text-primary" />
            <p className="font-arcade text-2xl mt-3">No runs yet</p>
            <p className="text-muted-foreground mt-1">The top spot is wide open.</p>
            <Link href="/play" data-testid="link-empty-play" className="inline-flex mt-4 chunky px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-bold items-center gap-2"><Play className="w-4 h-4" fill="currentColor" /> Claim it</Link>
          </div>
        ) : (
          <ol>
            {scores.data.map((s, i) => {
              const mine = meLc && s.playerName.toLowerCase() === meLc;
              return (
                <li key={s.id} data-testid={`row-score-${s.id}`}
                  className={`grid grid-cols-[56px_1fr_auto] md:grid-cols-[72px_1fr_160px_200px] gap-3 px-4 py-3 items-center border-t-2 border-muted transition-all hover:translate-x-1 hover:bg-muted/60 ${mine ? "bg-primary/15 border-l-[6px] border-l-primary" : ""}`}
                  style={{ animation: `rise .4s ${i * 0.03}s both` }}>
                  <Rank n={i + 1} />
                  <span className="font-bold truncate flex items-center gap-2">{s.playerName}{mine && <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-primary text-primary-foreground">YOU</span>}</span>
                  <span className="font-arcade text-xl text-right tabular-nums">{s.score.toLocaleString()}</span>
                  <span className="hidden md:block font-mono text-xs text-right text-muted-foreground">{fmt(s.timestamp || s.dateTime)}</span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="mt-8 flex gap-3">
        <Link href="/" data-testid="link-lb-menu" className="chunky px-4 py-2.5 rounded-xl bg-card font-bold flex items-center gap-2"><ArrowLeft className="w-4 h-4" /> Menu</Link>
        <Link href="/play" data-testid="link-lb-play" className="chunky px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold flex items-center gap-2"><Play className="w-4 h-4" fill="currentColor" /> Play</Link>
      </div>
    </Page>
  );
}

function fmt(v: string) {
  const d = new Date(v);
  return isNaN(d.getTime()) ? v : format(d, "MMM d, yyyy · HH:mm");
}

function Rank({ n }: { n: number }) {
  if (n === 1) return <span className="w-9 h-9 grid place-items-center rounded-full bg-[hsl(46_100%_55%)] border-2 border-secondary"><Crown className="w-4 h-4" /></span>;
  if (n === 2) return <span className="w-9 h-9 grid place-items-center rounded-full bg-[hsl(200_15%_80%)] border-2 border-secondary"><Medal className="w-4 h-4" /></span>;
  if (n === 3) return <span className="w-9 h-9 grid place-items-center rounded-full bg-[hsl(22_70%_62%)] border-2 border-secondary"><Award className="w-4 h-4" /></span>;
  return <span className="font-mono font-bold pl-2 text-muted-foreground">{String(n).padStart(2, "0")}</span>;
}

function SumCard({ label, value, hot }: { label: string; value: string; hot?: boolean }) {
  return (
    <div className={`rounded-xl border-[2.5px] border-secondary p-4 ${hot ? "bg-primary text-primary-foreground" : "bg-card"}`}>
      <p className="font-mono text-[10px] uppercase tracking-widest opacity-75">{label}</p>
      <p className="font-arcade text-2xl md:text-3xl truncate mt-1" data-testid={`text-summary-${label.replace(/\s/g, "-").toLowerCase()}`}>{value}</p>
    </div>
  );
}
