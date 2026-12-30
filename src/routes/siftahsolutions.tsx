import { useEffect, useState } from "react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { createFileRoute } from "@tanstack/react-router";
import {
  Menu,
  X,
  MessageSquare,
  Printer,
  Home as HomeIcon,
  Gamepad2,
  MapPin,
  Download,
  Globe,
  Tag,
  Car,
} from "lucide-react";

export const Route = createFileRoute("/siftahsolutions")({
  head: () => ({
    meta: [
      { title: "Siftah Solutions" },
      {
        name: "description",
        content:
          "Siftah Solutions tools hub — Arcade, Messenger, Automotive, PinDrop and more.",
      },
    ],
  }),
  component: Home,
});

type Tool = {
  href: string;
  title: string;
  blurb: string;
  icon: React.ReactNode;
  accent: string;
};

const TOOLS: Tool[] = [
  {
    href: "/arcade",
    title: "Siftah Arcade",
    blurb: "Thousands of free browser games. Sign in and play.",
    icon: <Gamepad2 className="size-6" />,
    accent: "bg-[#e3121b]",
  },
  {
    href: "/siftahsolutions/messenger/",
    title: "Siftah Messenger",
    blurb: "Chat rooms, private messages and Siftah AI.",
    icon: <MessageSquare className="size-6" />,
    accent: "bg-[#102b65]",
  },
  {
    href: "/pindrop/",
    title: "PinDrop",
    blurb: "Drop labelled pins on an offline NZ map.",
    icon: <MapPin className="size-6" />,
    accent: "bg-[#102b65]",
  },
  {
    href: "/siftah-downloads",
    title: "Misc downloads",
    blurb: "Fonts, assets and other free downloads.",
    icon: <Download className="size-6" />,
    accent: "bg-[#102b65]",
  },
  {
    href: "/browser",
    title: "Sifta Browser",
    blurb: "Custom browser builds and video slots.",
    icon: <Globe className="size-6" />,
    accent: "bg-[#102b65]",
  },
];

const AUTO = [
  { href: "/plates/index.html", title: "Plate Maker", icon: <Printer className="size-5" /> },
  { href: "/labelmaker/", title: "Label Maker", icon: <Tag className="size-5" /> },
  { href: "/auto", title: "Auto", icon: <Car className="size-5" /> },
  { href: "/auto/rego", title: "Rego", icon: <Car className="size-5" /> },
  { href: "/auto/vin", title: "VIN", icon: <Car className="size-5" /> },
  { href: "/auto/parts", title: "Parts", icon: <Car className="size-5" /> },
  { href: "/auto/sell", title: "Sell", icon: <Car className="size-5" /> },
  { href: "/auto/yard", title: "Yard", icon: <Car className="size-5" /> },
];

