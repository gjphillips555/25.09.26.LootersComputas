import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiftahChatHead } from "@/components/siftah/chat-head";

/**
 * Standalone Siftah Messenger — opens outside the main site chrome so it fits
 * phones edge-to-edge and can be popped into its own OS window / home-screen app.
 * Query: ?chat=room|people|ai (defaults to people/messages).
 */
export const Route = createFileRoute("/messenger")({
  head: () => ({
    meta: [
      { title: "Siftah Messenger · Room, DMs & Mr CluedUp" },
      { name: "description", content: "Site chat, private messages and Mr CluedUp in a dedicated messenger window." },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
    ],
    links: [
      { rel: "manifest", href: "/messenger/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/brand/siftah-mark.svg" },
    ],
  }),
  component: MessengerPage,
});

function MessengerPage() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const want = url.searchParams.get("chat") || "people";
    const map: Record<string, "room" | "people" | "ai"> = {
      messages: "people",
      people: "people",
      dm: "people",
      room: "room",
      ai: "ai",
    };
    window.dispatchEvent(
      new CustomEvent("siftah:open-chat", { detail: { tab: map[want] ?? "people" } }),
    );
  }, []);

  return (
    <div className="fixed inset-0 z-[80] bg-[#0b0b0c] text-white">
      <div className="flex h-[100dvh] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#5cc8f2]">Siftah</p>
            <h1 className="font-display text-base leading-tight">Messenger</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/"
              className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-bold text-white/80 hover:bg-white/10"
            >
              Site home
            </a>
            <button
              type="button"
              onClick={() => {
                const w = 420;
                const h = 720;
                const left = Math.max(0, Math.round((window.screen.availWidth - w) / 2));
                const top = Math.max(0, Math.round((window.screen.availHeight - h) / 2));
                window.open(
                  window.location.href,
                  "siftah-messenger",
                  `popup=yes,width=${w},height=${h},left=${left},top=${top},resizable=yes`,
                );
              }}
              className="rounded-full bg-[#e3121b] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#ff2a33]"
            >
              Open in own window
            </button>
          </div>
        </header>
        <p className="px-3 py-1.5 text-[11px] text-white/55">
          Tip: on phone, use browser Share → Add to Home Screen for a messenger icon. On desktop, use “Open in own window”.
        </p>
        <div className="relative min-h-0 flex-1 bg-white">
          <SiftahChatHead />
        </div>
      </div>
    </div>
  );
}
