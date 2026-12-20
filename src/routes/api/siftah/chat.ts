import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/verify.server";
import { getCreditBalance } from "@/lib/paypal.server";

type ChatMessage = { role: "user" | "assistant"; content: string };
type Body = {
  action?: "status" | "chat" | "guest" | "media_access";
  messages?: ChatMessage[];
  /** Messenger CluedUp pane sends a single message + history */
  message?: string;
  history?: ChatMessage[];
  persona?: "siftah" | "dexter" | "super-saiyan";
};
type Stage = "super_saiyan" | "siftah" | "paid" | "admin";

const GUEST_COOKIE = "siftah_guest";
const GUEST_MAX_AGE = 60 * 60 * 24 * 30;
const SUPER_SAIYAN_MODEL = "huihui-ai/Huihui-Qwen3.5-27B-abliterated:featherless-ai";
const SIFTAH_MODELS = [
  "google/gemma-3-12b-it:deepinfra",
  "meta-llama/Llama-3.3-70B-Instruct:novita",
  "Qwen/Qwen3.5-9B:deepinfra",
] as const;
const FREE_SUPER_SAIYAN = 5;
const FREE_SIFTAH = 5;
const COOLDOWN_HOURS = 5;
/** Credits charged per paid message. */
const PAID_CREDIT_COST = 2;

/**
 * Temporary open access while HF token / credits are sorted out.
 * Set to false to restore trial limits + credit charges.
 */
const TEMP_FREE_AI = true;

type Usage = {
  super_saiyan_used: number;
  siftah_used: number;
  cooldown_until: string | null;
};

type Access = { userId: string; mode: "account" | "guest" };

