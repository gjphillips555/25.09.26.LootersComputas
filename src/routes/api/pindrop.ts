import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/verify.server";

type Pin = {
  id: string; lat: number; lng: number; emoji?: string; label?: string;
  color?: string; note?: string; collected?: boolean; created?: number; updated?: number;
};

export const Route = createFileRoute("/api/pindrop")({
  server: {
    handlers: {
      GET: async () => {
        const session = await getSessionUser().catch(() => null);
        if (!session) return json({ error: "Sign in to sync your PinDrop pins.", code: "AUTH_REQUIRED" }, 401);
        const sql = await getSql();
        const [row] = await sql.query<{ pins: Pin[] }>(
          "select pins from pindrop_user_pins where user_id = $1",
          [session.id],
        );
        return json({ accountId: session.id, pins: Array.isArray(row?.pins) ? row.pins : [] });
      },
      PUT: async ({ request }) => {
        const session = await getSessionUser().catch(() => null);
        if (!session) return json({ error: "Sign in to sync your PinDrop pins.", code: "AUTH_REQUIRED" }, 401);
        const raw = await request.text();
        if (raw.length > 1_500_000) return json({ error: "Pin collection is too large to sync." }, 413);
        let body: { pins?: unknown };
        try { body = JSON.parse(raw) as { pins?: unknown }; }
        catch { return json({ error: "Invalid JSON." }, 400); }
        if (!Array.isArray(body.pins) || body.pins.length > 3000) {
          return json({ error: "Send a valid list of up to 3,000 pins." }, 400);
        }
        const pins: Pin[] = [];
        for (const value of body.pins) {
          if (!value || typeof value !== "object") continue;
          const p = value as Record<string, unknown>;
          const lat = Number(p.lat), lng = Number(p.lng);
          if (typeof p.id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(p.id) ||
              !Number.isFinite(lat) || lat < -90 || lat > 90 ||
              !Number.isFinite(lng) || lng < -180 || lng > 180) continue;
          pins.push({
            id: p.id, lat, lng,
            emoji: typeof p.emoji === "string" ? p.emoji.slice(0, 16) : "📌",
            label: typeof p.label === "string" ? p.label.slice(0, 60) : "",
            color: typeof p.color === "string" && /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#000000",
            note: typeof p.note === "string" ? p.note.slice(0, 500) : "",
            collected: p.collected === true,
            created: Number.isFinite(Number(p.created)) ? Number(p.created) : Date.now(),
            updated: Number.isFinite(Number(p.updated)) ? Number(p.updated) : Date.now(),
          });
        }
        const sql = await getSql();
        await sql.query(
          `insert into pindrop_user_pins (user_id, pins, updated_at)
           values ($1, $2::jsonb, now())
           on conflict (user_id) do update set pins = excluded.pins, updated_at = now()`,
          [session.id, JSON.stringify(pins)],
        );
        return json({ ok: true, accountId: session.id, count: pins.length });
      },
    },
  },
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store, private" },
  });
}
