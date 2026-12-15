import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { Trophy, UserPen, ArrowLeft, Maximize, Minimize, Keyboard } from "lucide-react";
import { Logo, usePlayerName } from "@/components/shell";

export default function Play() {
  const [name] = usePlayerName();
  const [, nav] = useLocation();
  const ref = useRef<HTMLIFrameElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fitWindow, setFitWindow] = useState(false);
  const [fullscreenMessage, setFullscreenMessage] = useState("");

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

  useEffect(() => {
    const update = () => {
      const active = document.fullscreenElement === surfaceRef.current || document.fullscreenElement === ref.current;
      setFullscreen(active);
      ref.current?.contentWindow?.postMessage({ type:"HSL_PARENT_FULLSCREEN_STATE", active }, window.location.origin);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.source !== ref.current?.contentWindow || event.origin !== window.location.origin) return;
      if (event.data?.type === "HSL_FIT_WINDOW_REQUEST") {
        setFitWindow(true);
        setFullscreenMessage("The embedded game cannot enter browser fullscreen here. Fit-to-window is active; the game keeps its 2:1 aspect ratio. Press Esc or use Exit fit-to-window to return.");
      } else if (event.data?.type === "HSL_EXIT_FIT_WINDOW") {
        setFitWindow(false);
        setFullscreenMessage("");
      } else if (event.data?.type === "HSL_EXIT_PARENT_FULLSCREEN") {
        if (document.fullscreenElement === surfaceRef.current) void document.exitFullscreen();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "KeyF" && !event.repeat) { event.preventDefault(); void toggleFullscreen(); }
    };
    document.addEventListener("fullscreenchange", update);
    window.addEventListener("message", onMessage);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", update);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("keydown", onKey);
    };
  }, [fitWindow, fullscreen]);

  const toggleFullscreen = async () => {
    if (fitWindow) {
      setFitWindow(false);
      setFullscreenMessage("");
      return;
    }
    setFullscreenMessage("");
    try {
      if (document.fullscreenElement === surfaceRef.current || document.fullscreenElement === ref.current) await document.exitFullscreen();
      else if (surfaceRef.current?.requestFullscreen) {
        await surfaceRef.current.requestFullscreen();
        setFitWindow(false);
      } else throw new Error("Fullscreen API unavailable");
    } catch {
      setFitWindow(true);
      setFullscreenMessage("Browser fullscreen was blocked. Fit-to-window mode preserves the game’s 2:1 aspect ratio; press Esc or use Exit fit-to-window to return.");
    }
  };

  useEffect(() => {
    if (!fitWindow) return;
    const onKey = (event: KeyboardEvent) => { if (event.code === "Escape") setFitWindow(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fitWindow]);

  if (!name.trim()) return null;
  const playtestRequested = import.meta.env.DEV && new URLSearchParams(window.location.search).get("playtest") === "1";
  const src = `${import.meta.env.BASE_URL}game.html?embed=1&player=${encodeURIComponent(name)}${playtestRequested ? "&playtest=1" : ""}`;

  return (
    <div id="playSurface" ref={surfaceRef} className={`min-h-[100dvh] bg-secondary text-secondary-foreground flex flex-col ${fitWindow ? "fixed inset-0 z-[100] overflow-auto" : ""}`}>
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
      <main className={`flex-1 w-full mx-auto px-4 py-6 ${fullscreen || fitWindow ? "max-w-none flex flex-col items-center justify-center" : "max-w-[1000px]"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 w-full max-w-[1000px]">
          <p className="font-mono text-xs opacity-75">2:1 game view · Click the stage if keys stop responding.</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? "Exit fullscreen" : fitWindow ? "Exit fit-to-window" : "Enter fullscreen"}
              className="px-3 py-2 rounded-lg bg-primary text-primary-foreground font-bold text-sm flex items-center gap-2">
              {fullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              {fullscreen ? "Exit fullscreen" : fitWindow ? "Exit fit-to-window" : "Fullscreen"}
            </button>
            {fitWindow && <button type="button" onClick={() => setFitWindow(false)} className="px-3 py-2 rounded-lg border border-white/25 font-mono text-xs">Exit fit-to-window</button>}
          </div>
        </div>
        {fullscreenMessage && <p role="status" className="mb-3 max-w-[1000px] w-full rounded-lg border border-amber-200/40 bg-amber-200/10 px-4 py-2 text-sm">{fullscreenMessage}</p>}
        <div onClick={focus} className="rounded-xl overflow-hidden border-[3px] border-primary shadow-[8px_8px_0_0_hsl(186_85%_42%)] bg-black/40 mx-auto"
          style={fullscreen || fitWindow ? { width:"min(100vw, 200vh)", height:"min(50vw, 100vh)", aspectRatio:"2 / 1" } : { aspectRatio:"2 / 1", width:"100%" }}>
          <iframe ref={ref} src={src} title="High Speed Lynx" data-testid="iframe-game" onLoad={focus} tabIndex={0} allow="fullscreen" allowFullScreen className="w-full h-full block border-0" />
        </div>
        <Link href="/?tab=controls" className="mt-5 mx-auto inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2 font-mono text-xs hover:border-primary">
          <Keyboard className="w-4 h-4" /> Open complete Controls reference
        </Link>
      </main>
    </div>
  );
}
