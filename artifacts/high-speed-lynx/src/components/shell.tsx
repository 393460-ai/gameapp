import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Zap } from "lucide-react";

export const NAME_KEY = "hsl_player_name";

export function usePlayerName() {
  const [name, setName] = useState<string>(() => {
    try { return localStorage.getItem(NAME_KEY) ?? ""; } catch { return ""; }
  });
  useEffect(() => {
    try { localStorage.setItem(NAME_KEY, name); } catch { /* ignore */ }
  }, [name]);
  return [name, setName] as const;
}

export function Logo({ small = false }: { small?: boolean }) {
  return (
    <Link href="/" data-testid="link-logo" className="flex items-center gap-2 group">
      <span className="grid place-items-center w-9 h-9 rounded-lg bg-primary text-primary-foreground chunky group-hover:rotate-[-8deg] transition-transform">
        <Zap className="w-5 h-5" fill="currentColor" />
      </span>
      {!small && <span className="font-arcade text-lg leading-none">High Speed <span className="text-primary">Lynx</span></span>}
    </Link>
  );
}

export function NavBar({ right }: { right?: ReactNode }) {
  const [loc] = useLocation();
  const items = [["/", "Menu"], ["/play", "Play"], ["/leaderboard", "Leaderboard"], ["/about", "About"]];
  return (
    <header className="sticky top-0 z-40 border-b-[2.5px] border-secondary bg-background/90 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Logo />
        <nav className="flex items-center gap-1">
          {items.map(([h, l]) => (
            <Link key={h} href={h} data-testid={`link-nav-${l.toLowerCase()}`}
              className={`hidden sm:inline-block px-3 py-1.5 rounded-md font-mono text-xs uppercase tracking-wider transition-colors ${loc === h ? "bg-secondary text-secondary-foreground" : "hover:bg-muted"}`}>
              {l}
            </Link>
          ))}
          {right}
        </nav>
      </div>
    </header>
  );
}

export function Page({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="min-h-[100dvh] sun-bg grain text-foreground">
      <NavBar right={right} />
      <main className="max-w-6xl mx-auto px-4 py-8 md:py-12">{children}</main>
      <footer className="border-t-[2.5px] border-secondary">
        <div className="stripes h-2" />
        <p className="max-w-6xl mx-auto px-4 py-5 font-mono text-xs text-muted-foreground">High Speed Lynx — a solo build by Myles Whitton.</p>
      </footer>
    </div>
  );
}