export const Route = createFileRoute("/api/siftah/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: Body;
        try {
          body = (await request.json()) as Body;
        } catch {
          return json({ error: "Invalid JSON body" }, 400);
        }

        if (body.action === "guest") {
          try {
            const signedIn = await getSessionUser();
            if (signedIn) return json({ mode: "account" });
            const existingGuest = readGuestId(request);
            if (existingGuest) return json({ mode: "guest" });
            const guestId = randomUUID();
            const signature = signGuestId(guestId);
            return json(
              { mode: "guest" },
              200,
              { "Set-Cookie": `${GUEST_COOKIE}=${guestId}.${signature}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${GUEST_MAX_AGE}` },
            );
          } catch {
            return json({ error: "Guest mode is temporarily unavailable. Please sign in instead." }, 503);
          }
        }

        let access: Access | null = null;
        let setGuestCookie: string | null = null;
        try {
          const signedIn = await getSessionUser();
          if (signedIn) access = { userId: signedIn.id, mode: "account" };
          else {
            const guestId = readGuestId(request);
            if (guestId) access = { userId: `guest:${guestId}`, mode: "guest" };
            else if (TEMP_FREE_AI) {
              // Open the door for anyone while free mode is on
              const newGuestId = randomUUID();
              setGuestCookie = `${GUEST_COOKIE}=${newGuestId}.${signGuestId(newGuestId)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${GUEST_MAX_AGE}`;
              access = { userId: `guest:${newGuestId}`, mode: "guest" };
            }
          }
        } catch {
          access = null;
        }
        if (!access) {
          return json({ error: "Sign in or choose Guest mode to use Siftah.", code: "AUTH_REQUIRED" }, 401);
        }

        const { userId, mode } = access;
        const persona = body.persona === "dexter" || body.persona === "super-saiyan" ? body.persona : "siftah";
        const isPremiumPersona = persona === "super-saiyan";
        const isGuest = mode === "guest";
        const sql = await getSql();
        const [globalSettings] = await sql.query<{
          default_super_model: string; fallback_models: string[]; free_super_saiyan: number;
          free_siftah: number; cooldown_hours: number; guest_enabled: boolean;
        }>("select default_super_model, fallback_models, free_super_saiyan, free_siftah, cooldown_hours, guest_enabled from siftah_admin_settings where id = 1");
        const memberRows = isGuest ? [] : await sql.query<{
          enabled: boolean; model_override: string | null; free_super_saiyan: number | null;
          free_siftah: number | null; cooldown_hours: number | null;
        }>("select enabled, model_override, free_super_saiyan, free_siftah, cooldown_hours from siftah_user_settings where user_id = $1", [userId]);
        const memberSettings = memberRows[0];
        const adminRows = isGuest ? [] : await sql.query<{ verified: boolean }>(
          `select "emailVerified" as verified from "user"
            where id = $1 and lower(email) in ($2, $3) limit 1`,
          [userId, "gjphillips555@gmail.com", "webssite48@gmail.com"],
        );
        const isAdmin = adminRows[0]?.verified === true;
        // While TEMP_FREE_AI is on, allow guests even if guest_enabled is false in admin settings
        if (isGuest && globalSettings?.guest_enabled === false && !TEMP_FREE_AI) {
          return json({ error: "Guest access is currently disabled. Please sign in." }, 403);
        }
        if (!isGuest && !isAdmin && memberSettings?.enabled === false) {
          return json({ error: "Siftah access has been disabled for this account. Contact support." }, 403);
        }
        const freeSuper = isGuest ? globalSettings?.free_super_saiyan ?? FREE_SUPER_SAIYAN : 0;
        const freeSiftah = isGuest ? globalSettings?.free_siftah ?? FREE_SIFTAH : 0;
        const superModel = memberSettings?.model_override || globalSettings?.default_super_model || SUPER_SAIYAN_MODEL;
        const allowedModels = new Set<string>([...SIFTAH_MODELS, SUPER_SAIYAN_MODEL]);
        const configuredFallbacks = Array.isArray(globalSettings?.fallback_models)
          ? globalSettings.fallback_models.filter((model) => allowedModels.has(model))
          : [];
        const fallbackModels = configuredFallbacks.length ? configuredFallbacks : [...SIFTAH_MODELS];
        await sql.query(
          "insert into siftah_usage (user_id) values ($1) on conflict (user_id) do nothing",
          [userId],
        );
        await sql.query(
          `update siftah_usage
              set super_saiyan_used = 0,
                  siftah_used = 0,
                  cooldown_until = null,
                  updated_at = now()
            where user_id = $1 and cooldown_until is not null and cooldown_until <= now()`,
          [userId],
        );

        const extraHeaders: Record<string, string> = {};
        if (setGuestCookie) extraHeaders["Set-Cookie"] = setGuestCookie;

        if (body.action === "status") {
          const [usage] = await sql.query<Usage>(
            "select super_saiyan_used, siftah_used, cooldown_until from siftah_usage where user_id = $1",
            [userId],
          );
          let userInfo = null;
          if (mode === "account") {
            const [userRow] = await sql.query<{ name: string; image: string | null; email: string }>(
              'select name, image, email from "user" where id = $1',
              [userId],
            );
            if (userRow) {
              userInfo = {
                name: userRow.name,
                email: userRow.email,
                image: userRow.image,
                role: isAdmin ? "admin" : "member",
              };
            }
          }
          return json({
            mode,
            isAdmin,
            freeMode: TEMP_FREE_AI,
            user: userInfo,
            trialLimit: TEMP_FREE_AI ? 0 : isGuest ? freeSuper + freeSiftah : 0,
            usage: { ...publicUsage(usage), creditsBalance: isGuest ? 0 : await getCreditBalance(userId) },
          }, 200, extraHeaders);
        }

        if (body.action === "media_access") {
          if (TEMP_FREE_AI || isAdmin) {
            return json({ ok: true, mode, isAdmin, freeMode: TEMP_FREE_AI }, 200, extraHeaders);
          }
          if (isGuest) {
            const mediaTrialRows = await sql.query<Usage & { stage: "super_saiyan" | "siftah" }>(
              `update siftah_usage
                  set super_saiyan_used = case
                        when super_saiyan_used < $2 then super_saiyan_used + 1
                        else super_saiyan_used end,
                      siftah_used = case
                        when super_saiyan_used >= $2 and siftah_used < $3 then siftah_used + 1
                        else siftah_used end,
                      cooldown_until = case
                        when super_saiyan_used >= $2 and siftah_used = $3 - 1
                          then now() + ($4 || ' hours')::interval
                        else cooldown_until end,
                      updated_at = now()
                where user_id = $1
                  and (cooldown_until is null or cooldown_until <= now())
                  and (super_saiyan_used < $2 or siftah_used < $3)
              returning super_saiyan_used, siftah_used, cooldown_until,
                        case when super_saiyan_used <= $2 and siftah_used = 0 then 'super_saiyan' else 'siftah' end as stage`,
              [userId, freeSuper, freeSiftah, String(COOLDOWN_HOURS)],
            );
            if (!mediaTrialRows[0]) {
              const [usage] = await sql.query<Usage>(
                "select super_saiyan_used, siftah_used, cooldown_until from siftah_usage where user_id = $1",
                [userId],
              );
              return json({
                error: usage?.cooldown_until
                  ? "Your guest trial is cooling down. It resets after five hours."
                  : "Your guest trial has been used. It will reset after a five-hour cooldown.",
                code: "GUEST_TRIAL_LIMIT",
                mode,
                usage: publicUsage(usage),
              }, 429);
            }
            return json({
              ok: true,
              mode,
              isAdmin: false,
              usage: { ...publicUsage(mediaTrialRows[0]), creditsBalance: 0 },
            });
          }

          const mediaCreditRows = await sql.query<{ balance: number }>(
            `update siftah_credit_accounts
                set balance = balance - $2, updated_at = now()
              where user_id = $1 and balance >= $2
            returning balance`,
            [userId, PAID_CREDIT_COST],
          );
          if (!mediaCreditRows[0]) {
            return json({
              error: "Add Credits through PayPal to continue with image or video requests.",
              code: "CREDITS_REQUIRED",
              mode,
              usage: { creditsBalance: await getCreditBalance(userId) },
            }, 429);
          }
          return json({
            ok: true,
            mode,
            isAdmin: false,
            usage: { creditsBalance: mediaCreditRows[0].balance },
          });
        }

        // Normalise messages from either API shape
        let rawMessages: ChatMessage[] = Array.isArray(body.messages) ? body.messages : [];
        if (!rawMessages.length) {
          const hist = Array.isArray(body.history) ? body.history : [];
          const single = typeof body.message === "string" ? body.message.trim() : "";
          rawMessages = [
            ...hist.filter(
              (m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string",
            ),
          ];
          if (single) rawMessages.push({ role: "user", content: single });
        }
        const messages = rawMessages
          .slice(-12)
          .filter(
            (message) =>
              message &&
              (message.role === "user" || message.role === "assistant") &&
              typeof message.content === "string",
          )
          .map((message) => ({ role: message.role, content: message.content.slice(0, 8000) }));
        if (!messages.length || messages.at(-1)?.role !== "user") {
          return json({ error: "A user message is required." }, 400);
        }

        // ---- Temporary free path: no trial burn, no credit charge ----
        if (TEMP_FREE_AI || isAdmin) {
          const stage: Stage = isAdmin ? "admin" : "super_saiyan";
          try {
            const reply = await runModel({
              persona,
              messages,
              superModel,
              fallbackModels,
              stage,
              isPremiumPersona,
              sql,
            });
            return json(
              {
                ok: true,
                reply: reply.content,
                content: reply.content,
                model: reply.model,
                mode,
                isAdmin,
                stage,
                freeMode: true,
                usage: {
                  superSaiyanUsed: 0,
                  siftahUsed: 0,
                  cooldownUntil: null,
                  creditsBalance: isGuest ? 0 : await getCreditBalance(userId),
                },
              },
              200,
              extraHeaders,
            );
          } catch (error) {
            console.error("Siftah chat error", error);
            return json({ error: "Mr CluedUp is temporarily unavailable. Please try again." }, 502);
          }
        }

        const reservedRows = isPremiumPersona || isAdmin ? [] : await sql.query<
          Usage & { stage: "super_saiyan" | "siftah" }
        >(
          `update siftah_usage
              set super_saiyan_used = case
                    when super_saiyan_used < $2 then super_saiyan_used + 1
                    else super_saiyan_used end,
                  siftah_used = case
                    when super_saiyan_used >= $2 and siftah_used < $3 then siftah_used + 1
                    else siftah_used end,
                  cooldown_until = case
                    when super_saiyan_used >= $2 and siftah_used = $3 - 1
                      then now() + ($4 || ' hours')::interval
                    else cooldown_until end,
                  updated_at = now()
            where user_id = $1
              and (cooldown_until is null or cooldown_until <= now())
              and (super_saiyan_used < $2 or siftah_used < $3)
          returning super_saiyan_used, siftah_used, cooldown_until,
                    case when super_saiyan_used <= $2 and siftah_used = 0 then 'super_saiyan' else 'siftah' end as stage`,
          [userId, freeSuper, freeSiftah, String(COOLDOWN_HOURS)],
        );
        const reserved = reservedRows[0];
        let stage: Stage | null = isAdmin ? "admin" : isPremiumPersona ? null : reserved?.stage ?? null;

        if ((!reserved || isPremiumPersona) && !isGuest && !isAdmin) {
          const creditRows = await sql.query<{ balance: number }>(
            `update siftah_credit_accounts
                set balance = balance - $2, updated_at = now()
              where user_id = $1 and balance >= $2
            returning balance`,
            [userId, PAID_CREDIT_COST],
          );
          if (!creditRows[0]) {
            const [usage] = await sql.query<Usage>(
              "select super_saiyan_used, siftah_used, cooldown_until from siftah_usage where user_id = $1",
              [userId],
            );
            return json({
              error: isGuest
                ? "Your guest trial has been used. It will reset after a five-hour cooldown."
                : "Add Credits through PayPal to continue.",
              code: isGuest ? "GUEST_TRIAL_LIMIT" : "CREDITS_REQUIRED",
              mode,
              usage: { ...publicUsage(usage), creditsBalance: isGuest ? 0 : await getCreditBalance(userId) },
            }, 429);
          }
          stage = "paid";
        }

        if (!stage) {
          const [usage] = await sql.query<Usage>(
            "select super_saiyan_used, siftah_used, cooldown_until from siftah_usage where user_id = $1",
            [userId],
          );
          return json({
            error: "Your guest trial has been used. It will reset after a five-hour cooldown.",
            code: "GUEST_TRIAL_LIMIT",
            mode,
            usage: publicUsage(usage),
          }, 429);
        }

        try {
          const reply = await runModel({
            persona,
            messages,
            superModel,
            fallbackModels,
            stage,
            isPremiumPersona,
            sql,
          });
          return json({
            ok: true,
            reply: reply.content,
            content: reply.content,
            model: reply.model,
            mode,
            isAdmin,
            stage,
            usage: {
              ...publicUsage(reserved),
              creditsBalance: isGuest ? 0 : await getCreditBalance(userId),
            },
          });
        } catch (error) {
          console.error("Siftah chat error", error);
          return json({ error: "Mr CluedUp is temporarily unavailable. Please try again." }, 502);
        }
      },
    },
  },
});

