import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Ban, Copy, CornerUpLeft, LogIn, MessageCircle, Search, Send, Smile, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { ChatMessage, ChatUser, InboxItem, Me } from "@/lib/site-chat/use-site-chat";

export const MAX_LEN = 500;

export function signInHref() {
  if (typeof window === "undefined") return "/login";
  return `/login?callbackURL=${encodeURIComponent(window.location.pathname + window.location.search)}`;
}

export function ChatAvatar({ user, className, online }: { user: ChatUser; className?: string; online?: boolean }) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      {user.image ? (
        <img src={user.image} alt="" referrerPolicy="no-referrer" className="size-full rounded-full object-cover" />
      ) : (
        <span className="inline-flex size-full items-center justify-center rounded-full bg-[#e3121b] font-display text-sm text-white">
          {user.name.trim().charAt(0).toUpperCase() || "?"}
        </span>
      )}
      {online && <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white bg-[#22c55e]" />}
    </span>
  );
}

function timeLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return sameDay ? t : `${d.toLocaleDateString([], { day: "numeric", month: "short" })} ${t}`;
}

const EMOJIS = ["😀","😂","😍","🔥","👍","👎","❤️","💯","😮","😢","🙏","🎉","👏","😎","🤔","💀","🚀","✅","❌","👀"];

