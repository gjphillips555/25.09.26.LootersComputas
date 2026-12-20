import { createHmac } from "node:crypto";
import type { Sql } from "@/lib/db";
import { safeAvatar } from "@/lib/profile/shared";

/** Public room id. DMs use room = 'dm' with sender/recipient. */
export const LOBBY = "lobby";
export const MAX_LEN = 500;
export const HISTORY = 100;
/** A user counts as online if their tab pinged within this window. */
export const ONLINE_WINDOW_SECONDS = 45;

export type ChatUser = { id: string; name: string; image: string | null };
export type ChatReaction = { emoji: string; count: number; mine: boolean };
export type ChatMessage = {
  id: number;
  senderId: string;
  recipientId: string | null;
  body: string;
  createdAt: string;
  sender: ChatUser;
  reactions?: ChatReaction[];
};

/**
 * Normalise user text: strip control characters (keep newlines/tabs), collapse runs of blank
 * lines, trim, cap length. Output is plain text — the client renders it as text (React escapes),
 * never as HTML.
 */
export function cleanBody(input: unknown): string {
  if (typeof input !== "string") return "";
  return input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_LEN);
}

export function displayName(name: string | null | undefined, email?: string | null): string {
  const n = (name || "").trim();
  if (n) return n.slice(0, 40);
  const local = (email || "").split("@")[0];
  return local ? local.slice(0, 20) : "Member";
}

/** Only http(s) avatar URLs are passed to the client. */
export function safeImage(url: string | null | undefined): string | null {
  return safeAvatar(url);
}

type Row = {
  id: number;
  sender_id: string;
  recipient_id: string | null;
  body: string;
  created_at: string | Date;
  name: string | null;
  email: string | null;
  image: string | null;
};

export function toMessage(r: Row): ChatMessage {
  return {
    id: Number(r.id),
    senderId: r.sender_id,
    recipientId: r.recipient_id,
    body: r.body,
    createdAt: new Date(r.created_at).toISOString(),
    sender: { id: r.sender_id, name: displayName(r.name, r.email), image: safeImage(r.image) },
  };
}

/** Group reaction rows onto messages. */
export async function attachReactions(sql: Sql, messages: ChatMessage[], meId: string | null): Promise<ChatMessage[]> {
  if (!messages.length) return messages;
  const ids = messages.map((m) => m.id);
  const rows = await sql.query<{ message_id: number; emoji: string; user_id: string }>(
    `select message_id, emoji, user_id from site_chat_reactions where message_id = any($1::bigint[])`,
    [ids],
  );
  const byMsg = new Map<number, Map<string, { count: number; mine: boolean }>>();
  for (const r of rows) {
    let em = byMsg.get(r.message_id);
    if (!em) { em = new Map(); byMsg.set(r.message_id, em); }
    const cur = em.get(r.emoji) ?? { count: 0, mine: false };
    cur.count += 1;
    if (meId && r.user_id === meId) cur.mine = true;
    em.set(r.emoji, cur);
  }
  return messages.map((m) => {
    const em = byMsg.get(m.id);
    if (!em) return m;
    const reactions: ChatReaction[] = [...em.entries()].map(([emoji, v]) => ({ emoji, count: v.count, mine: v.mine }));
    reactions.sort((a, b) => b.count - a.count);
    return { ...m, reactions };
  });
}

const MSG_COLS = `m.id, m.sender_id, m.recipient_id, m.body, m.created_at, u.name, u.email, u.image`;

export async function roomMessages(sql: Sql, afterId = 0): Promise<ChatMessage[]> {
  const rows = afterId > 0
    ? await sql.query<Row>(
        `select ${MSG_COLS} from site_chat_messages m join "user" u on u.id = m.sender_id
          where m.room = $1 and m.deleted_at is null and m.id > $2
          order by m.id asc limit $3`,
        [LOBBY, afterId, HISTORY],
      )
    : (await sql.query<Row>(
        `select ${MSG_COLS} from site_chat_messages m join "user" u on u.id = m.sender_id
          where m.room = $1 and m.deleted_at is null
          order by m.id desc limit $2`,
        [LOBBY, HISTORY],
      )).reverse();
  return rows.map(toMessage);
}

/** DM thread between `me` and `peer` — the WHERE clause is the privacy boundary. */
export async function dmMessages(sql: Sql, me: string, peer: string, afterId = 0): Promise<ChatMessage[]> {
  const rows = (await sql.query<Row>(
    `select ${MSG_COLS} from site_chat_messages m join "user" u on u.id = m.sender_id
      where m.room = 'dm' and m.deleted_at is null and m.id > $3
        and ((m.sender_id = $1 and m.recipient_id = $2) or (m.sender_id = $2 and m.recipient_id = $1))
      order by m.id desc limit $4`,
    [me, peer, afterId, HISTORY],
  )).reverse();
  return rows.map(toMessage);
}