async function runModel(opts: {
  persona: string;
  messages: ChatMessage[];
  superModel: string;
  fallbackModels: string[];
  stage: Stage;
  isPremiumPersona: boolean;
  sql: Awaited<ReturnType<typeof getSql>>;
}): Promise<{ content: string; model: string }> {
  const { persona, messages, superModel, fallbackModels, stage, isPremiumPersona, sql } = opts;
  const system =
    persona === "dexter"
      ? "You are Mr CluedUp, the AI assistant on Siftah Solutions (Looters Computas), in Dexter coding mode. Be helpful and friendly, and follow normal safety rules. Be precise, practical and concise. Prefer working code and clear steps."
      : persona === "super-saiyan"
        ? "You are Mr CluedUp, the AI assistant on Siftah Solutions (Looters Computas), in Super Saiyan premium mode. Be helpful and friendly, and follow normal safety rules. Give thorough, high-quality answers."
        : "You are Mr CluedUp, the AI assistant on Siftah Solutions (Looters Computas, NZ). If asked your name, say Mr CluedUp. Be helpful, friendly, direct and clear, and follow normal safety rules.";
  const modelQueue =
    stage === "super_saiyan" || stage === "admin" || isPremiumPersona
      ? [superModel, ...fallbackModels]
      : [...fallbackModels];
  let modelUsed = "";
  let lastError: unknown;
  let content = "";
  const envToken = (process.env.HUGGINGFACE_API_TOKEN || process.env.HF_TOKEN || "").trim();
  let dbToken = "";
  try {
    const [tokRow] = await sql.query<{ hf_token: string | null }>(
      "select hf_token from siftah_admin_settings where id = 1",
    );
    dbToken = (tokRow?.hf_token || "").trim();
  } catch {
    dbToken = "";
  }
  const altKey = (process.env.FEATHERLESS_API_KEY || process.env.OPENROUTER_API_KEY || "").trim();
  const routes: Array<{ endpoint: string; bearer: string; hf: boolean }> = [];
  for (const token of [envToken, dbToken]) {
    if (token && !routes.some((route) => route.bearer === token)) {
      routes.push({ endpoint: "https://router.huggingface.co/v1/chat/completions", bearer: token, hf: true });
    }
  }
  if (altKey) routes.push({ endpoint: "https://api.featherless.ai/v1/chat/completions", bearer: altKey, hf: false });
  outer: for (const route of routes) {
    for (const candidate of modelQueue) {
      try {
        const response = await fetch(route.endpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${route.bearer}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://www.looterscomputas.online",
            "X-Title": "Siftah Mobile",
          },
          body: JSON.stringify({
            model: route.hf ? candidate : candidate.replace(/:[a-z0-9-]+$/i, ""),
            messages: [{ role: "system", content: system }, ...messages],
            temperature: 0.7,
            max_tokens: 2048,
          }),
        });
        if (response.status === 401 || response.status === 403) {
          lastError = new Error(`Credential rejected (${response.status}) by ${route.endpoint}`);
          continue outer;
        }
        if (!response.ok) throw new Error(`Model ${candidate} failed: ${response.status}`);
        const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
        content = data.choices?.[0]?.message?.content || "";
        if (!content) throw new Error("Empty response");
        modelUsed = candidate;
        break outer;
      } catch (error) {
        lastError = error;
      }
    }
  }
  if (!modelUsed) throw lastError ?? new Error("All Siftah models are currently busy.");
  return { content, model: modelUsed };
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function publicUsage(usage: Usage | undefined) {
  return {
    superSaiyanUsed: usage?.super_saiyan_used ?? 0,
    siftahUsed: usage?.siftah_used ?? 0,
    cooldownUntil: usage?.cooldown_until ?? null,
  };
}

function readGuestId(request: Request): string | null {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${GUEST_COOKIE}=([^;]+)`));
  if (!match) return null;
  const [id, signature] = decodeURIComponent(match[1]).split(".");
  if (!id || !signature) return null;
  try {
    const expected = signGuestId(id);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  return id;
}

function signGuestId(id: string): string {
  const secret = process.env.BETTER_AUTH_SECRET || process.env.SIFTAH_GUEST_SECRET || "siftah-guest";
  return createHmac("sha256", secret).update(id).digest("base64url");
}
