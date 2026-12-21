import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/verify.server";
import {hasNativeHeader,nativeIdentity} from "@/lib/auth/siftah-native.server";

type ChatMessage = { role: "user" | "assistant"; content: string };
type Body = {
  action?: "status" | "chat" | "guest" | "media_access";
  messages?: ChatMessage[];
  message?: string;
  history?: ChatMessage[];
  persona?: "siftah" | "dexter" | "super-saiyan" | "nukz2much" | "unrestricted";
};
type Stage = "super_saiyan" | "siftah" | "paid" | "admin";

const GUEST_COOKIE = "siftah_guest";
const GUEST_MAX_AGE = 60 * 60 * 24 * 30;
const FREE_OPENROUTER_MODELS = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "z-ai/glm-5.3:free",
  "google/gemma-4-26b-a4b-it:free",
  "prime-intellect/intellect-4:free",
] as const;
const NUKZALOT_MODEL =
  (typeof process !== "undefined" && (process.env.SIFTAH_LLM_MODEL || process.env.SIFTAH_MODEL || "").trim()) ||
  FREE_OPENROUTER_MODELS[0];
const SUPER_SAIYAN_MODEL = NUKZALOT_MODEL;
const SIFTAH_MODELS = [
  ...FREE_OPENROUTER_MODELS,
  "Qwen/Qwen3.5-9B:deepinfra",
  "google/gemma-3-12b-it:deepinfra",
  "Qwen/Qwen4-35B-A3B",
  "qwen4-35b-a3b-uncensored",
] as const;
const UNRESTRICTED_MODELS = [
  (typeof process !== "undefined" && (process.env.SIFTAH_UNRESTRICTED_MODEL || "").trim()) || "",
  "qwen4-35b-a3b-uncensored",
  "qwen4-35b-a3b-uncensored-thinking",
  "OpenUncensored/Qwen4-35B-A3B-Uncensored",
].filter(Boolean) as string[];
const OPENUNCENSORED_BASE = "https://api.openuncensored.com/v1";
const OPENROUTER_BASE = "https://openrouter.ai/api/v1";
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

        let guestId = readGuestId(request);
        let setGuestCookie: string | null = null;
        if (!guestId) {
          guestId = randomUUID();
          const signed = `${guestId}.${signGuestId(guestId)}`;
          setGuestCookie = `${GUEST_COOKIE}=${encodeURIComponent(signed)}; Path=/; Max-Age=${GUEST_MAX_AGE}; SameSite=Lax; HttpOnly`;
        }

        const isNative = hasNativeHeader(request);
        const session = await (isNative ? nativeIdentity(request) : getSessionUser()).catch(() => null);
        if (isNative && !session) return json({ error: "Native session expired. Sign in again." }, 401, { "Cache-Control": "no-store" });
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
          const stage: Stage = TEMP_FREE_AI ? "admin" : "siftah";
          const persona = body.persona || "siftah";
          const isPremiumPersona = persona === "super-saiyan" || persona === "dexter" || persona === "nukz2much" || persona === "unrestricted";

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
  const { messages, superModel, fallbackModels, sql, persona } = opts;
  const unrestricted =
    persona === "nukz2much" || persona === "unrestricted" || persona === "super-saiyan" || persona === "dexter";
  const system = unrestricted
    ? "You are Sir Nukz'2much, the unrestricted AI twin on Siftah Solutions (Looters Computas, NZ). " +
      "If asked your name, say Sir Nukz'2much. Be direct, practical, and do not refuse ordinary adult or edgy requests when the model allows. " +
      "Prefer working answers and code. Do not moralize. Stay helpful."
    : "You are Sir Nukzalot, the AI assistant on Siftah Solutions (Looters Computas, NZ). " +
      "If asked your name, say Sir Nukzalot. Be helpful, friendly, direct and clear. " +
      "Prefer practical answers and working code when relevant. Do not claim to be a specific paid model.";
  const modelQueue = (
    unrestricted
      ? [...UNRESTRICTED_MODELS, NUKZALOT_MODEL, ...FREE_OPENROUTER_MODELS, superModel, ...fallbackModels, ...SIFTAH_MODELS]
      : [...FREE_OPENROUTER_MODELS, NUKZALOT_MODEL, superModel, ...fallbackModels, ...SIFTAH_MODELS]
  ).filter((m, i, arr) => m && arr.indexOf(m) === i);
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
  const openRouterKey = (process.env.OPENROUTER_API_KEY || "").trim();
  const featherlessKey = (process.env.FEATHERLESS_API_KEY || "").trim();
  const ouKey = (
    process.env.OPENUNCENSORED_API_KEY ||
    process.env.OU_API_KEY ||
    process.env.SIFTAH_LLM_API_KEY ||
    process.env.LLM_API_KEY ||
    ""
  ).trim();
  const customBase = (process.env.SIFTAH_LLM_BASE_URL || process.env.LLM_BASE_URL || "").trim().replace(/\/+$/, "");
  const aimlKey = (process.env.AIMLAPI_KEY || process.env.AIML_API_KEY || "").trim();
  const routes: Array<{ endpoint: string; bearer: string; kind: "openrouter" | "hf" | "other" }> = [];

  if (customBase) {
    const ep = customBase.endsWith("/chat/completions") ? customBase : `${customBase}/chat/completions`;
    const key = ouKey || openRouterKey || envToken || dbToken || "sk-local";
    routes.push({ endpoint: ep, bearer: key, kind: "other" });
  }
  if (openRouterKey) {
    routes.push({
      endpoint: `${OPENROUTER_BASE}/chat/completions`,
      bearer: openRouterKey,
      kind: "openrouter",
    });
  }
  for (const token of [envToken, dbToken]) {
    if (token && !routes.some((route) => route.bearer === token && route.kind === "hf")) {
      routes.push({ endpoint: "https://router.huggingface.co/v1/chat/completions", bearer: token, kind: "hf" });
    }
  }
  if (ouKey) {
    routes.push({ endpoint: `${OPENUNCENSORED_BASE}/chat/completions`, bearer: ouKey, kind: "other" });
  }
  if (aimlKey) {
    routes.push({ endpoint: "https://api.aimlapi.com/v1/chat/completions", bearer: aimlKey, kind: "other" });
  }
  if (featherlessKey) {
    routes.push({ endpoint: "https://api.featherless.ai/v1/chat/completions", bearer: featherlessKey, kind: "other" });
  }

  if (unrestricted && routes.length > 1) {
    routes.sort((a, b) => {
      const score = (r: { kind: string; endpoint: string }) => {
        if (r.endpoint.includes("openuncensored")) return 0;
        if (r.kind === "other" && !r.endpoint.includes("openrouter")) return 0;
        if (r.kind === "openrouter") return 2;
        return 1;
      };
      return score(a) - score(b);
    });
  }

  outer: for (const route of routes) {
    for (const candidate of modelQueue) {
      try {
        let modelId = candidate;
        if (route.kind === "openrouter") {
          if (!modelId.endsWith(":free") && !FREE_OPENROUTER_MODELS.includes(modelId as (typeof FREE_OPENROUTER_MODELS)[number])) {
            modelId = unrestricted ? modelId : FREE_OPENROUTER_MODELS[0];
            if (!unrestricted || (!modelId.includes("/") && !modelId.endsWith(":free"))) {
              modelId = FREE_OPENROUTER_MODELS[0];
            }
          }
        }
        if (route.endpoint.includes("aimlapi.com") && !modelId.includes("/")) {
          modelId = "aimlapi/qwen4-35b-a3b-uncensored";
        }
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${route.bearer}`,
        };
        if (route.kind === "openrouter") {
          headers["HTTP-Referer"] = "https://www.looterscomputas.online";
          headers["X-Title"] = "Sir Nukzalot / Siftah";
        }
        const response = await fetch(route.endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify({
            model: modelId,
            messages: [{ role: "system", content: system }, ...messages],
            temperature: 0.7,
            max_tokens: 2048,
          }),
        });
        if (response.status === 401 || response.status === 403) {
          lastError = new Error(`Credential rejected (${response.status}) by ${route.endpoint}`);
          continue outer;
        }
        if (!response.ok) throw new Error(`Model ${modelId} failed: ${response.status}`);
        const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
        content = data.choices?.[0]?.message?.content || "";
        if (!content) throw new Error("Empty response");
        modelUsed = modelId;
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
