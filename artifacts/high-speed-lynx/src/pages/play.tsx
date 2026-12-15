import { useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { Trophy, UserPen, ArrowLeft } from "lucide-react";
import { Logo, usePlayerName } from "@/components/shell";

const CONTROLS: [string, string][] = [["← →", "Move"], ["Space", "Jump"], ["Z", "Dash"], ["X", "Air Dash (from 4.1)"], ["C", "Ground Slam (from 4.3)"], ["Esc / P", "Pause"], ["R", "Respawn"], ["C on menu", "Continue"]];

export default function Play() {
  const [name] = usePlayerName();
  const [, nav] = useLocation();
  const ref = useRef<HTMLIFrameElement>(null);

  useEffect(() => { if (!name.trim()) nav("/"); }, [name, nav]);
  const focus = () => { ref.current?.focus(); ref.current?.contentWindow?.focus(); };
  useEffect(() => { const t = setTimeout(focus, 300); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const restoreFocus = () => { if (document.visibilityState === "visible") focus(); };
    window.addEventListener("focus", restoreFocus);
    document.addEventListener("visibilitychange", restoreFocus);
    return () => {
      window.removeEventListener("focus", restoreFocus);
      document.removeEventListener("visibilitychange", restoreFocus);
    };
  }, []);

  if (!name.trim()) return null;
  const src = `${import.meta.env.BASE_URL}game.html?embed=1&player=${encodeURIComponent(name)}`;

  return (
    <div className="min-h-[100dvh] bg-secondary text-secondary-foreground flex flex-col">
      <header className="border-b-2 border-primary/60">
        <div className="max-w-[1000px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" data-testid="link-back-menu" className="p-2 rounded-md hover:bg-white/10 transition"><ArrowLeft className="w-4 h-4" /></Link>
            <Logo small />
            <span className="font-mono text-xs uppercase opacity-60 hidden sm:inline">Player</span>
            <span className="font-arcade text-primary" data-testid="text-player-name">{name}</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/" data-testid="link-switch-name" className="px-3 py-1.5 rounded-md border border-white/20 hover:border-primary hover:text-primary transition font-mono text-xs flex items-center gap-1.5"><UserPen className="w-3.5 h-3.5" /> Switch</Link>
            <Link href="/leaderboard" data-testid="link-play-leaderboard" className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground font-mono text-xs flex items-center gap-1.5 hover:brightness-110 transition"><Trophy className="w-3.5 h-3.5" /> Scores</Link>
          </div>
        </div>
      </header>
      <main className="flex-1 w-full max-w-[1000px] mx-auto px-4 py-6">
        <div onClick={focus} className="rounded-xl overflow-hidden border-[3px] border-primary shadow-[8px_8px_0_0_hsl(186_85%_42%)] bg-black/40" style={{ aspectRatio: "2 / 1" }}>
          <iframe ref={ref} src={src} title="High Speed Lynx" data-testid="iframe-game" onLoad={focus} tabIndex={0} className="w-full h-full block border-0" />
        </div>
        <div className="mt-5 flex flex-wrap gap-2 justify-center">
          {CONTROLS.map(([k, a]) => (
            <span key={a} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 font-mono text-xs">
              <kbd className="px-2 py-0.5 rounded bg-primary text-primary-foreground font-bold">{k}</kbd>{a}
            </span>
          ))}
        </div>
        <p className="mt-3 text-center font-mono text-[11px] opacity-50">Click the stage if keys stop responding.</p>
      </main>
    </div>
  );
}
