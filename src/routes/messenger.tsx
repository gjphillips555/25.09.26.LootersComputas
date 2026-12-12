import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";

/**
 * Messenger route. The chat itself is the site-wide dock (SiftahChatHead):
 * full height under the header, right half on desktop, and a transparent
 * half-width bar beside the music player when minimized.
 */
export const Route = createFileRoute("/messenger")({
  head: () => ({
    meta: [
      { title: "Siftah Messenger · Room, DMs & Mr CluedUp" },
      { name: "description", content: "Site chat, private messages and Mr CluedUp." },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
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
    window.dispatchEvent(new CustomEvent("siftah:open-chat", { detail: { tab: map[want] ?? "people" } }));
  }, []);

  return (
    <main className="mx-auto flex min-h-[50dvh] max-w-lg flex-col justify-end px-4 py-8 text-[#0b0b0c]">
      <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#e3121b]">Siftah</p>
      <h1 className="font-display text-3xl">Messenger</h1>
      <p className="mt-2 max-w-sm text-sm text-[#55555c]">
        Room, private messages, and Mr CluedUp. Minimize it and it sits on the right, next to the music player.
      </p>
    </main>
  );
}