function Home() {
  const [menu, setMenu] = useState(false);
  const { user } = useCurrentUserState();
  const [owner, setOwner] = useState(false);

  useEffect(() => {
    let active = true;
    setOwner(false);
    if (user && !user.isDevFallback) {
      fetch("/api/admin?op=ping", { cache: "no-store" })
        .then((r) => {
          if (active) setOwner(r.ok);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [user?.id]);

  return (
    <main className="relative min-h-dvh bg-[#111014] text-white">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/15 bg-[#111014]/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-[#e3121b] px-4 py-2.5 font-bold text-white"
          aria-label={menu ? "Close menu" : "Open menu"}
          aria-expanded={menu}
          aria-controls="siftah-solutions-menu"
          onClick={() => setMenu((v) => !v)}
        >
          {menu ? <X className="size-5" /> : <Menu className="size-5" />}
          Menu
        </button>
        <a href="/" className="text-sm font-semibold text-white/80 hover:text-white">
          ← Choose destination
        </a>
      </header>

      {menu && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenu(false)}
            className="fixed inset-0 z-30 bg-black/60"
          />
          <nav
            id="siftah-solutions-menu"
            aria-label="Siftah Solutions apps"
            className="fixed left-3 top-3 z-40 max-h-[calc(100dvh-1.5rem)] w-[min(22rem,calc(100vw-1.5rem))] overflow-auto rounded-2xl border border-white/25 bg-[#19191e] p-4 text-left shadow-2xl"
            onKeyDown={(e) => {
              if (e.key === "Escape") setMenu(false);
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <strong>Siftah Solutions</strong>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMenu(false)}
                className="rounded-lg p-2"
              >
                <X className="size-5" />
              </button>
            </div>
            {TOOLS.slice(0, 2).map((t) => (
              <a
                key={t.href}
                href={t.href}
                className={`mb-3 flex items-center gap-3 rounded-xl ${t.accent} p-4 font-bold`}
              >
                {t.icon}
                {t.title}
              </a>
            ))}
            <details className="mb-3 rounded-xl border border-white/20 bg-[#0e1a38]" open>
              <summary className="flex cursor-pointer items-center gap-3 p-4 font-black">
                <Car className="size-5" />
                Automotive
              </summary>
              <div className="px-3 pb-3">
                {AUTO.map((t) => (
                  <a
                    key={t.href}
                    href={t.href}
                    className="mb-2 flex items-center gap-3 rounded-xl bg-[#102b65] p-3 font-bold last:mb-0"
                  >
                    {t.icon}
                    {t.title}
                  </a>
                ))}
              </div>
            </details>
            {TOOLS.slice(2).map((t) => (
              <a
                key={t.href}
                href={t.href}
                className={`mb-3 flex items-center gap-3 rounded-xl ${t.accent} p-4 font-bold`}
              >
                {t.icon}
                {t.title}
              </a>
            ))}
            {owner && (
              <>
                <a href="/admin" className="mb-3 flex items-center gap-3 rounded-xl bg-[#e3121b] p-4 font-bold">
                  Admin settings
                </a>
                <a href="/store-admin" className="mb-3 flex items-center gap-3 rounded-xl border border-white/20 p-4">
                  Manage products & downloads
                </a>
              </>
            )}
            <a href="/" className="flex items-center gap-3 rounded-xl border border-white/20 p-4">
              <HomeIcon className="size-5" />
              Choose destination
            </a>
          </nav>
        </>
      )}

      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-8 px-4 py-10 text-center sm:px-6">
        <img
          src="/brand/entrance-siftah-hd.avif"
          alt="Siftah Solutions"
          className="w-full max-w-3xl rounded-2xl shadow-2xl shadow-black/40"
        />
        <div className="space-y-2">
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Welcome to Siftah Solutions</h1>
          <p className="mx-auto max-w-xl text-white/70">
            Tools, makers and the Arcade — all under one roof. Car tools live under Automotive in the menu.
          </p>
        </div>
        <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((t) => (
            <a
              key={t.href}
              href={t.href}
              className="group flex flex-col items-start gap-3 rounded-2xl border border-white/15 bg-[#19191e] p-5 text-left transition hover:border-white/35 hover:bg-[#1f1f26]"
            >
              <span className={`inline-flex size-11 items-center justify-center rounded-xl ${t.accent} text-white`}>
                {t.icon}
              </span>
              <span className="text-lg font-black group-hover:underline">{t.title}</span>
              <span className="text-sm text-white/60">{t.blurb}</span>
            </a>
          ))}
          <a
            href="/plates/index.html"
            className="group flex flex-col items-start gap-3 rounded-2xl border border-white/15 bg-[#19191e] p-5 text-left transition hover:border-white/35 hover:bg-[#1f1f26]"
          >
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-[#e3121b] text-white">
              <Car className="size-6" />
            </span>
            <span className="text-lg font-black group-hover:underline">Automotive</span>
            <span className="text-sm text-white/60">Plates, labels, rego, VIN, parts, sell and yard.</span>
          </a>
        </div>
      </div>
    </main>
  );
}
