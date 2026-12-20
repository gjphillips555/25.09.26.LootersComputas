import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { getBearerToken } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { UserAvatar } from "./user-avatar";
import type { ChatUser } from "@/lib/site-chat/use-site-chat";

type Msg = { role: "user" | "assistant"; content: string };
const STORE_KEY = "siftah-nukzalot-history";
const API = "/api/siftah/chat";

/** Synthetic contact — chats like a person in Messages (Meta AI style). */
export const SIR_NUKZALOT: ChatUser = {
  id: "__sir_nukzalot__",
  name: "Sir Nukzalot",
  image: "/siftah-mobile-logo.svg",
};

export function isSirNukzalot(id: string | null | undefined) {
  return id === SIR_NUKZALOT.id;
}

async function callSiftah(body: Record<string, unknown>) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const bearer = getBearerToken();
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const res = await fetch(API, {
    method: "POST",
    credentials: "same-origin",
    headers,
    body: JSON.stringify(body),
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* non-JSON */
  }
  return { ok: res.ok, status: res.status, data };
}

/**
 * Sir Nukzalot chatbot — shown as a DM-style conversation in the messenger.
 */
export function SiftahAiPane({ active, onBack }: { active: boolean; onBack?: () => void }) {
  const { user } = useCurrentUserState();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const busyRef = useRef(false);
  const draftRef = useRef("");
  const msgsRef = useRef<Msg[]>([]);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);
  useEffect(() => {
    msgsRef.current = msgs;
  }, [msgs]);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORE_KEY);
      if (saved) setMsgs(JSON.parse(saved) as Msg[]);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(msgs.slice(-30)));
    } catch {
      /* ignore */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  useEffect(() => {
    if (active) setTimeout(() => inputRef.current?.focus(), 60);
  }, [active]);

  const send = useCallback(async (e?: FormEvent | KeyboardEvent) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (busyRef.current) return;
    const text = draftRef.current.trim();
    if (!text) return;

    const prev = msgsRef.current;
    const next: Msg[] = [...prev, { role: "user", content: text }];
    setMsgs(next);
    setDraft("");
    draftRef.current = "";
    setBusy(true);
    busyRef.current = true;
    setNotice(null);

    try {
      const { ok, status, data } = await callSiftah({
        message: text,
        history: next.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        persona: "siftah",
      });
      if (!ok) {
        const err = String(data.error || data.message || `HTTP ${status}`);
        setNotice(err);
        toast.error(err);
        return;
      }
      const reply = String(data.reply || data.content || data.message || "");
      if (reply) setMsgs((m) => [...m, { role: "assistant", content: reply }]);
      else setNotice("No reply from Sir Nukzalot. Check your connection and try again.");
    } catch {
      setNotice("Could not reach Sir Nukzalot. Check your connection and try again.");
      toast.error("Sir Nukzalot is offline");
    } finally {
      setBusy(false);
      busyRef.current = false;
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      e.stopPropagation();
      void send(e);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-black/10 bg-white px-2 py-1.5">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex size-8 items-center justify-center rounded-full text-[#0b0b0c] hover:bg-black/5"
            aria-label="Back"
          >
            <ArrowLeft className="size-4" />
          </button>
        ) : null}
        <img src="/siftah-mobile-logo.svg" alt="" className="size-8 rounded-full object-contain" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#0b0b0c]">Sir Nukzalot</p>
          <p className="flex items-center gap-1 text-[11px] text-[#16a34a]">
            <span className="size-1.5 rounded-full bg-[#22c55e]" /> Online · AI assistant
          </p>
        </div>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#f4f4f5] px-3 py-4">
        {msgs.length === 0 && (
          <div className="flex gap-2">
            <img src="/siftah-mobile-logo.svg" alt="" className="mt-0.5 h-7 w-10 shrink-0 object-contain" />
            <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-white px-3.5 py-2.5 text-sm shadow-sm">
              Yo — I&apos;m Sir Nukzalot. Drop me a message anytime.
            </div>
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex justify-end gap-2">
              <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-tr-md bg-[#e3121b] px-3.5 py-2.5 text-sm text-white shadow-sm">
                {m.content}
              </div>
              <UserAvatar user={user} className="mt-0.5 size-7 shrink-0" />
            </div>
          ) : (
            <div key={i} className="flex gap-2">
              <img src="/siftah-mobile-logo.svg" alt="" className="mt-0.5 h-7 w-10 shrink-0 object-contain" />
              <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tl-md bg-white px-3.5 py-2.5 text-sm shadow-sm">
                {m.content}
              </div>
            </div>
          ),
        )}
        {busy && (
          <div className="flex items-center gap-2 text-xs text-[#55555c]">
            <Loader2 className="size-4 animate-spin text-[#e3121b]" /> Sir Nukzalot is typing…
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-[#e3121b]/30 bg-[#e3121b]/5 px-3 py-2 text-xs text-[#a80b12]">
            {notice}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(e);
        }}
        className="flex items-end gap-2 border-t border-black/10 bg-white p-2.5"
      >
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder="Message Sir Nukzalot…"
          enterKeyHint="send"
          className="max-h-28 min-h-[40px] flex-1 resize-none rounded-xl border border-black/10 bg-[#f4f4f5] px-3 py-2.5 text-sm outline-none focus:border-[#e3121b]/50"
        />
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            void send(e);
          }}
          disabled={busy || !draft.trim()}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e3121b] text-white shadow-sm disabled:opacity-50"
          aria-label="Send"
          title="Send"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        </button>
      </form>
    </div>
  );
}
