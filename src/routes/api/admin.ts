import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";
import { getAdminAccess, OWNER_EMAIL } from "@/lib/admin.server";

const ALLOWED_MODELS = [
  "huihui-ai/Huihui-Qwen3.5-27B-abliterated:featherless-ai",
  "google/gemma-3-12b-it:deepinfra",
  "meta-llama/Llama-3.3-70B-Instruct:novita",
  "Qwen/Qwen3.5-9B:deepinfra",
] as const;

const DEFAULT_FLAGS: Record<string, boolean> = {
  marketplace_enabled: true,
  listings_enabled: true,
  guest_siftah: true,
  siftah_enabled: true,
  new_signups: true,
  sell_page: true,
};

async function ensureHfTokenColumn(sql: Awaited<ReturnType<typeof getSql>>) {
  try {
    await sql.query(
      `alter table siftah_admin_settings add column if not exists hf_token text`,
    );
  } catch {
    /* column may already exist */
  }
}

function maskToken(token: string | null | undefined) {
  const t = (token || "").trim();
  if (!t) return { configured: false as const, hint: null as string | null };
  if (t.length <= 8) return { configured: true as const, hint: "••••" };
  return { configured: true as const, hint: `${t.slice(0, 4)}…${t.slice(-4)}` };
}

export const Route = createFileRoute("/api/admin")({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        try {
          const admin = await getAdminAccess();
          if (!admin) return json({ error: "Admin access required." }, 403);
          if (new URL(request.url).searchParams.get("op") === "ping") return json({ ok: true });
          const sql = await getSql();
          try {
            await sql.query(
              `alter table siftah_admin_settings
                 add column if not exists feature_flags jsonb not null default $1::jsonb`,
              [JSON.stringify(DEFAULT_FLAGS)],
            );
          } catch {
            /* column may already exist */
          }
          await ensureHfTokenColumn(sql);
          const [counts] = await sql.query(
            `select
              (select count(*)::int from "user") as members,
              (select count(*)::int from "user" where "createdAt" >= now() - interval '7 days') as new_members_7d,
              (select count(*)::int from "session" where "expiresAt" > now()) as active_sessions,
              (select count(*)::int from site_visit_events where created_at >= now() - interval '24 hours') as visits_24h,
              (select count(distinct visitor_id)::int from site_visit_events where created_at >= now() - interval '24 hours') as visitors_24h,
              (select count(*)::int from siftah_credit_accounts) as credit_accounts,
              (select coalesce(sum(balance),0)::int from siftah_credit_accounts) as credits_outstanding,
              (select count(*)::int from listings) as listings_total,
              (select count(*)::int from listings where status = 'active') as listings_active,
              (select count(*)::int from listings where status = 'sold') as listings_sold,
              (select count(*)::int from listings where status = 'withdrawn') as listings_withdrawn,
              (select count(*)::int from deals) as deals_total,
              (select count(*)::int from deals where status = 'pending') as deals_pending,
              (select count(*)::int from profiles where paypal_payer_id is not null or paypal_email is not null) as paypal_connected`,
          );
          const [settings] = await sql.query("select * from siftah_admin_settings where id = 1");
          const flags =
            settings?.feature_flags && typeof settings.feature_flags === "object"
              ? { ...DEFAULT_FLAGS, ...settings.feature_flags }
              : DEFAULT_FLAGS;
          const admins = await sql.query("select email, role, created_at from siftah_admins order by role, email");
          const members = await sql.query(
            `select u.id, u.name, u.email, u."emailVerified" as email_verified, u."createdAt" as joined_at,
                    (select max(s."createdAt") from "session" s where s."userId" = u.id) as last_seen,
                    coalesce(us.super_saiyan_used,0)::int as super_saiyan_used,
                    coalesce(us.siftah_used,0)::int as siftah_used,
                    us.cooldown_until,
                    coalesce(ca.balance,0)::int as siftah_credits,
                    coalesce(ust.enabled,true) as siftah_enabled,
                    ust.model_override, ust.free_super_saiyan, ust.free_siftah, ust.cooldown_hours,
                    coalesce(ust.features,'{}'::jsonb) as features,
                    exists(select 1 from profiles p where p.user_id = u.id and (p.paypal_payer_id is not null or p.paypal_email is not null)) as paypal_connected
               from "user" u
               left join siftah_usage us on us.user_id = u.id
               left join siftah_credit_accounts ca on ca.user_id = u.id
               left join siftah_user_settings ust on ust.user_id = u.id
              order by u."createdAt" desc limit 200`,
          );
          const visits = await sql.query(
            `select path, count(*)::int as views
               from site_visit_events where created_at >= now() - interval '7 days'
              group by path order by views desc limit 12`,
          );
          const listings = await sql.query(
            `select l.id, l.title, l.category, l.condition, l.price_nzd, l.status, l.location,
                    l.created_at, l.updated_at, u.email as seller_email, u.name as seller_name
               from listings l
               join "user" u on u.id = l.user_id
              order by l.created_at desc
              limit 100`,
          );
          const deals = await sql.query(
            `select d.id, d.listing_id, d.deal_type, d.offer_price_nzd, d.status, d.created_at,
                    l.title as listing_title, u.email as from_email
               from deals d
               join listings l on l.id = d.listing_id
               join "user" u on u.id = d.from_user_id
              order by d.created_at desc
              limit 50`,
          );

          const dbToken = typeof settings?.hf_token === "string" ? settings.hf_token.trim() : "";
          const envToken = (process.env.HUGGINGFACE_API_TOKEN || process.env.HF_TOKEN || "").trim();
          const tokenMask = maskToken(dbToken || envToken);
          const hfTokenSource = dbToken
            ? "database"
            : envToken
              ? "env"
              : "none";

          const { hf_token: _omit, ...safeSettings } = settings || {};

          return json({
            admin,
            stats: counts,
            settings: { ...safeSettings, feature_flags: flags },
            featureFlags: flags,
            admins,
            members,
            topPages: visits,
            listings,
            deals,
            models: ALLOWED_MODELS,
            hfToken: {
              configured: tokenMask.configured,
              hint: tokenMask.hint,
              source: hfTokenSource,
            },
          });
        } catch (error) {
          return json({ error: error instanceof Error ? error.message : "Could not load admin dashboard." }, 500);
        }
      },
      POST: async ({ request }) => {
        try {
          const origin = request.headers.get("origin");
          if (origin && origin !== new URL(request.url).origin) return json({ error: "Invalid request origin." }, 403);
          const admin = await getAdminAccess();
          if (!admin) return json({ error: "Admin access required." }, 403);
          const body = await request.json().catch(() => ({})) as Record<string, unknown>;
          const sql = await getSql();

          if (body.action === "add_admin" || body.action === "remove_admin") {
            if (admin.role !== "owner") {
              return json({ error: "Only the owner can manage the admin allowlist." }, 403);
            }
            const targetEmail = String(body.email || "").trim().toLowerCase();
            if (!targetEmail || !targetEmail.includes("@")) {
              return json({ error: "Valid email required." }, 400);
            }
            if (targetEmail === OWNER_EMAIL) {
              return json({ error: "The owner account cannot be removed or demoted." }, 400);
            }
            if (body.action === "add_admin") {
              await sql.query(
                `insert into siftah_admins (email, role) values ($1, 'admin')
                 on conflict (email) do update set role = 'admin'`,
                [targetEmail],
              );
              return json({ success: true });
            }
            await sql.query(`delete from siftah_admins where lower(email) = $1 and role <> 'owner'`, [targetEmail]);
            return json({ success: true });
          }

          if (body.action === "update_defaults") {
            const model = String(body.defaultSuperModel || "");
            const fallback = Array.isArray(body.fallbackModels)
              ? body.fallbackModels.filter(
                  (m): m is string => typeof m === "string" && ALLOWED_MODELS.includes(m as (typeof ALLOWED_MODELS)[number]),
                )
              : [];
            const freeSuper = clampInt(body.freeSuperSaiyan, 0, 100);
            const freeSiftah = clampInt(body.freeSiftah, 0, 100);
            const cooldown = clampInt(body.cooldownHours, 0, 168);
            if (!ALLOWED_MODELS.includes(model as (typeof ALLOWED_MODELS)[number])) {
              return json({ error: "Choose a supported model." }, 400);
            }
            if (!fallback.length) return json({ error: "Select at least one fallback model." }, 400);
            await sql.query(
              `update siftah_admin_settings set default_super_model=$1, fallback_models=$2::jsonb,
                 free_super_saiyan=$3, free_siftah=$4, cooldown_hours=$5,
                 guest_enabled=$6, updated_at=now() where id=1`,
              [model, JSON.stringify(fallback), freeSuper, freeSiftah, cooldown, body.guestEnabled !== false],
            );
            return json({ success: true });
          }

          if (body.action === "update_hf_token") {
            await ensureHfTokenColumn(sql);
            const clear = body.clear === true;
            if (clear) {
              await sql.query(
                `update siftah_admin_settings set hf_token = null, updated_at = now() where id = 1`,
              );
              return json({ success: true, cleared: true });
            }
            const token = String(body.token || "").trim();
            if (!token) {
              return json({ error: "Paste a Hugging Face token, or choose Clear." }, 400);
            }
            if (token.length < 10 || token.length > 500) {
              return json({ error: "That does not look like a valid Hugging Face token." }, 400);
            }
            if (!/^hf_[A-Za-z0-9._\-]+$/.test(token) && !/^[A-Za-z0-9._\-]{20,}$/.test(token)) {
              return json({ error: "Token format looks invalid. Use a token from huggingface.co/settings/tokens." }, 400);
            }
            await sql.query(
              `update siftah_admin_settings set hf_token = $1, updated_at = now() where id = 1`,
              [token],
            );
            const masked = maskToken(token);
            return json({ success: true, hint: masked.hint });
          }

          if (body.action === "update_feature_flags") {
            const incoming =
              body.flags && typeof body.flags === "object" && !Array.isArray(body.flags)
                ? (body.flags as Record<string, unknown>)
                : {};
            const next: Record<string, boolean> = { ...DEFAULT_FLAGS };
            for (const key of Object.keys(DEFAULT_FLAGS)) {
              if (key in incoming) next[key] = incoming[key] !== false;
            }
            try {
              await sql.query(
                `alter table siftah_admin_settings
                   add column if not exists feature_flags jsonb not null default $1::jsonb`,
                [JSON.stringify(DEFAULT_FLAGS)],
              );
            } catch {
              /* ignore */
            }
            await sql.query(
              `update siftah_admin_settings set feature_flags = $1::jsonb, updated_at = now() where id = 1`,
              [JSON.stringify(next)],
            );
            return json({ success: true, flags: next });
          }

          if (body.action === "update_member") {
            const userId = typeof body.userId === "string" ? body.userId : "";
            if (!userId) return json({ error: "Missing member id." }, 400);
            const enabled = body.enabled !== false;
            const model = body.modelOverride ? String(body.modelOverride) : null;
            if (model && !ALLOWED_MODELS.includes(model as (typeof ALLOWED_MODELS)[number])) {
              return json({ error: "Unsupported model." }, 400);
            }
            const freeSuper = body.freeSuperSaiyan == null ? null : clampInt(body.freeSuperSaiyan, 0, 100);
            const freeSiftah = body.freeSiftah == null ? null : clampInt(body.freeSiftah, 0, 100);
            const cooldown = body.cooldownHours == null ? null : clampInt(body.cooldownHours, 0, 168);
            const features =
              body.features && typeof body.features === "object" && !Array.isArray(body.features)
                ? JSON.stringify(body.features)
                : "{}";
            await sql.query(
              `insert into siftah_user_settings (user_id, enabled, model_override, free_super_saiyan, free_siftah, cooldown_hours, features, updated_at)
               values ($1,$2,$3,$4,$5,$6,$7::jsonb,now())
               on conflict (user_id) do update set enabled=excluded.enabled, model_override=excluded.model_override,
                 free_super_saiyan=excluded.free_super_saiyan, free_siftah=excluded.free_siftah,
                 cooldown_hours=excluded.cooldown_hours, features=excluded.features, updated_at=now()`,
              [userId, enabled, model, freeSuper, freeSiftah, cooldown, features],
            );
            return json({ success: true });
          }

          if (body.action === "bulk_members_siftah") {
            const ids = Array.isArray(body.userIds)
              ? body.userIds.filter((id): id is string => typeof id === "string" && id.length > 0)
              : [];
            if (!ids.length) return json({ error: "Select at least one member." }, 400);
            const enabled = body.enabled !== false;
            for (const userId of ids.slice(0, 100)) {
              await sql.query(
                `insert into siftah_user_settings (user_id, enabled, updated_at)
                 values ($1,$2,now())
                 on conflict (user_id) do update set enabled=excluded.enabled, updated_at=now()`,
                [userId, enabled],
              );
            }
            return json({ success: true, count: ids.length });
          }

          if (body.action === "set_listing_status") {
            const listingId = typeof body.listingId === "string" ? body.listingId : "";
            const status = String(body.status || "");
            if (!listingId) return json({ error: "Missing listing id." }, 400);
            if (!["active", "sold", "withdrawn"].includes(status)) {
              return json({ error: "Status must be active, sold, or withdrawn." }, 400);
            }
            await sql.query(`update listings set status = $1, updated_at = now() where id = $2`, [
              status,
              listingId,
            ]);
            return json({ success: true });
          }

          if (body.action === "bulk_listing_status") {
            const ids = Array.isArray(body.listingIds)
              ? body.listingIds.filter((id): id is string => typeof id === "string" && id.length > 0)
              : [];
            const status = String(body.status || "");
            if (!ids.length) return json({ error: "Select at least one listing." }, 400);
            if (!["active", "sold", "withdrawn"].includes(status)) {
              return json({ error: "Status must be active, sold, or withdrawn." }, 400);
            }
            await sql.query(
              `update listings set status = $1, updated_at = now() where id = any($2::text[])`,
              [status, ids.slice(0, 100)],
            );
            return json({ success: true, count: ids.length });
          }

          return json({ error: "Unknown admin action." }, 400);
        } catch (error) {
          return json({ error: error instanceof Error ? error.message : "Admin action failed." }, 500);
        }
      },
    },
  },
});

function clampInt(value: unknown, min: number, max: number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
