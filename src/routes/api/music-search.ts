import { createFileRoute } from "@tanstack/react-router";

export type MusicHit = { id: string; title: string };

export const Route = createFileRoute("/api/music-search")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
        if (q.length < 2) return Response.json({ results: [] satisfies MusicHit[] });
        try {
          const results = await searchYoutube(q);
          return Response.json({ results });
        } catch {
          return Response.json({ results: [] satisfies MusicHit[] });
        }
      },
    },
  },
});

async function searchYoutube(query: string): Promise<MusicHit[]> {
  const res = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0" },
    body: JSON.stringify({
      context: { client: { clientName: "WEB", clientVersion: "2.20241201.00.00", hl: "en", gl: "US" } },
      query,
    }),
  });
  if (!res.ok) return [];
  const data: unknown = await res.json();
  const hits: MusicHit[] = [];
  const seen = new Set<string>();
  const walk = (node: unknown, depth: number) => {
    if (!node || depth > 18 || hits.length >= 8) return;
    if (typeof node === "object" && node && "videoId" in node) {
      const rec = node as { videoId?: unknown; title?: unknown };
      const id = typeof rec.videoId === "string" ? rec.videoId : "";
      const title = titleOf(rec.title);
      if (id.length === 11 && title && !seen.has(id)) {
        seen.add(id);
        hits.push({ id, title });
      }
    }
    if (Array.isArray(node)) node.forEach((child) => walk(child, depth + 1));
    else if (typeof node === "object" && node) Object.values(node).forEach((child) => walk(child, depth + 1));
  };
  walk(data, 0);
  return hits;
}

function titleOf(title: unknown): string {
  if (typeof title === "string") return title;
  if (title && typeof title === "object" && "runs" in title && Array.isArray((title as { runs: unknown }).runs)) {
    return (title as { runs: { text?: string }[] }).runs.map((run) => run.text ?? "").join("");
  }
  return "";
}
