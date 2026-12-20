import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/verify.server";
import { getCreditBalance } from "@/lib/paypal.server";

type ChatMessage = { role: "user" | "assistant"; content: string };
type Body = {
  action?: "status" | "chat" | "guest" | "media_access";
  messages?: ChatMessage[];
  /** Messenger AI pane sends a single message + history */
  message?: string;
  history?: ChatMessage[];
  persona?: "siftah" | "dexter" | "super-saiyan";
};
type Stage = "super_saiyan" | "siftah" | "paid" | "admin";

const GUEST_COOKIE = "siftah_guest";
const GUEST_MAX_AGE = 60 * 60 * 24 * 30;
/**
 * Sir Nukzalot primary model: Qwen4-35B-A3B Uncensored.
 * Weights live in the HF storage bucket goodtimegary/FTPBucket (GGUF + safetensors).
 * HF router needs a model id; self-hosted inference can point at those weights via:
 *   SIFTAH_LLM_BASE_URL  (OpenAI-compatible, e.g. https://your-vllm/v1)
 *   SIFTAH_LLM_API_KEY
 *   SIFTAH_LLM_MODEL     (defaults to NUKZALOT_MODEL)
 */
const NUKZALOT_MODEL =
  (typeof process !== "undefined" && (process.env.SIFTAH_LLM_MODEL || process.env.SIFTAH_MODEL || "").trim()) ||
  "OpenUncensored/Qwen4-35B-A3B-Uncensored";
const SUPER_SAIYAN_MODEL = NUKZALOT_MODEL;
const SIFTAH_MODELS = [
  NUKZALOT_MODEL,
  "Qwen/Qwen4-35B-A3B",
  "Qwen/Qwen3.5-9B:deepinfra",
  "google/gemma-3-12b-it:deepinfra",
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

        const action = body.action ?? "chat";
        const sql = await getSql();

        // Auto-issue a guest cookie when none is present so TEMP_FREE_AI works for everyone.
        let guestId = readGuestId(request);
        let setGuestCookie: string | null = null;
        if (!guestId) {
          guestId = randomUUID();
          const signed = `${guestId}.${signGuestId(guestId)}`;
          setGuestCookie = `${GUEST_COOKIE}=${encodeURIComponent(signed)}; Path=/; Max-Age=${GUEST_MAX_AGE}; SameSite=Lax; HttpOnly`;
        }

        const session = await getSessionUser().catch(() => null);
        const access: Access | null = session?.id
          ? { userId: session.id, mode: "account" }
          : guestId
            ? { userId: `guest:${guestId}`, mode: "guest" }
            : null;

        const withCookie = (res: Response) => {
          if (setGuestCookie) res.headers.set("Set-Cookie", setGuestCookie);
          return res;
        };

        if (action === "status") {
          if (!access) return withCookie(json({ signedIn: false, guest: false }));
          const usage = await loadUsage(sql, access.userId);
          return withCookie(
            json({
              signedIn: access.mode === "account",
              guest: access.mode === "guest",
              usage: publicUsage(usage),
              free: TEMP_FREE_AI,
              model: NUKZALOT_MODEL,
            }),
          );
        }

        if (action === "guest") {
          if (!guestId) return json({ error: "Could not start guest session" }, 500);
          return withCookie(json({ ok: true, guest: true }));
        }

        // Normalize messenger body: { message, history } -> messages[]
        let messages = body.messages;
        if ((!messages || !messages.length) && body.message) {
          const hist = Array.isArray(body.history) ? body.history : [];
          messages = [...hist, { role: "user", content: String(body.message) }];
        }
        if (!messages || !messages.length) {
          return withCookie(json({ error: "Type a message first." }, 400));
        }

        if (!access) {
          return withCookie(json({ error: "Could not start a session. Refresh and try again." }, 401));
        }

        try {
          const isAdmin = false; // admin path still works via credits/stage; free mode covers all
          const stage: Stage = TEMP_FREE_AI ? "admin" : "siftah";
          const persona = body.persona || "siftah";
          const isPremiumPersona = persona === "super-saiyan" || persona === "dexter";

          const { content, model } = await runModel({
            persona,
            messages,
            superModel: SUPER_SAIYAN_MODEL,
            fallbackModels: [...SIFTAH_MODELS],
            stage,
            isPremiumPersona,
            sql,
          });

          return withCookie(
            json({
              reply: content,
              content,
              model,
              free: TEMP_FREE_AI,
            }),
          );
        } catch (error) {
          console.error("Siftah chat error", error);
          return withCookie(json({ error: "Sir Nukzalot is temporarily unavailable. Please try again." }, 502));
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
    "You are Sir Nukzalot, the AI assistant on Siftah Solutions (Looters Computas, NZ). " +
    "If asked your name, say Sir Nukzalot. Be helpful, friendly, direct and clear. " +
    "You run on Qwen4-35B-A3B Uncensored. Prefer practical answers and working code when relevant.";
  // Single chatbot for now: Sir Nukzalot on Qwen4-35B-A3B Uncensored, then fallbacks
  const modelQueue = [NUKZALOT_MODEL, superModel, ...fallbackModels].filter(
    (m, i, arr) => m && arr.indexOf(m) === i,
  );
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
  const customBase = (process.env.SIFTAH_LLM_BASE_URL || process.env.LLM_BASE_URL || "").trim().replace(/\/+$/, "");
  const customKey = (process.env.SIFTAH_LLM_API_KEY || process.env.LLM_API_KEY || envToken || dbToken || "sk-local").trim();
  const routes: Array<{ endpoint: string; bearer: string; hf: boolean }> = [];
  // Prefer a self-hosted / bucket-backed OpenAI-compatible server (loads weights from FTPBucket)
  if (customBase) {
    const ep = customBase.endsWith("/chat/completions") ? customBase : `${customBase}/chat/completions`;
    routes.push({ endpoint: ep, bearer: customKey, hf: false });
  }
  for (const token of [envToken, dbToken]) {
    if (token && !routes.some((route) => route.bearer === token && route.hf)) {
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
            "Content-Type": "application/json",
            Authorization: `Bearer ${route.bearer}`,
          },
          body: JSON.stringify({
            model: candidate,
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

async function loadUsage(sql: Awaited<ReturnType<typeof getSql>>, userId: string): Promise<Usage> {
  try {
    const [row] = await sql.query<Usage>(
      `select super_saiyan_used, siftah_used, cooldown_until from siftah_usage where user_id = $1`,
      [userId],
    );
    if (row) return row;
  } catch {
    /* table may not exist yet */
  }
  return { super_saiyan_used: 0, siftah_used: 0, cooldown_until: null };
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
