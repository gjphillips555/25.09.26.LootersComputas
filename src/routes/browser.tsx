import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { ArrowLeft, ArrowRight, ExternalLink, Globe, RotateCw } from "lucide-react";

export const Route = createFileRoute("/browser")({
  head: () => ({
    meta: [
      { title: "Siftah Browser · Browse the web inside the site" },
      { name: "description", content: "In-site browser tab with address bar. Some sites block embedding — use Open outside when that happens." },
    ],
  }),
  component: BrowserPage,
});

const START = "https://www.looterscomputas.online/";

function BrowserPage() {
  const [draft, setDraft] = useState(START);
  const [src, setSrc] = useState(START);
  const [history, setHistory] = useState<string[]>([START]);
  const [idx, setIdx] = useState(0);

  function normalize(raw: string) {
    const t = raw.trim();
    if (!t) return START;
    if (/^https?:\/\//i.test(t)) return t;
    if (t.includes(".") && !t.includes(" ")) return `https://${t}`;
    return `https://duckduckgo.com/?q=${encodeURIComponent(t)}`;
  }

  function go(url: string, push = true) {
    const next = normalize(url);
    setDraft(next);
    setSrc(next);
    if (push) {
      setHistory((h) => {
        const cut = h.slice(0, idx + 1);
        cut.push(next);
        return cut;
      });
      setIdx((i) => i + 1);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    go(draft);
  }

  function back() {
    if (idx <= 0) return;
    const i = idx - 1;
    setIdx(i);
    setDraft(history[i]);
    setSrc(history[i]);
  }

  function forward() {
    if (idx >= history.length - 1) return;
    const i = idx + 1;
    setIdx(i);
    setDraft(history[i]);
    setSrc(history[i]);
  }

  return (
    <AppShell>
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-0 py-2 sm:px-2">
        <header className="space-y-1 px-4 sm:px-0">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#5cc8f2]">Siftah · Browser</p>
          <h1 className="font-display text-2xl text-[#0b0b0c] sm:text-3xl">Siftah Browser</h1>
          <p className="text-sm text-[#55555c]">
            Browse the web in this tab. Some sites refuse to load inside a frame — use <strong>Open outside</strong> for those.
          </p>
        </header>

        <div className="flex flex-col overflow-hidden rounded-2xl border-2 border-[#0b0b0c] bg-white shadow-[4px_4px_0_#0b0b0c]">
          <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-1.5 border-b-2 border-[#0b0b0c] bg-[#0b0b0c] p-2">
            <button type="button" onClick={back} disabled={idx <= 0} className="grid size-9 place-items-center rounded-full text-white/80 hover:bg-white/10 disabled:opacity-30" aria-label="Back">
              <ArrowLeft className="size-4" />
            </button>
            <button type="button" onClick={forward} disabled={idx >= history.length - 1} className="grid size-9 place-items-center rounded-full text-white/80 hover:bg-white/10 disabled:opacity-30" aria-label="Forward">
              <ArrowRight className="size-4" />
            </button>
            <button type="button" onClick={() => go(src, false)} className="grid size-9 place-items-center rounded-full text-white/80 hover:bg-white/10" aria-label="Reload">
              <RotateCw className="size-4" />
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3 py-1.5">
              <Globe className="size-4 shrink-0 text-[#55555c]" />
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-sm text-[#0b0b0c] outline-none"
                placeholder="Search or enter address"
                aria-label="Address"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </div>
            <button type="submit" className="rounded-full bg-[#e3121b] px-4 py-2 text-xs font-bold text-white hover:bg-[#ff2a33]">
              Go
            </button>
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-white/25 px-3 py-2 text-xs font-bold text-white hover:bg-white/10"
            >
              Open outside <ExternalLink className="size-3.5" />
            </a>
          </form>
          <iframe
            key={src}
            title="Siftah Browser"
            src={src}
            className="h-[min(70dvh,720px)] w-full bg-[#f4f4f5]"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </AppShell>
  );
}