/** Recently seen users, excluding banned accounts. */
export async function onlineUsers(sql: Sql): Promise<ChatUser[]> {
  const rows = await sql.query<{ id: string; name: string | null; email: string | null; image: string | null }>(
    `select u.id, u.name, u.email, u.image
       from site_chat_presence p join "user" u on u.id = p.user_id
      where p.last_seen > now() - ($1 || ' seconds')::interval
        and not exists (select 1 from site_chat_bans b where b.user_id = p.user_id)
      order by p.last_seen desc limit 200`,
    [String(ONLINE_WINDOW_SECONDS)],
  );
  return rows.map((r) => ({ id: r.id, name: displayName(r.name, r.email), image: safeImage(r.image) }));
}

/** Member directory: online first, then offline. Includes registered users (not banned). */
export type DirectoryUser = ChatUser & { online: boolean };

export async function directoryUsers(sql: Sql): Promise<DirectoryUser[]> {
  const rows = await sql.query<{
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    is_online: boolean;
  }>(
    `select u.id, u.name, u.email, u.image,
            exists (
              select 1 from site_chat_presence p
               where p.user_id = u.id
                 and p.last_seen > now() - ($1 || ' seconds')::interval
            ) as is_online
       from "user" u
      where not exists (select 1 from site_chat_bans b where b.user_id = u.id)
      order by is_online desc, lower(coalesce(nullif(trim(u.name), ''), split_part(u.email, '@', 1))) asc
      limit 300`,
    [String(ONLINE_WINDOW_SECONDS)],
  );
  return rows.map((r) => ({
    id: r.id,
    name: displayName(r.name, r.email),
    image: safeImage(r.image),
    online: Boolean(r.is_online),
  }));
}

/** Unread DM counts per peer, plus the peer's profile (so the list can show people who aren't online). */
export async function dmInbox(sql: Sql, me: string) {
  const rows = await sql.query<{ peer_id: string; unread: number; last_id: number; name: string | null; email: string | null; image: string | null }>(
    `with pairs as (
       select case when sender_id = $1 then recipient_id else sender_id end as peer_id,
              count(*) filter (where sender_id <> $1 and id > coalesce((
                select last_read_id from site_chat_reads where user_id = $1 and peer_id = case when sender_id = $1 then recipient_id else sender_id end
              ), 0)) as unread,
              max(id) as last_id
         from site_chat_messages
        where room = 'dm' and deleted_at is null and (sender_id = $1 or recipient_id = $1)
        group by peer_id
     )
     select p.peer_id, p.unread, p.last_id, u.name, u.email, u.image
       from pairs p join "user" u on u.id = p.peer_id
      order by p.last_id desc limit 50`,
    [me],
  );
  return rows.map((r) => ({
    peer: { id: r.peer_id, name: displayName(r.name, r.email), image: safeImage(r.image) },
    unread: Number(r.unread) || 0,
    lastId: Number(r.last_id) || 0,
  }));
}

/**
 * Sliding-window rate limit using the messages table itself:
 * at most 5 messages per 10 s and 30 per minute, across room + DMs.
 */
export async function rateLimited(sql: Sql, userId: string): Promise<string | null> {
  const [row] = await sql.query<{ ten: number; minute: number }>(
    `select count(*) filter (where created_at > now() - interval '10 seconds') as ten,
            count(*) filter (where created_at > now() - interval '60 seconds') as minute
       from site_chat_messages where sender_id = $1 and created_at > now() - interval '60 seconds'`,
    [userId],
  );
  if (Number(row?.ten) >= 5) return "You're sending messages too fast. Wait a few seconds.";
  if (Number(row?.minute) >= 30) return "Message limit reached. Try again in a minute.";
  return null;
}

export async function isBanned(sql: Sql, userId: string): Promise<boolean> {
  const rows = await sql.query(`select 1 from site_chat_bans where user_id = $1`, [userId]);
  return rows.length > 0;
}

/** Private realtime topic for a user's DM nudges (unguessable without the server secret). */
export function dmTopic(userId: string): string {
  const secret = process.env.BETTER_AUTH_SECRET || process.env.SIFTAH_GUEST_SECRET || "site-chat";
  return "site-chat-dm-" + createHmac("sha256", secret).update(userId).digest("base64url").slice(0, 24);
}

export const ROOM_TOPIC = "site-chat-room";

export function realtimeConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !key) return null;
  return { url, key };
}

export async function nudge(messages: Array<{ topic: string; event: string; payload?: Record<string, unknown> }>) {
  const cfg = realtimeConfig();
  if (!cfg || !messages.length) return;
  try {
    for (const msg of messages) {
      await fetch(`${cfg.url}/realtime/v1/api/broadcast`, {
        method: "POST",
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [{ topic: msg.topic, event: msg.event, payload: msg.payload || {} }],
        }),
      }).catch(() => undefined);
    }
  } catch {
    /* presence still works via polling */
  }
}
