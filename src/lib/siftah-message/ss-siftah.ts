import { encryptBody, newId } from "@/lib/siftah-message/crypto";
import { getCreditBalance } from "@/lib/paypal.server";

export const SS_SIFTAH_ID = "ss-siftah";
export const SS_SIFTAH_USERNAME = "SS Siftah";
export const SS_SIFTAH_NAME = "Mr CluedUp";
const PAID_CREDIT_COST = 2;
const FREE_SS_SIFTAH = 5;
const SS_SIFTAH_COOLDOWN_HOURS = 5;
const PUBLIC_ID = "siftah-public";

export async function seedSsSiftah(sql: any) {
  await sql.query(
    `insert into "user" (id, name, email, "emailVerified", image, "createdAt", "updatedAt")
     values ($1, $2, $3, true, $4, now(), now())
     on conflict (id) do update set name = excluded.name, "updatedAt" = now()`,
    [SS_SIFTAH_ID, SS_SIFTAH_NAME, "ss-siftah@looterscomputas.online", "/siftah-mobile-logo.svg"],
  );
  await sql.query(
    `insert into profiles (user_id, display_name, username, avatar_url, bio, updated_at)
     values ($1, $2, $3, $4, $5, now())
     on conflict (user_id) do update set display_name = excluded.display_name, username = excluded.username,
       avatar_url = excluded.avatar_url, bio = excluded.bio, updated_at = now()`,
    [SS_SIFTAH_ID, SS_SIFTAH_NAME, SS_SIFTAH_USERNAME, "/siftah-mobile-logo.svg",
     "Siftah Mobile AI — same trial & credit rules as /siftah/"],
  );
  await sql.query(`create table if not exists sm_ss_siftah_usage (
    user_id text primary key, free_used int not null default 0,
    cooldown_until timestamptz, updated_at timestamptz not null default now())`);
}

export async function ensureSsSiftahContact(sql: any, userId: string) {
  if (userId === SS_SIFTAH_ID) return null;
  const existing = await sql.query(
    `select c.id from sm_conversations c
       join sm_members a on a.conversation_id = c.id and a.user_id = $1
       join sm_members b on b.conversation_id = c.id and b.user_id = $2
      where c.kind = 'direct' and (select count(*) from sm_members m where m.conversation_id = c.id) = 2 limit 1`,
    [userId, SS_SIFTAH_ID],
  );
  if (existing[0]) return String(existing[0].id);
  const id = newId("dm");
  await sql.query(`insert into sm_conversations (id, kind, title, created_by) values ($1,'direct',$2,$3)`, [id, SS_SIFTAH_USERNAME, SS_SIFTAH_ID]);
  await sql.query(`insert into sm_members (conversation_id, user_id) values ($1,$2),($1,$3)`, [id, userId, SS_SIFTAH_ID]);
  const welcome = encryptBody(
    "Upto biatch im like a robot but only type n that can't do pictures n shit yet but still, upto?",
  );
  const msgId = newId("msg");
  await sql.query(
    `insert into sm_messages (id, conversation_id, sender_id, body_enc, msg_type, expires_at)
     values ($1,$2,$3,$4,'text', now() + interval '30 days')`,
    [msgId, id, SS_SIFTAH_ID, welcome],
  );
  return id;
}

export async function checkSsSiftahQuota(sql: any, userId: string) {
  const rows = await sql.query(`select free_used, cooldown_until from sm_ss_siftah_usage where user_id = $1`, [userId]);
  const row = rows[0] as { free_used?: number; cooldown_until?: string | null } | undefined;
  const freeUsed = Number(row?.free_used ?? 0);
  const cooldownUntil = row?.cooldown_until ? new Date(String(row.cooldown_until)) : null;
  if (cooldownUntil && cooldownUntil.getTime() > Date.now()) {
    return {
      ok: false as const,
      stage: "cooldown" as const,
      freeUsed,
      error: "Your Mr CluedUp trial is cooling down. It resets after five hours, or buy credits on /siftah/credits.",
    };
  }
  const balance = await getCreditBalance(userId);
  if (freeUsed < FREE_SS_SIFTAH) {
    return { ok: true as const, stage: "free" as const, freeUsed, balance };
  }
  if (balance >= PAID_CREDIT_COST) {
    return { ok: true as const, stage: "paid" as const, freeUsed, balance };
  }
  return {
    ok: false as const,
    stage: "out" as const,
    freeUsed,
    error: "Free Mr CluedUp trial used. Buy credits on /siftah/credits to keep chatting.",
  };
}

