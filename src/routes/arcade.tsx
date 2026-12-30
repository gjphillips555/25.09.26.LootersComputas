import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/arcade")({
  head: () => ({
    meta: [
      { title: "Siftah Arcade | Siftah Solutions" },
      {
        name: "description",
        content: "Thousands of free browser games from Looters Computas / Siftah Solutions.",
      },
    ],
  }),
  component: ArcadePage,
});

/** Full-viewport arcade — no old AppShell header/footer. Back link to the hub. */
function ArcadePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[#0b0b0c]">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
        <a
          href="/siftahsolutions"
          className="text-sm font-bold text-[#5cc8f2] hover:underline"
        >
          ← Siftah Solutions
        </a>
        <span className="text-xs font-black uppercase tracking-widest text-white/50">
          Arcade
        </span>
      </div>
      <iframe
        src="/arcade.html"
        title="Siftah Arcade"
        className="block w-full flex-1 border-0"
        style={{ minHeight: "calc(100dvh - 2.75rem)" }}
      />
    </div>
  );
}
