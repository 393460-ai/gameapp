import { Link } from "wouter";
import { Sparkles, Bot, Code2, Mail, Play } from "lucide-react";
import { Page } from "@/components/shell";

const CONTROLS: [string, string][] = [["Right / Left Arrows", "Move"], ["SPACE", "Jump"], ["Z", "Dash"], ["X (after 4.1)", "Air Dash"], ["C (after 4.3)", "Ground Slam"], ["ESC / P", "Pause"], ["R", "Respawn at checkpoint"], ["C on menu", "Continue save"]];
const BUILT = [
  { icon: Sparkles, t: "Google Gemini", d: "Game mechanics, level structure, enemy behavior" },
  { icon: Bot, t: "Claude AI", d: "Game code, debug logic, polish" },
  { icon: Code2, t: "HTML5 Canvas + Web Backend", d: "Vanilla JS canvas engine with persistent PostgreSQL leaderboard" },
];

export default function About() {
  return (
    <Page>
      <p className="font-mono text-xs uppercase tracking-[.3em] text-primary font-bold">About the game</p>
      <h1 className="font-arcade text-5xl md:text-7xl mt-1 max-w-3xl leading-[.95]">Built to be played, not just shown.</h1>

      <section className="mt-12 grid md:grid-cols-[200px_1fr] gap-6">
        <h2 className="font-arcade text-xl">Why I built this</h2>
        <blockquote className="panel p-6 text-lg leading-relaxed">
          Platformers have always been my thing. Growing up, games like that were what got me hooked on gaming in the first place — the speed, the challenge, the satisfaction of nailing a tough level. When a school project gave me the chance to actually build something from scratch, I knew immediately what I wanted to make. I wanted to create something people could genuinely play and enjoy, not just a bland demo. High Speed Lynx started as a coding challenge to push myself, and ended up becoming something I'm really proud of.
        </blockquote>
      </section>

      <section className="mt-12 grid md:grid-cols-[200px_1fr] gap-6">
        <h2 className="font-arcade text-xl">How to play</h2>
        <div>
          <div className="grid sm:grid-cols-2 gap-3">
            {CONTROLS.map(([k, a]) => (
              <div key={k} className="flex items-center justify-between gap-3 rounded-xl border-[2.5px] border-secondary bg-card px-4 py-3 hover:-translate-y-0.5 transition-transform">
                <kbd className="font-mono font-bold text-sm px-2.5 py-1 rounded-md bg-secondary text-secondary-foreground">{k}</kbd>
                <span className="font-semibold">{a}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 rounded-xl bg-primary text-primary-foreground p-4 font-semibold">Run 16 acts across five worlds. Unlock DASH with coins, AIR DASH in 4.1, and GROUND SLAM after the Caldera in 4.3. Mobile touch buttons appear for unlocked abilities.</p>
        </div>
      </section>

      <section className="mt-12 grid md:grid-cols-[200px_1fr] gap-6">
        <h2 className="font-arcade text-xl">How it was built</h2>
        <div className="space-y-3">
          {BUILT.map(({ icon: I, t, d }, i) => (
            <div key={t} className="flex gap-4 items-start rounded-xl border-[2.5px] border-secondary bg-card p-4">
              <span className={`grid place-items-center w-11 h-11 shrink-0 rounded-lg border-2 border-secondary ${["bg-[hsl(46_100%_55%)]", "bg-accent", "bg-primary text-primary-foreground"][i]}`}><I className="w-5 h-5" /></span>
              <div><p className="font-bold text-lg">{t}</p><p className="text-muted-foreground">{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 grid md:grid-cols-[200px_1fr] gap-6">
        <h2 className="font-arcade text-xl">Credits</h2>
        <div className="panel p-5 flex items-center gap-4">
          <span className="grid place-items-center w-16 h-16 rounded-full bg-secondary text-primary font-arcade text-2xl">MW</span>
          <div><p className="font-arcade text-2xl">Myles Whitton</p><p className="text-muted-foreground">Solo developer — design, code, and everything in between</p></div>
        </div>
      </section>

      <section className="mt-12 rounded-2xl bg-secondary text-secondary-foreground p-8 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="font-arcade text-3xl">Contact</h2>
          <p className="mt-2 opacity-80">Got feedback, found a bug, or just want to say hi?</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <a href="mailto:393460@guhsd.net" data-testid="link-contact" className="chunky px-5 py-3 rounded-xl bg-primary text-primary-foreground font-bold flex items-center gap-2"><Mail className="w-4 h-4" /> 393460@guhsd.net</a>
          <Link href="/play" data-testid="link-about-play" className="chunky px-5 py-3 rounded-xl bg-accent text-accent-foreground font-bold flex items-center gap-2"><Play className="w-4 h-4" fill="currentColor" /> Play now</Link>
        </div>
      </section>
    </Page>
  );
}
