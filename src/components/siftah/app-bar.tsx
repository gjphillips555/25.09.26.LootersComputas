import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Wallet, X } from "lucide-react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { cn } from "@/lib/utils";
import { AccountPanel } from "./account-panel";
import { SiftahLogo, SIFTAH_LOGO_SRC } from "./brand";
import { APPS, EARTH, LEGAL, PLATES, isActive, type NavItem } from "./nav";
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
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[150%] overflow-hidden">
        {Array.from({ length: 16 }, (_, i) => (
          <span
            key={i}
            className="absolute top-0 size-1 rounded-full bg-white shadow-[0_0_4px_#fff]"
            style={{
              left: `${4 + ((i * 13) % 92)}%`,
              animation: `admin-snow ${2.8 + (i % 5) * 0.4}s linear ${i * 0.18}s infinite`,
            }}
          />
        ))}
        <span className="absolute bottom-1 right-0 flex h-[78%] w-[30%] items-end justify-center">
          <svg viewBox="0 0 80 110" className="h-full w-full">
            <polygon points="40,4 68,42 58,42 78,72 16,72 32,42 12,42" fill="#1f7a3a" />
            <polygon points="40,18 60,46 20,46" fill="#2f9a4a" />
            <rect x="34" y="72" width="12" height="14" fill="#6b3a1f" />
            <circle cx="40" cy="8" r="3" fill="#e6bd55">
              <animate attributeName="opacity" values="1;0.35;1" dur="1.2s" repeatCount="indefinite" />
            </circle>
            {[
              [28, 30, "#e3121b"],
              [50, 28, "#5cc8f2"],
              [36, 46, "#e6bd55"],
              [54, 50, "#fff"],
              [24, 58, "#5cc8f2"],
              [46, 64, "#e3121b"],
            ].map(([x, y, fill]) => (
              <circle key={`${x}-${y}`} cx={x as number} cy={y as number} r="2.2" fill={fill as string}>
                <animate attributeName="opacity" values="0.35;1;0.35" dur="1.6s" repeatCount="indefinite" />
              </circle>
            ))}
            {(
              [
                ["E", 22, 38],
                ["B", 58, 40],
                ["G", 30, 62],
                ["S", 52, 66],
              ] as const
            ).map(([letter, x, y]) => (
              <g key={letter}>
                <circle cx={x} cy={y} r="6" fill="#7a1020" stroke="#e6bd55" strokeWidth="0.8" />
                <text x={x} y={y + 2.4} textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">
                  {letter}
                </text>
              </g>
            ))}
          </svg>
        </span>
      </span>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-7 overflow-hidden">
        <svg viewBox="0 0 92 28" className="absolute bottom-0 h-7 w-[92px] animate-[logo-train_7s_linear_infinite]">
          <rect x="2" y="10" width="28" height="12" rx="2" fill="#e3121b" />
          <rect x="8" y="4" width="12" height="8" rx="1" fill="#1a1a1a" />
          <rect x="10" y="6" width="5" height="4" fill="#5cc8f2" />
          <rect x="32" y="12" width="22" height="10" rx="1" fill="#1f7a3a" />
          <rect x="56" y="12" width="22" height="10" rx="1" fill="#e6bd55" />
          <circle cx="10" cy="23" r="3" fill="#111" />
          <circle cx="24" cy="23" r="3" fill="#111" />
          <circle cx="40" cy="23" r="3" fill="#111" />
          <circle cx="70" cy="23" r="3" fill="#111" />
          <circle cx="18" cy="4" r="2" fill="#ddd" opacity="0.8" />
        </svg>
      </span>
      {admin ? (
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-1 left-0 z-20 h-9 w-11">
          <svg viewBox="0 0 64 48" className="h-full w-full drop-shadow">
            <ellipse cx="34" cy="32" rx="18" ry="11" fill="#c4121a" />
            <circle cx="16" cy="24" r="11" fill="#e3121b" />
            <ellipse cx="8" cy="14" rx="5" ry="7" fill="#9d0e14" />
            <ellipse cx="20" cy="12" rx="4" ry="6" fill="#9d0e14" />
            <ellipse cx="10" cy="27" rx="6" ry="4" fill="#f4d2c4" />
            <circle cx="7" cy="27" r="1.6" fill="#1a1a1a" />
            <circle cx="12" cy="20" r="1.3" fill="#111" />
            <circle cx="18" cy="19" r="1.3" fill="#111" />
            <path d="M48 30c4 1 8 6 6 10" stroke="#9d0e14" strokeWidth="3" fill="none" strokeLinecap="round" />
          </svg>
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
        @keyframes admin-snow {
          0% { transform: translateY(-6px); opacity: 0; }
          15% { opacity: 0.95; }
          100% { transform: translateY(140px); opacity: 0; }
        }
        @keyframes logo-train {
          0% { transform: translateX(-110%); }
          100% { transform: translateX(340%); }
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

/** App-style top bar (black, animated brand logo) + slide-out app drawer. */
export function SiftahAppBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const { user, isPending } = useCurrentUserState();
  const { pathname, searchStr } = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Static pages (site-header.js) send their "Menu" tab here as /?menu=1.
  useEffect(() => {
    const u = new URL(window.location.href);
    if (u.searchParams.get("menu") !== "1") return;
    u.searchParams.delete("menu");
    window.history.replaceState(null, "", u.pathname + u.search + u.hash);
    setMenuOpen(true);
  }, []);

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
        <div className="relative mx-auto flex h-[64px] max-w-6xl items-center overflow-visible px-3 sm:h-[72px] sm:px-5">
          <Link to="/" className="absolute inset-y-0 left-2 z-30 flex items-start sm:left-3" aria-label="Siftah Solutions home">
            <span className="flex rounded-b-2xl border border-transparent bg-transparent px-2 pt-1.5 pb-3 shadow-none">
              <HeaderLogo />
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="relative z-40 ml-auto inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] py-1 pl-1 pr-3 text-xs font-bold text-white shadow-lg transition hover:border-[#e3121b] hover:bg-white/10 sm:h-11 sm:gap-2.5 sm:pr-4 sm:text-sm"
            aria-label={user ? "Open account menu" : "Sign in or sign up"}
          >
            <UserAvatar user={isPending ? null : user} className="size-8 shrink-0 sm:size-9" />
            <span className="whitespace-nowrap">{user ? "Account" : "Sign in / Sign up"}</span>
          </button>
        </div>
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

              <NavLink
                item={EARTH}
                onClick={() => setMenuOpen(false)}
                className="siftah-tile flex items-center gap-4 overflow-hidden rounded-2xl border border-[#5cc8f2]/40 bg-[#071018] p-4 text-white"
              >
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#5cc8f2] text-[#0b0b0c] shadow-lg">
                  <EARTH.icon className="size-8" strokeWidth={2.2} />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-xl leading-tight">Earth</span>
                  <span className="block text-xs text-white/80">Satellite globe · zoom from orbit to rooftops</span>
                </span>
              </NavLink>

              <div>
                <p className="mb-2 px-1 text-[11px] font-black uppercase tracking-[0.18em] text-white/45">Apps</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {APPS.filter((a) => a !== PLATES && a !== EARTH).map((item) => {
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
