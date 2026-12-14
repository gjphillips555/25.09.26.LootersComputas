import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";

/**
 * Messenger route. The chat itself is the site-wide dock (SiftahChatHead):
 * full height under the header, right half on desktop, and a transparent
 * half-width bar beside the music player when minimized.
 * ?source=app marks the installed PWA entry so we hide site chrome.
 */
export const Route = createFileRoute("/messenger")({
  head: () => ({
    meta: [
      { title: "Siftah Messenger · Room, DMs & Mr CluedUp" },
      { name: "description", content: "Site chat, private messages and Mr CluedUp." },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#e3121b" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Messenger" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
    ],
    links: [
      { rel: "manifest", href: "/messenger/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-icon.png" },
    ],
  }),
  component: MessengerPage,
});

function MessengerPage() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("source") === "app") {
      document.documentElement.classList.add("messenger-app");
    }
    const want = url.searchParams.get("chat") || "people";
    const map: Record<string, "room" | "people" | "ai"> = {
      messages: "people",
      people: "people",
      dm: "people",
      room: "room",
      ai: "ai",
    };
    window.dispatchEvent(new CustomEvent("siftah:open-chat", { detail: { tab: map[want] ?? "people" } }));

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/messenger-sw.js", { scope: "/messenger" }).catch(() => {});
    }
  }, []);

  return (
    <main className="mx-auto flex min-h-[50dvh] max-w-lg flex-col justify-end px-4 py-8 text-[#0b0b0c]">
      <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#e3121b]">Siftah</p>
      <h1 className="font-display text-3xl">Messenger</h1>
      <p className="mt-2 max-w-sm text-sm text-[#55555c]">
        Room, private messages, and Mr CluedUp. Minimize it and it sits on the right, next to the music
        player. On Android, use Install in the chat header to add it to your home screen.
      </p>
    </main>
  );
}