function linkify(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noreferrer" className="underline break-all">{part}</a>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

function useAutoScroll(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  useEffect(() => {
    const el = ref.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [dep]);
  const onScroll = () => {
    const el = ref.current;
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };
  return { ref, onScroll };
}

function MessageList({
  messages,
  me,
  onUser,
  onDelete,
  onDeleteOwn,
  onBan,
  onReply,
  onReact,
  empty,
  query,
  typingName,
}: {
  messages: ChatMessage[];
  me: Me | null;
  onUser?: (u: ChatUser) => void;
  onDelete?: (m: ChatMessage) => void;
  onDeleteOwn?: (m: ChatMessage) => void;
  onBan?: (u: ChatUser) => void;
  onReply?: (m: ChatMessage) => void;
  onReact?: (m: ChatMessage, emoji: string) => void;
  empty: string;
  query?: string;
  typingName?: string | null;
}) {
  const q = (query || "").trim().toLowerCase();
  const shown = q ? messages.filter((m) => m.body.toLowerCase().includes(q) || m.sender.name.toLowerCase().includes(q)) : messages;
  const { ref, onScroll } = useAutoScroll(shown.length ? shown[shown.length - 1].id : 0);
  return (
    <div ref={ref} onScroll={onScroll} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-[#f4f4f5] px-3 py-3" data-testid="chat-messages">
      {shown.length === 0 && <p className="py-10 text-center text-xs text-[#55555c]">{q ? "No matches." : empty}</p>}
      {shown.map((m, i) => {
        const mine = m.senderId === me?.id;
        const grouped = i > 0 && shown[i - 1].senderId === m.senderId &&
          new Date(m.createdAt).getTime() - new Date(shown[i - 1].createdAt).getTime() < 120_000;
        return (
          <div key={m.id} className={cn("group flex gap-2", mine && "flex-row-reverse", grouped && "-mt-1.5")}>
            {grouped ? (
              <span className="w-8 shrink-0" />
            ) : (
              <button
                type="button"
                onClick={() => !mine && onUser?.(m.sender)}
                className="mt-0.5 size-8 shrink-0 rounded-full"
                title={mine ? "You" : `Message ${m.sender.name} privately`}
              >
                <ChatAvatar user={m.sender} className="size-8" />
              </button>
            )}
            <div className={cn("min-w-0 max-w-[78%]", mine && "items-end text-right")}>
              {!grouped && (
                <p className={cn("mb-0.5 flex items-baseline gap-1.5 text-[11px] text-[#55555c]", mine && "justify-end")}>
                  {!mine && (
                    <button type="button" onClick={() => onUser?.(m.sender)} className="font-bold text-[#0b0b0c] hover:underline">
                      {m.sender.name}
                    </button>
                  )}
                  {mine && <span className="font-bold text-[#0b0b0c]">You</span>}
                  <time dateTime={m.createdAt}>{timeLabel(m.createdAt)}</time>
                </p>
              )}
              <div
                className={cn(
                  "inline-block max-w-full whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-2xl px-3 py-2 text-left text-sm shadow-sm",
                  mine ? "rounded-tr-md bg-[#e3121b] text-white" : "rounded-tl-md bg-white text-[#0b0b0c]",
                )}
              >
                {linkify(m.body)}
              </div>
              {(m.reactions?.length || onReact) && (
                <div className={cn("mt-1 flex flex-wrap gap-1", mine && "justify-end")}>
                  {m.reactions?.map((r) => (
                    <button
                      key={r.emoji}
                      type="button"
                      onClick={() => onReact?.(m, r.emoji)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs",
                        r.mine ? "border-[#e3121b] bg-[#e3121b]/10 text-[#e3121b]" : "border-black/10 bg-white text-[#0b0b0c] hover:bg-black/5",
                      )}
                      title={r.mine ? "Remove your reaction" : "React"}
                    >
                      <span>{r.emoji}</span>
                      <span className="font-bold">{r.count}</span>
                    </button>
                  ))}
                  {onReact && (
                    <span className="relative inline-flex opacity-0 transition group-hover:opacity-100">
                      <details className="group/react">
                        <summary className="list-none cursor-pointer rounded-full border border-black/10 bg-white px-1.5 py-0.5 text-xs text-[#55555c] hover:bg-black/5">+</summary>
                        <div className="absolute bottom-6 z-10 grid w-40 grid-cols-5 gap-0.5 rounded-xl border border-black/10 bg-white p-1.5 shadow-lg">
                          {EMOJIS.map((e) => (
                            <button key={e} type="button" onClick={() => onReact(m, e)} className="rounded p-0.5 text-base hover:bg-black/5">{e}</button>
                          ))}
                        </div>
                      </details>
                    </span>
                  )}
                </div>
              )}
              <span className="mt-0.5 flex gap-0.5 opacity-0 transition group-hover:opacity-100">
                {onReply && (
                  <button type="button" onClick={() => onReply(m)} className="rounded p-1 text-[#55555c] hover:bg-black/5 hover:text-[#1f9fd6]" title="Reply" aria-label="Reply">
                    <CornerUpLeft className="size-3.5" />
                  </button>
                )}
                <button type="button" onClick={() => { void navigator.clipboard.writeText(m.body); toast.success("Copied"); }} className="rounded p-1 text-[#55555c] hover:bg-black/5" title="Copy" aria-label="Copy message">
                  <Copy className="size-3.5" />
                </button>
                {mine && onDeleteOwn && (
                  <button type="button" onClick={() => { if (window.confirm("Delete this message?")) onDeleteOwn(m); }} className="rounded p-1 text-[#55555c] hover:bg-black/5 hover:text-[#e3121b]" title="Delete your message" aria-label="Delete your message">
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </span>
              {me?.isAdmin && (onDelete || onBan) && (

                <span className={cn("ml-1 hidden gap-1 align-middle group-hover:inline-flex", mine && "mr-1")}>
                  {onDelete && (
                    <button type="button" onClick={() => onDelete(m)} className="rounded p-1 text-[#55555c] hover:bg-black/5 hover:text-[#e3121b]" title="Delete message (admin)" aria-label="Delete message">
                      <Trash2 className="size-3.5" />
                    </button>
                  )}
                  {onBan && !mine && (
                    <button type="button" onClick={() => onBan(m.sender)} className="rounded p-1 text-[#55555c] hover:bg-black/5 hover:text-[#e3121b]" title="Ban from chat (admin)" aria-label="Ban user">
                      <Ban className="size-3.5" />
                    </button>
                  )}
                </span>
              )}
            </div>
          </div>
        );
      })}
      {typingName && (
        <p className="pt-1 text-[11px] italic text-[#55555c]">{typingName} is typing…</p>
      )}
    </div>
  );
}

function Composer({
  signedIn,
  banned,
  placeholder,
  onSend,
  autoFocus,
  replyTo,
  onClearReply,
  onTyping,
}: {
  signedIn: boolean;
  banned?: boolean;
  placeholder: string;
  onSend: (text: string) => Promise<{ ok: boolean; error?: string }>;
  autoFocus?: boolean;
  replyTo?: ChatMessage | null;
  onClearReply?: () => void;
  onTyping?: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const typingAt = useRef(0);
  useEffect(() => {
    if (autoFocus && signedIn) setTimeout(() => inputRef.current?.focus(), 60);
  }, [autoFocus, signedIn]);

  if (!signedIn) {
    return (
      <div className="flex shrink-0 items-center gap-2 border-t border-black/10 bg-white p-2.5">
        <p className="min-w-0 flex-1 text-xs text-[#55555c]">Guests can read along. Sign in with Google to post and DM.</p>
        <a href={signInHref()} className="inline-flex items-center gap-1.5 rounded-full bg-[#e3121b] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#ff2a33]">
          <LogIn className="size-3.5" /> Sign in
        </a>
      </div>
    );
  }
  if (banned) {
    return <p className="shrink-0 border-t border-black/10 bg-white p-3 text-center text-xs text-[#a80b12]">A site admin has blocked you from chat.</p>;
  }
  async function submit(e?: FormEvent) {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    const quoted = replyTo ? `↩ ${replyTo.sender.name}: ${replyTo.body.slice(0, 80)}\n${text}` : text;
    setBusy(true);
    const res = await onSend(quoted);
    setBusy(false);
    if (res.ok) {
      setDraft("");
      onClearReply?.();
    } else toast.error(res.error || "Couldn't send");
  }
  function onChange(v: string) {
    setDraft(v);
    if (onTyping && Date.now() - typingAt.current > 2000) {
      typingAt.current = Date.now();
      onTyping();
    }
  }
  return (
    <form onSubmit={submit} className="flex shrink-0 flex-col gap-1 border-t border-black/10 bg-white p-2.5">
      {replyTo && (
        <div className="flex items-center gap-2 rounded-lg bg-[#f4f4f5] px-2 py-1 text-[11px] text-[#55555c]">
          <CornerUpLeft className="size-3.5 shrink-0 text-[#1f9fd6]" />
          <span className="min-w-0 flex-1 truncate"><b className="text-[#0b0b0c]">{replyTo.sender.name}:</b> {replyTo.body}</span>
          <button type="button" onClick={onClearReply} aria-label="Cancel reply" className="rounded p-0.5 hover:bg-black/5"><X className="size-3.5" /></button>
        </div>
      )}
      <div className="flex items-end gap-2">
      <button type="button" onClick={() => setEmojiOpen((v) => !v)} className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-[#55555c] hover:bg-black/5" aria-label="Emoji" title="Emoji">
        <Smile className="size-5" />
      </button>
      <div className="relative flex-1">
        {emojiOpen && (
          <div className="absolute bottom-12 left-0 z-10 grid w-56 grid-cols-5 gap-1 rounded-xl border border-black/10 bg-white p-2 shadow-lg">
            {EMOJIS.map((e) => (
              <button key={e} type="button" onClick={() => { setDraft((d) => (d + e).slice(0, MAX_LEN)); setEmojiOpen(false); inputRef.current?.focus(); }} className="rounded p-1 text-lg hover:bg-black/5">{e}</button>
            ))}
          </div>
        )}
        <textarea
          ref={inputRef}
          value={draft}
          maxLength={MAX_LEN}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void submit();
            }
          }}
          rows={1}
          placeholder={placeholder}
          className="max-h-28 min-h-10 w-full resize-none rounded-2xl border border-black/15 bg-[#f4f4f5] px-3.5 py-2.5 text-sm text-[#0b0b0c] outline-none focus:border-[#1f9fd6]"
        />
        {draft.length > MAX_LEN - 80 && (
          <span className="absolute bottom-1 right-3 text-[10px] text-[#55555c]">{MAX_LEN - draft.length}</span>
        )}
      </div>
      <button
        type="submit"
        disabled={busy || !draft.trim()}
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e3121b] text-white transition hover:bg-[#ff2a33] disabled:opacity-40"
        aria-label="Send message"
      >
        <Send className="size-4" />
      </button>
      </div>
    </form>
  );
}

export function RoomPane(props: {
  me: Me | null;
  signedIn: boolean;
  messages: ChatMessage[];
  onlineCount: number;
  onUser: (u: ChatUser) => void;
  onSend: (text: string) => Promise<{ ok: boolean; error?: string }>;
  onAdmin: (body: Record<string, unknown>) => Promise<unknown>;
  onDeleteOwn?: (id: number) => Promise<unknown>;
  onReact?: (id: number, emoji: string) => Promise<unknown>;
  onTyping?: () => void;
  typingName?: string | null;
  active: boolean;
}) {
  const { me } = props;
  const [query, setQuery] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-black/10 bg-white px-3 py-1.5 text-[11px] text-[#55555c]">
        <span className="min-w-0 truncate"><b className="text-[#0b0b0c]">Siftah Room</b> · public</span>
        <span className="flex items-center gap-2">
          {me?.isAdmin && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Clear the entire chat for everyone? This hides every room and DM message for all users.")) {
                  void props.onAdmin({ action: "admin_clear" });
                }
              }}
              className="rounded-full bg-[#e3121b] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-white hover:bg-[#ff2a33]"
              title="Admin: clear all messages for everyone"
            >
              Clear chat
            </button>
          )}
          <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-[#22c55e]" />{props.onlineCount} online</span>
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 border-b border-black/10 bg-white px-3 py-1">
        <Search className="size-3.5 shrink-0 text-[#55555c]" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search messages" className="w-full bg-transparent text-xs outline-none placeholder:text-[#999]" />
      </div>
      <MessageList
        messages={props.messages}
        me={me}
        onUser={props.onUser}
        empty="No messages yet. Say kia ora to the room!"
        query={query}
        typingName={props.typingName}
        onReply={setReplyTo}
        onReact={props.onReact ? (m, emoji) => props.onReact?.(m.id, emoji) : undefined}
        onDeleteOwn={props.onDeleteOwn ? (m) => void props.onDeleteOwn?.(m.id) : undefined}
        onDelete={me?.isAdmin ? (m) => void props.onAdmin({ action: "admin_delete", id: m.id }) : undefined}
        onBan={me?.isAdmin ? (u) => {
          if (window.confirm(`Ban ${u.name} from chat? Their room messages will be hidden.`)) void props.onAdmin({ action: "admin_ban", userId: u.id });
        } : undefined}
      />
      <Composer signedIn={props.signedIn} banned={me?.banned} placeholder="Message the room…" onSend={props.onSend} autoFocus={props.active} replyTo={replyTo} onClearReply={() => setReplyTo(null)} onTyping={props.onTyping} />
    </div>
  );
}

export function PeoplePane(props: {
  me: Me | null;
  signedIn: boolean;
  online: ChatUser[];
  inbox: InboxItem[];
  onOpen: (u: ChatUser) => void;
}) {
  const onlineIds = new Set(props.online.map((u) => u.id));
  const others = props.online.filter((u) => u.id !== props.me?.id);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#f4f4f5]">
      {!props.signedIn && (
        <div className="m-3 rounded-2xl border border-[#e3121b]/25 bg-white p-3 text-xs text-[#55555c]">
          Sign in with Google to appear online and message people privately.{" "}
          <a href={signInHref()} className="font-bold text-[#e3121b] underline">Sign in</a>
        </div>
      )}
      {props.inbox.length > 0 && (
        <section className="px-3 pt-3">
          <h3 className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-[#55555c]">Messages</h3>
          <ul className="overflow-hidden rounded-2xl bg-white shadow-sm">
            {props.inbox.map((item) => (
              <li key={item.peer.id}>
                <button type="button" onClick={() => props.onOpen(item.peer)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-black/[0.03]">
                  <ChatAvatar user={item.peer} online={onlineIds.has(item.peer.id)} className="size-9" />
                  <span className={cn("min-w-0 flex-1 truncate text-sm", item.unread ? "font-black" : "font-semibold")}>{item.peer.name}</span>
                  {item.unread > 0 && (
                    <span className="min-w-5 rounded-full bg-[#e3121b] px-1.5 py-0.5 text-center text-[10px] font-black text-white">{item.unread > 99 ? "99+" : item.unread}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="p-3">
        <h3 className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-[#55555c]">Online now · {others.length + (props.me ? 1 : 0)}</h3>
        <ul className="overflow-hidden rounded-2xl bg-white shadow-sm" data-testid="online-list">
          {props.me && (
            <li className="flex items-center gap-3 px-3 py-2.5 opacity-70">
              <ChatAvatar user={props.me} online className="size-9" />
              <span className="flex-1 truncate text-sm font-semibold">{props.me.name} <span className="text-xs font-normal text-[#55555c]">(you)</span></span>
            </li>
          )}
          {others.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => props.onOpen(u)}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-black/[0.03]"
                title={`Message ${u.name} privately`}
              >
                <ChatAvatar user={u} online className="size-9" />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{u.name}</span>
                <MessageCircle className="size-4 text-[#1f9fd6]" />
              </button>
            </li>
          ))}
          {others.length === 0 && !props.me && <li className="px-3 py-6 text-center text-xs text-[#55555c]">Nobody signed in is online right now.</li>}
          {others.length === 0 && props.me && <li className="px-3 py-4 text-center text-xs text-[#55555c]">You're the only one here right now.</li>}
        </ul>
      </section>
    </div>
  );
}

export function DmPane(props: {
  me: Me | null;
  signedIn: boolean;
  peer: ChatUser;
  peerOnline: boolean;
  messages: ChatMessage[];
  onBack: () => void;
  onSend: (text: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteOwn?: (id: number) => Promise<unknown>;
  onReact?: (id: number, emoji: string) => Promise<unknown>;
  onTyping?: () => void;
  typingName?: string | null;
  active: boolean;
}) {
  const [query, setQuery] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-black/10 bg-white px-2 py-1.5">
        <button type="button" onClick={props.onBack} className="inline-flex size-8 items-center justify-center rounded-full hover:bg-black/5" aria-label="Back to people">
          <ArrowLeft className="size-4" />
        </button>
        <ChatAvatar user={props.peer} online={props.peerOnline} className="size-8" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{props.peer.name}</p>
          <p className="text-[10px] text-[#55555c]">{props.peerOnline ? "Online · private chat" : "Offline · they'll see it next visit"}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 border-b border-black/10 bg-white px-3 py-1">
        <Search className="size-3.5 shrink-0 text-[#55555c]" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search this chat" className="w-full bg-transparent text-xs outline-none placeholder:text-[#999]" />
      </div>
      <MessageList
        messages={props.messages}
        me={props.me}
        empty={`Start a private conversation with ${props.peer.name}. Only the two of you can see it.`}
        query={query}
        typingName={props.typingName}
        onReply={setReplyTo}
        onReact={props.onReact ? (m, emoji) => props.onReact?.(m.id, emoji) : undefined}
        onDeleteOwn={props.onDeleteOwn ? (m) => void props.onDeleteOwn?.(m.id) : undefined}
      />
      <Composer signedIn={props.signedIn} banned={props.me?.banned} placeholder={`Message ${props.peer.name.split(" ")[0]}…`} onSend={props.onSend} autoFocus={props.active} replyTo={replyTo} onClearReply={() => setReplyTo(null)} onTyping={props.onTyping} />
    </div>
  );
}
