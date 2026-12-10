import { useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Menu, X, MessageSquare, MessagesSquare, Store, Wallet, Sparkles, Gamepad2, ChevronDown, ChevronUp } from "lucide-react";
import { AccountButton } from "@/components/account-button";
import { BrandLogo } from "@/components/brand-logo";
import { ComicQuirk } from "@/components/ComicQuirk";
import { ShopSearch } from "@/components/shop-search";
import { ThemeToggle } from "@/components/theme-toggle";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

const TABS = [
  { to: "/" as const, label: "Looters Computas", icon: Store },
  { to: "/siftah-message" as const, label: "Siftah Message", icon: MessageSquare },
  { to: "/siftah" as const, label: "Mr CluedUp", icon: Sparkles },
  { to: "/arcade" as const, label: "Arcade", icon: Gamepad2 },
] as const;

const NAV = [
  { to: "/sell" as const, label: "Sell", icon: Store },
  { to: "/forum" as const, label: "Forum", icon: MessagesSquare },
  { to: "/account" as const, label: "Wallet", icon: Wallet },
] as const;

export function SimpleHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const { user } = useCurrentUserState();
  const location = useLocation();
  const hasUnread = false;

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/95 backdrop-blur-md transition-all">
      {!minimized && (
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-2.5 sm:px-6">
          <Link to="/" className="flex min-w-0 shrink items-center" aria-label="Looters Computas home">
            <ComicQuirk offset={{ x: 8, y: -42 }} phrases={["Gosh!", "Looters Computas", "What the heck?!"]}>
              <BrandLogo className="h-10 w-auto max-w-[150px] object-contain sm:h-12 sm:max-w-[220px]" />
            </ComicQuirk>
          </Link>
          <ShopSearch className="hidden min-w-0 flex-1 md:flex md:max-w-md" showButton={false} placeholder="Search computers, gaming, phones…" />
          <nav className="ml-auto hidden shrink-0 items-center gap-1 lg:flex" aria-label="Marketplace">
            {NAV.map(({ to, label, icon: Icon }) => (
              <ComicQuirk key={label} phrases={[`Gosh! ${label}!`, "What the heck are you doing?!"]} offset={{ x: 4, y: -36 }}>
                <Link to={to} className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-2 text-sm font-semibold text-muted-foreground transition hover:border-border hover:bg-secondary hover:text-foreground">
                  <Icon className="size-4" strokeWidth={1.85} /><span>{label}</span>
                </Link>
              </ComicQuirk>
            ))}
            <ThemeToggle />
            <AccountButton />
          </nav>
          <div className="ml-auto hidden items-center gap-2 md:flex lg:hidden">
            <ThemeToggle /><AccountButton />
          </div>
          <button type="button" className="ml-auto inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-secondary lg:hidden" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}>
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      )}

      <div className="flex items-center gap-1 border-t border-border/40 px-2 py-1.5 sm:px-4">
        {TABS.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to || (to !== "/" && location.pathname.startsWith(to));
          const showBadge = to === "/siftah-message" && hasUnread;
          return (
            <ComicQuirk key={label} phrases={[`Gosh! ${label}`, "Don’t be jealous…", "Yes. I know."]} offset={{ x: 6, y: -40 }}>
              <Link
                to={to}
                className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold tracking-wide transition ${active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
              >
                <Icon className="size-3.5" />
                <span className="hidden sm:inline">{label}</span>
                {showBadge && (
                  <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-black text-white">!</span>
                )}
              </Link>
            </ComicQuirk>
          );
        })}
        <button
          type="button"
          onClick={() => setMinimized((v) => !v)}
          className="ml-auto rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-secondary"
          aria-label={minimized ? "Show header" : "Hide header"}
        >
          {minimized ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />}
        </button>
      </div>

      {mobileOpen && !minimized && (
        <div className="border-t border-border bg-background px-3 py-3 shadow-xl lg:hidden">
          <nav className="grid grid-cols-2 gap-2" aria-label="Mobile marketplace">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link key={label} to={to} onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary">
                <Icon className="size-4 text-[#e3121b]" />{label}
              </Link>
            ))}
            <Link to="/login" onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary">Sign in / Join</Link>
          </nav>
          <div className="mt-3 flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2">
            <span className="text-sm text-muted-foreground">Display</span><ThemeToggle />
          </div>
          <div className="mt-3"><AccountButton /></div>
        </div>
      )}
    </header>
  );
}
