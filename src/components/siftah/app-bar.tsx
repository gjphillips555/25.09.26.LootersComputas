import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Car, ChevronDown, Grid3x3, Home, Search, Wallet, X } from "lucide-react";
import { ShopSearch } from "@/components/shop-search";
import { useMemberAccess } from "@/components/member-redact";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { cn } from "@/lib/utils";
import { AccountPanel } from "./account-panel";
import { SiftahLogo, SIFTAH_LOGO_SRC } from "./brand";
import { APPS, AUTO_MENU, LEGAL, PLATES, TOP_LINKS, isActive, type NavItem } from "./nav";
import { NavLink } from "./nav-link";
import { UserAvatar } from "./user-avatar";

const TILE_TONE: Record<NonNullable<NavItem["tone"]>, string> = {
  red: "bg-[#e3121b] text-white",
  blue: "bg-[#5cc8f2] text-[#0b0b0c]",
  ink: "bg-white/10 text-white",
  white: "bg-white text-[#0b0b0c]",
};

/** Header brand mark — Siftah Solutions, 15% larger, red ↔ teal glow. Admins also get gold flakes. */
function HeaderLogo() {
  const { user, isPending } = useCurrentUserState();
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    if (isPending || !user || user.isDevFallback) {
      setAdmin(false);
      return;
    }
    let cancel = false;
    fetch("/api/admin?op=ping", { credentials: "include" })
      .then((res) => {
        if (!cancel) setAdmin(res.ok);
      })
      .catch(() => {
        if (!cancel) setAdmin(false);
      });
    return () => {
      cancel = true;
    };
  }, [isPending, user?.id, user?.isDevFallback]);

  return (
    <span
      className="relative z-10 inline-flex h-[90px] w-[193px] items-center justify-start sm:h-[124px] sm:w-[285px] xl:h-[136px] xl:w-[322px]"
      aria-label="Siftah Solutions"
    >
      <img
        src={SIFTAH_LOGO_SRC}
        alt=""
        decoding="async"
        className="h-full w-full origin-left object-contain object-left animate-[siftah-logo-glow_14s_ease-in-out_infinite]"
      />
      {admin ? (
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[140%] overflow-hidden">
          {Array.from({ length: 14 }, (_, i) => (
            <span
              key={i}
              className="absolute top-0 size-1.5 rounded-full bg-[#e6bd55] shadow-[0_0_6px_#e6bd55]"
              style={{
                left: `${6 + ((i * 17) % 88)}%`,
                animation: `admin-gold-flake ${2.4 + (i % 5) * 0.35}s linear ${i * 0.22}s infinite`,
                opacity: 0.85,
              }}
            />
          ))}
        </span>
      ) : null}
      <style>{`
        @keyframes siftah-logo-glow {
          0%, 42% {
            filter:
              drop-shadow(0 0 4px #e3121b)
              drop-shadow(0 0 12px #e3121b)
              drop-shadow(0 0 22px rgba(227, 18, 27, 0.85));
          }
          50%, 92% {
            filter:
              drop-shadow(0 0 4px #5cc8f2)
              drop-shadow(0 0 14px #14b8a6)
              drop-shadow(0 0 24px rgba(92, 200, 242, 0.9));
          }
          100% {
            filter:
              drop-shadow(0 0 4px #e3121b)
              drop-shadow(0 0 12px #e3121b)
              drop-shadow(0 0 22px rgba(227, 18, 27, 0.85));
          }
        }
        @keyframes admin-gold-flake {
          0% { transform: translateY(-8px) rotate(0deg); opacity: 0; }
          12% { opacity: 1; }
          100% { transform: translateY(130px) rotate(180deg); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-\\[siftah-logo-glow_14s_ease-in-out_infinite\\] {
            animation: none !important;
            filter: drop-shadow(0 0 10px #e3121b) !important;
          }
        }
      `}</style>
    </span>
  );
}