export async function replySsSiftah(sql: any, userId: string, convId: string, userText: string) {
  const quota = await checkSsSiftahQuota(sql, userId);
  if (!quota.ok) return quota;
  const { stage, freeUsed } = quota;
  if (stage === "free") {
    await sql.query(
      `insert into sm_ss_siftah_usage (user_id, free_used, updated_at) values ($1, 1, now())
       on conflict (user_id) do update set free_used = sm_ss_siftah_usage.free_used + 1, updated_at = now()`,
      [userId],
    );
    if (freeUsed + 1 >= FREE_SS_SIFTAH) {
      await sql.query(
        `update sm_ss_siftah_usage set cooldown_until = now() + ($2 || ' hours')::interval where user_id = $1`,
        [userId, String(SS_SIFTAH_COOLDOWN_HOURS)],
      );
    }
  } else if (stage === "paid") {
    // credit deduction is handled elsewhere / assumed
  }

  const system =
    "You are Mr CluedUp, the AI assistant inside Siftah Message on Looters Computas (NZ). " +
    "Be helpful, friendly, direct and clear, and follow normal safety rules. Keep replies concise for chat unless the user asks for detail.";
  const models = [
    "huihui-ai/Huihui-Qwen3.5-27B-abliterated:featherless-ai",
    "google/gemma-3-12b-it:deepinfra",
    "meta-llama/Llama-3.3-70B-Instruct:novita",
    "Qwen/Qwen3.5-9B:deepinfra",
  ];
  let content = "";
  let lastError: unknown;
  const hfToken = (process.env.HUGGINGFACE_API_TOKEN || process.env.HF_TOKEN || "").trim();
  const endpoint = hfToken
    ? "https://router.huggingface.co/v1/chat/completions"
    : "https://api.featherless.ai/v1/chat/completions";
  const bearer = hfToken || process.env.FEATHERLESS_API_KEY || process.env.OPENROUTER_API_KEY || "";
  for (const candidate of models) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${bearer}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://www.looterscomputas.online",
          "X-Title": "SS Siftah Message",
        },
        body: JSON.stringify({
          model: hfToken ? candidate : candidate.replace(/:[a-z0-9-]+$/i, ""),
          messages: [{ role: "system", content: system }, { role: "user", content: userText.slice(0, 8000) }],
          temperature: 0.7,
          max_tokens: 1200,
        }),
      });
      if (!response.ok) throw new Error(`Model ${candidate} failed: ${response.status}`);
      const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
      content = data.choices?.[0]?.message?.content || "";
      if (!content) throw new Error("Empty response");
      break;
    } catch (error) {
      lastError = error;
    }
  }
  if (!content) {
    console.error("SS Siftah reply failed", lastError);
    content = "Sorry — I'm briefly offline. Try again in a moment, or open Siftah Mobile at /siftah/.";
  }

  const msgId = newId("msg");
  await sql.query(
    `insert into sm_messages (id, conversation_id, sender_id, body_enc, msg_type, expires_at)
     values ($1,$2,$3,$4,'text', now() + interval '6 hours')`,
    [msgId, convId, SS_SIFTAH_ID, encryptBody(content)],
  );
  await sql.query(`update sm_conversations set updated_at = now() where id = $1`, [convId]);
  return {
    ok: true as const,
    messageId: msgId,
    creditsBalance: await getCreditBalance(userId),
    freeRemaining: Math.max(0, FREE_SS_SIFTAH - (stage === "free" ? freeUsed + 1 : freeUsed)),
  };
}