function AutoMenu({
  pathname,
  compact = false,
  align = "left",
}: {
  pathname: string;
  compact?: boolean;
  align?: "left" | "right";
}) {
  const { locked } = useMemberAccess();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = AUTO_MENU.some((item) => isActive(pathname, item.href));

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (locked) {
    return (
      <NavLink
        item={AUTO_MENU[0]}
        className={cn(
          "inline-flex items-center gap-1 whitespace-nowrap rounded-full font-bold transition",
          compact ? "h-9 px-2 text-xs sm:h-10 sm:px-2.5" : "px-2 py-2 text-xs xl:px-3 xl:text-sm",
          "text-white/75",
        )}
      >
        <Car className="size-4" strokeWidth={2.2} />
        <span className={compact ? "hidden min-[480px]:inline" : undefined}>Auto</span>
        <ChevronDown className="size-3.5" />
      </NavLink>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Auto menu"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex items-center gap-1 whitespace-nowrap rounded-full font-bold transition",
          compact ? "h-9 px-2 text-xs sm:h-10 sm:px-2.5" : "px-2 py-2 text-xs xl:px-3 xl:text-sm",
          active || open ? "bg-white text-[#0b0b0c]" : "text-white/75 hover:bg-white/10 hover:text-white",
        )}
      >
        <Car className="size-4" strokeWidth={2.2} />
        <span className={compact ? "hidden min-[480px]:inline" : undefined}>Auto</span>
        <ChevronDown className={cn("size-3.5 transition", open && "rotate-180")} />
      </button>
      {open ? (
        <div
          role="menu"
          className={cn(
            "absolute top-full z-50 mt-2 w-60 rounded-2xl border border-white/10 bg-[#141416] p-1.5 text-white shadow-2xl",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {AUTO_MENU.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              onClick={() => setOpen(false)}
              className={cn(
                "block rounded-xl px-3 py-2.5 hover:bg-white/10",
                isActive(pathname, item.href) && "bg-white/10",
              )}
            >
              <span className="flex items-center gap-2 text-sm font-bold">
                <item.icon className="size-4 shrink-0" strokeWidth={2.2} />
                {item.label}
              </span>
              <span className="mt-0.5 block pl-6 text-xs text-white/55">{item.hint}</span>
            </NavLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** App-style top bar (black, animated brand logo) + slide-out app drawer. */
export function SiftahAppBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const { user, isPending } = useCurrentUserState();
  const { locked } = useMemberAccess();
  const { pathname, searchStr } = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const open = () => setMenuOpen(true);
    const close = () => setMenuOpen(false);
    window.addEventListener("siftah:open-menu", open);
    window.addEventListener("siftah:close-menu", close);
    return () => {
      window.removeEventListener("siftah:open-menu", open);
      window.removeEventListener("siftah:close-menu", close);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // Load Siftah Credits balance when signed in
  useEffect(() => {
    if (!user) {
      setCredits(null);
      return;
    }
    let active = true;
    fetch("/api/siftah/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "status" }),
      cache: "no-store",
      credentials: "same-origin",
    })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error || "status failed");
        return data;
      })
      .then((data) => {
        if (active) setCredits(Number(data.usage?.creditsBalance ?? 0));
      })
      .catch(() => {
        if (active) setCredits(0);
      });
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <>
      <header className="sticky top-0 z-40 overflow-visible bg-[#0b0b0c] text-white shadow-[0_6px_24px_-12px_rgba(0,0,0,0.6)]">
        <div className="relative mx-auto flex h-[64px] max-w-6xl items-center gap-1 overflow-visible pr-2 pl-[13.2rem] sm:h-[72px] sm:gap-2 sm:pr-5 sm:pl-[19.7rem] xl:pl-[22.2rem]">
          <Link to="/" className="absolute top-0 left-1 z-30 sm:left-3" aria-label="Siftah Solutions home">
            <span className="flex rounded-b-2xl border border-transparent bg-transparent px-2 pt-1.5 pb-3 shadow-none">
              <HeaderLogo />
            </span>
          </Link>

          <nav className="hidden min-w-0 items-center gap-0.5 lg:flex" aria-label="Main">
            {TOP_LINKS.map((item, index) => {
              const active = isActive(pathname, item.href);
              return (
                <span key={item.href} className="contents">
                  <NavLink
                    item={item}
                    className={cn(
                      "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-2 text-xs font-bold transition xl:px-3 xl:text-sm",
                      active
                        ? "bg-white text-[#0b0b0c]"
                        : "text-white/75 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <item.icon className="hidden size-4 2xl:block" strokeWidth={2.2} />
                    {item.label}
                  </NavLink>
                  {index === 0 ? <AutoMenu pathname={pathname} /> : null}
                </span>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
            {pathname !== "/" ? (
              <NavLink
                item={{ href: "/", label: "Home", hint: "Marketplace", icon: Home }}
                className="inline-flex h-9 items-center gap-1 rounded-full bg-white px-2.5 text-xs font-black text-[#0b0b0c] sm:h-10"
              >
                <Home className="size-4" strokeWidth={2.4} />
                <span className="hidden sm:inline">Home</span>
              </NavLink>
            ) : null}
            <div className="lg:hidden">
              <AutoMenu pathname={pathname} compact align="right" />
            </div>
            {/* Credits balance – visible when signed in */}
            {user && (
              <Link
                to="/account"
                className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-bold tabular-nums text-white transition hover:bg-white/10 sm:inline-flex"
                title="Siftah Credits · Account & wallet"
              >
                <Wallet className="size-3.5 text-[#5cc8f2]" />
                <span>{credits === null ? "…" : credits}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => {
                if (locked) {
                  window.location.assign(`/login?callbackURL=${encodeURIComponent(pathname + (searchStr || ""))}`);
                  return;
                }
                setSearchOpen((v) => !v);
              }}
              className="inline-flex size-10 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
              aria-label={searchOpen ? "Close search" : "Search marketplace"}
              aria-expanded={searchOpen}
            >
              {searchOpen ? <X className="size-5" /> : <Search className="size-5" />}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="hidden size-10 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white sm:inline-flex"
              aria-label="Open app menu"
            >
              <Grid3x3 className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="relative inline-flex size-10 items-center justify-center rounded-full ring-2 ring-white/15 transition hover:ring-[#e3121b]"
              aria-label={user ? "Account and app menu" : "Sign in and app menu"}
            >
              {isPending ? (
                <UserAvatar user={null} className="size-10" />
              ) : (
                <UserAvatar user={user} className="size-10" />
              )}
              {!isPending && !user && (
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#0b0b0c] bg-[#e3121b] px-1.5 text-[8px] font-black uppercase leading-[14px] tracking-wide text-white">
                  Sign in
                </span>
              )}
            </button>
          </div>
        </div>
        <div className="siftah-stripe h-1 w-full" />
        {searchOpen && (
          <div className="siftah-fade border-t border-white/10 bg-[#0b0b0c] px-3 py-3 sm:px-6">
            <ShopSearch className="mx-auto max-w-2xl" autoFocus placeholder="Search computers, gaming, phones…" />
          </div>
        )}
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="App menu">
          <button
            type="button"
            className="siftah-fade absolute inset-0 bg-black/60 backdrop-blur-sm"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="siftah-drawer absolute inset-y-0 right-0 flex w-[min(25rem,92vw)] flex-col overflow-y-auto bg-[#0b0b0c] text-white shadow-2xl">
            <div className="flex items-center justify-between px-4 pt-4">
              <SiftahLogo className="h-12 max-w-[170px]" />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="inline-flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                aria-label="Close menu"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="siftah-stripe mx-4 mt-3 h-1 rounded-full" />

            <div className="space-y-5 p-4 siftah-safe-bottom">
              <AccountPanel onNavigate={() => setMenuOpen(false)} callbackURL={pathname + (searchStr || "")} />

              {/* Inline balance when signed in */}
              {user && (
                <Link
                  to="/account"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3"
                >
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <Wallet className="size-4 text-[#5cc8f2]" />
                    Siftah Credits
                  </span>
                  <span className="text-lg font-black tabular-nums">
                    {credits === null ? "…" : credits}
                  </span>
                </Link>
              )}

              <NavLink
                item={PLATES}
                onClick={() => setMenuOpen(false)}
                className="siftah-tile flex items-center gap-4 overflow-hidden rounded-2xl border-2 border-[#e3121b] bg-gradient-to-br from-[#e3121b] to-[#a80b12] p-4 text-white"
              >
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-[#e3121b] shadow-lg">
                  <PLATES.icon className="size-8" strokeWidth={2.2} />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-xl leading-tight">Siftah Plate Maker</span>
                  <span className="block text-xs text-white/85">True-size 360×124 mm · 78 mm characters · print-ready PDF</span>
                </span>
              </NavLink>

              <div>
                <p className="mb-2 px-1 text-[11px] font-black uppercase tracking-[0.18em] text-white/45">Apps</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {APPS.filter((a) => a !== PLATES).map((item) => {
                    const active = isActive(pathname, item.href);
                    return (
                      <NavLink
                        key={item.href}
                        item={item}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "siftah-tile flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-3 text-center",
                          active && "border-[#e3121b] bg-[#e3121b]/10",
                        )}
                      >
                        <span className={cn("flex size-11 items-center justify-center rounded-xl", TILE_TONE[item.tone ?? "ink"])}>
                          <item.icon className="size-5" strokeWidth={2.2} />
                        </span>
                        <span className="text-xs font-bold leading-tight">{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-white/10 px-1 pt-4 text-xs text-white/55">
                {LEGAL.map((item) => (
                  <NavLink key={item.href} item={item} onClick={() => setMenuOpen(false)} className="hover:text-white">
                    {item.label}
                  </NavLink>
                ))}
                <span>Siftah Solutions · trading as looterscomputas.online</span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
