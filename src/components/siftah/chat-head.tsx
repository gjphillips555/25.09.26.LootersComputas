import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { AppWindow, ArrowLeft, Bot, Maximize2, MessagesSquare, Minimize2, Minus, UserRound, Users, X } from "lucide-react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useSiteChat, type ChatUser } from "@/lib/site-chat/use-site-chat";
import { cn } from "@/lib/utils";
import { SIFTAH_MARK_SRC } from "./brand";
import { UserAvatar } from "./user-avatar";
import { SiftahAiPane } from "./ai-pane";
import { DmPane, PeoplePane, RoomPane } from "./site-chat-panes";
import { ProfileEditor } from "./profile-editor";

/** Any link to these paths opens the pop-up chat in place instead of navigating. */
export const CHAT_LINK_PATH = /^\/(siftah-message|siftah-messenger|messages|messenger|inbox|chat)\/?$/i;

type Tab = "room" | "people" | "ai";
const TAB_KEY = "siftah-chat-tab";
const HEAD_KEY = "siftah-chat-head-pos";
const WIN_KEY = "siftah-chat-win";
const HEAD = 64;

type Point = { x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };
type Drag =
  | { kind: "head"; dx: number; dy: number; sx: number; sy: number; moved: boolean }
  | { kind: "win"; dx: number; dy: number; sx: number; sy: number; moved: boolean }
  | { kind: "resize"; ox: number; oy: number; ow: number; oh: number; sx: number; sy: number };

function loadJson<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function clampPoint(x: number, y: number, size: number): Point {
  return {
    x: Math.min(Math.max(8, x), Math.max(8, window.innerWidth - size - 8)),
    y: Math.min(Math.max(8, y), Math.max(8, window.innerHeight - size - 8)),
  };
}

function clampBox(b: Box): Box {
  // Keep a grab strip on-screen so the window can be dragged mostly off the page
  // (as close as a normal page can get to "outside the browser window").
  const GRAB = 56;
  const w = Math.min(Math.max(280, b.w), Math.max(280, window.innerWidth + 400));
  const h = Math.min(Math.max(320, b.h), Math.max(320, window.innerHeight + 400));
  return {
    w,
    h,
    x: Math.min(Math.max(-w + GRAB, b.x), window.innerWidth - GRAB),
    y: Math.min(Math.max(-h + GRAB, b.y), window.innerHeight - GRAB),
  };
}

function defaultHead(): Point {
  const tab = 76;
  const music = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--music-mini")) || 0;
  return clampPoint(window.innerWidth - HEAD - 16, window.innerHeight - HEAD - Math.max(tab, music) - 12, HEAD);
}

function placeNearHead(head: Point): Box {
  const w = Math.min(400, window.innerWidth - 16);
  const h = Math.min(520, window.innerHeight - 16);
  return clampBox({ x: head.x + HEAD - w, y: head.y - h - 12, w, h });
}

/** Open a floating Document Picture-in-Picture window (Chromium).
 *  The window is a real OS window and can be dragged anywhere on the desktop. */
async function requestPipWindow(): Promise<Window | null> {
  const anyDoc = document as unknown as {
    documentPictureInPicture?: { requestWindow: (opts?: { width?: number; height?: number }) => Promise<Window> };
  };
  const api = anyDoc.documentPictureInPicture;
  if (!api) return null;
  try {
    const pip = await api.requestWindow({ width: 440, height: 580 });
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        const rules = Array.from(sheet.cssRules || []).map((r) => r.cssText).join("\n");
        const style = pip.document.createElement("style");
        style.textContent = rules;
        pip.document.head.appendChild(style);
      } catch {
        /* cross-origin sheet */
      }
    }
    pip.document.body.style.margin = "0";
    pip.document.body.style.background = "#fff";
    return pip;
  } catch {
    return null;
  }
}

/**
 * Floating chat head you can drag around the screen. It opens the messenger as its own
 * window: drag the title bar, resize from the corner, minimize back to the chat head, or pop it larger.
 *  - Room: public chat everyone on the site can read (signed-in members post).
 *  - Online: who's online now + DM conversations; click someone for a private 1:1 thread.
 *  - Mr CluedUp: the site AI assistant (existing /api/siftah/chat backend).
 * The head shows the user's Google photo and a red badge for unread DMs (blue dot for new room messages).
 */
export function SiftahChatHead() {
  const { user, isPending } = useCurrentUserState();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("room");
  const [peer, setPeer] = useState<ChatUser | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [head, setHead] = useState<Point | null>(null);
  const [win, setWin] = useState<Box | null>(null);
  const [popped, setPopped] = useState(false);
  const [floated, setFloated] = useState(false);
  const dragRef = useRef<Drag | null>(null);
  const windowNodeRef = useRef<HTMLElement | null>(null);
  const pipRef = useRef<Window | null>(null);
  const suppressClick = useRef(false);
  const headRef = useRef<Point | null>(null);
  const winRef = useRef<Box | null>(null);
  const poppedRef = useRef(false);
  const popSnap = useRef<Box | null>(null);

  useEffect(() => {
    headRef.current = head;
  }, [head]);
  useEffect(() => {
    winRef.current = win;
  }, [win]);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(TAB_KEY) as Tab | null;
      if (saved === "room" || saved === "people" || saved === "ai") setTab(saved);
    } catch {
      /* ignore */
    }
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ tab?: Tab; peer?: ChatUser; profile?: boolean }>).detail;
      setProfileOpen(Boolean(detail?.profile));
      if (detail?.peer) {
        setPeer(detail.peer);
        setTab("people");
      } else if (detail?.tab) setTab(detail.tab);
      setOpen(true);
    };
    window.addEventListener("siftah:open-chat", onOpen);

    // Old message routes redirect here with ?chat=messages|room|ai|profile: open the pop-up, then tidy the URL.
    try {
      const url = new URL(window.location.href);
      const want = url.searchParams.get("chat");
      if (want) {
        url.searchParams.delete("chat");
        window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
        const map: Record<string, Tab> = { messages: "people", people: "people", dm: "people", room: "room", ai: "ai" };
        if (want === "profile") setProfileOpen(true);
        setTab(map[want] ?? "people");
        setOpen(true);
      }
    } catch {
      /* ignore */
    }

    // Every Siftah Message / Messenger / Inbox link opens the pop-up in place (capture phase, before router links).
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href], [data-open-chat]") as HTMLElement | null;
      if (!a) return;
      let tabWanted: Tab = "people";
      if (a.hasAttribute("data-open-chat")) {
        const v = a.getAttribute("data-open-chat");
        if (v === "room" || v === "ai") tabWanted = v;
      } else {
        const href = a.getAttribute("href") || "";
        let u: URL;
        try {
          u = new URL(href, window.location.href);
        } catch {
          return;
        }
        if (u.origin !== window.location.origin || !CHAT_LINK_PATH.test(u.pathname)) return;
      }
      e.preventDefault();
      e.stopPropagation();
      window.dispatchEvent(new Event("siftah:close-menu"));
      setProfileOpen(false);
      setPeer(null);
      setTab(tabWanted);
      setOpen(true);
    };
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("siftah:open-chat", onOpen);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(TAB_KEY, tab);
    } catch {
      /* ignore */
    }
  }, [tab]);

  useEffect(() => {
    const savedHead = loadJson<Point>(HEAD_KEY);
    const savedWin = loadJson<Box>(WIN_KEY);
    setHead(savedHead ? clampPoint(savedHead.x, savedHead.y, HEAD) : defaultHead());
    setWin(savedWin ? clampBox(savedWin) : null);
    setReady(true);
    const onResize = () => {
      setHead((p) => (p ? clampPoint(p.x, p.y, HEAD) : p));
      setWin((b) => (b ? clampBox(b) : b));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!head) return;
    try {
      sessionStorage.setItem(HEAD_KEY, JSON.stringify(head));
    } catch {
      /* ignore */
    }
  }, [head]);

  useEffect(() => {
    if (!win) return;
    try {
      sessionStorage.setItem(WIN_KEY, JSON.stringify(win));
    } catch {
      /* ignore */
    }
  }, [win]);

  useEffect(() => {
    if (!open) return;
    setWin((current) => clampBox(current ?? placeNearHead(headRef.current ?? defaultHead())));
  }, [open]);

  const chat = useSiteChat({ open, roomVisible: tab === "room", dmPeer: tab === "people" && peer ? peer.id : null });
  const onlineIds = new Set(chat.online.map((u) => u.id));

  const openDm = (u: ChatUser) => {
    if (!chat.signedIn) {
      setTab("people");
      return;
    }
    if (u.id === chat.me?.id) return;
    setPeer(u);
    setTab("people");
  };

  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (drag?.kind === "head" && drag.moved) suppressClick.current = true;
  };

  const onHeadDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    dragRef.current = { kind: "head", dx: event.clientX - box.left, dy: event.clientY - box.top, sx: event.clientX, sy: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onHeadMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.kind !== "head") return;
    if (!drag.moved && Math.hypot(event.clientX - drag.sx, event.clientY - drag.sy) < 6) return;
    drag.moved = true;
    setHead(clampPoint(event.clientX - drag.dx, event.clientY - drag.dy, HEAD));
  };

  const onWinDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button, a, input, textarea")) return;
    event.preventDefault();
    const box = (event.currentTarget.parentElement ?? event.currentTarget).getBoundingClientRect();
    dragRef.current = { kind: "win", dx: event.clientX - box.left, dy: event.clientY - box.top, sx: event.clientX, sy: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onResizeDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const current = winRef.current;
    if (!current) return;
    dragRef.current = { kind: "resize", ox: current.x, oy: current.y, ow: current.w, oh: current.h, sx: event.clientX, sy: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onShellMove = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.kind === "head") return;
    if (drag.kind === "win") {
      if (!drag.moved && Math.hypot(event.clientX - drag.sx, event.clientY - drag.sy) < 4) return;
      drag.moved = true;
      const current = winRef.current;
      if (!current) return;
      const next = clampBox({ ...current, x: event.clientX - drag.dx, y: event.clientY - drag.dy });
      winRef.current = next;
      setWin(next);
      return;
    }
    setPopped(false);
    poppedRef.current = false;
    const next = clampBox({ x: drag.ox, y: drag.oy, w: drag.ow + (event.clientX - drag.sx), h: drag.oh + (event.clientY - drag.sy) });
    winRef.current = next;
    setWin(next);
  };

  const floatOutside = async () => {
    if (pipRef.current && !pipRef.current.closed) {
      pipRef.current.close();
      return;
    }
    const pip = await requestPipWindow();
    if (!pip) {
      // API not available (Firefox/Safari) — fall back to free-drag in the page.
      togglePop();
      return;
    }
    pipRef.current = pip;
    setFloated(true);
    pip.addEventListener("pagehide", () => {
      pipRef.current = null;
      setFloated(false);
    });
  };

  const togglePop = () => {
    const current = winRef.current;
    if (!current) return;
    if (poppedRef.current) {
      poppedRef.current = false;
      setPopped(false);
      setWin(clampBox(popSnap.current ?? current));
      return;
    }
    popSnap.current = current;
    poppedRef.current = true;
    setPopped(true);
    const w = Math.min(960, window.innerWidth - 24);
    const h = Math.min(760, window.innerHeight - 24);
    setWin(clampBox({ x: (window.innerWidth - w) / 2, y: (window.innerHeight - h) / 2, w, h }));
  };

  const headUnread = chat.dmUnread;
  const subtitle = tab === "ai"
    ? user ? "Mr CluedUp · AI assistant" : "Mr CluedUp · guest trial"
    : chat.signedIn
      ? `${chat.online.length} online${chat.realtime ? " · live" : ""}`
      : `${chat.online.length} online · guests can read`;

  const tabs: Array<{ id: Tab; label: string; icon: typeof Bot; badge?: number; dot?: boolean }> = [
    { id: "room", label: "Room", icon: MessagesSquare, dot: tab !== "room" && chat.roomUnread > 0 },
    { id: "people", label: `Online${chat.online.length ? ` ${chat.online.length}` : ""}`, icon: Users, badge: chat.dmUnread },
    { id: "ai", label: "Mr CluedUp", icon: Bot },
  ];

  if (!ready || !head) return null;

  const windowNode = open && win ? (
    <section
      ref={(el) => { windowNodeRef.current = el; }}
      className="siftah-pop pointer-events-auto fixed z-[71] flex flex-col overflow-hidden rounded-2xl border-2 border-[#0b0b0c] bg-white text-[#0b0b0c] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.55)]"
      style={floated ? { left: 0, top: 0, width: "100%", height: "100%", position: "absolute" } : { left: win.x, top: win.y, width: win.w, height: win.h }}
      aria-label="Siftah messenger"
      role="dialog"
      onPointerMove={onShellMove}
    >
      <header
        className="flex cursor-grab touch-none select-none items-center gap-2 bg-[#0b0b0c] px-3 py-2 text-white active:cursor-grabbing"
        onPointerDown={onWinDown}
        onPointerMove={onShellMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <img src={tab === "ai" ? "/siftah-mobile-logo.svg" : SIFTAH_MARK_SRC} alt="" className={tab === "ai" ? "h-8 w-11 object-contain" : "size-8 rounded-lg"} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm leading-tight">Siftah Messenger</p>
          <p className="flex items-center gap-1.5 truncate text-[11px] text-white/65">
            <span className={cn("size-1.5 rounded-full", chat.realtime || tab === "ai" ? "bg-[#5cc8f2]" : "bg-[#22c55e]")} />
            {subtitle}
          </p>
        </div>
        {chat.signedIn && (
          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            className={cn("inline-flex size-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white", profileOpen && "bg-white/15 text-white")}
            title="Edit my username and avatar"
            aria-label="Edit my username and avatar"
            data-testid="chat-profile-button"
          >
            <UserRound className="size-4" />
          </button>
        )}
        {tab === "ai" && (
          <a
            href="/siftah/"
            className="inline-flex size-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            title="Open Mr CluedUp full screen"
            aria-label="Open Mr CluedUp full screen"
          >
            <Maximize2 className="size-3.5" />
          </a>
        )}
        <button
          type="button"
          onClick={() => void floatOutside()}
          className={cn("inline-flex size-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white", floated && "bg-white/15 text-white")}
          aria-label={floated ? "Close floating messenger" : "Float messenger outside the browser window"}
          title={floated ? "Close floating window" : "Float outside browser window"}
        >
          <AppWindow className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex size-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
          aria-label="Minimize messenger"
          title="Minimize"
        >
          <Minus className="size-4" />
        </button>
        <button
          type="button"
          onClick={togglePop}
          className="inline-flex size-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
          aria-label={popped ? "Restore messenger size" : "Pop out messenger"}
          title={popped ? "Restore size" : "Pop out"}
        >
          {popped ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex size-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
          aria-label="Close chat"
        >
          <X className="size-4" />
        </button>
      </header>
      <>
          <nav className="grid grid-cols-3 gap-1 bg-[#0b0b0c] px-2 pb-2" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  setProfileOpen(false);
                  setTab(t.id);
                  if (t.id === "people" && tab === "people") setPeer(null);
                }}
                className={cn(
                  "relative inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-bold transition",
                  tab === t.id ? "bg-white text-[#0b0b0c]" : "text-white/75 hover:bg-white/10 hover:text-white",
                )}
              >
                <t.icon className="size-3.5" />
                {t.label}
                {t.badge ? (
                  <span className="absolute -right-0.5 -top-1 min-w-4 rounded-full bg-[#e3121b] px-1 text-[9px] font-black leading-4 text-white">{t.badge > 99 ? "99+" : t.badge}</span>
                ) : t.dot ? (
                  <span className="absolute right-1.5 top-1 size-2 rounded-full bg-[#5cc8f2]" />
                ) : null}
              </button>
            ))}
          </nav>
          <div className="siftah-stripe h-1 shrink-0" />
          {profileOpen && (
            <div className="flex-1 overflow-y-auto p-4" data-testid="chat-profile-pane">
              <button type="button" onClick={() => setProfileOpen(false)} className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-[#1f9fd6]"><ArrowLeft className="size-3.5" /> Back to chat</button>
              <p className="mb-3 font-display text-lg">My profile</p>
              <ProfileEditor compact />
            </div>
          )}
          {!profileOpen && tab === "room" && (
            <RoomPane
              me={chat.me}
              signedIn={chat.signedIn}
              messages={chat.room}
              onlineCount={chat.online.length}
              onUser={openDm}
              onSend={(text) => chat.send(text, null)}
              onAdmin={chat.admin}
              onDeleteOwn={chat.deleteOwn}
              onReact={chat.signedIn ? chat.react : undefined}
              onTyping={() => chat.pingTyping(null)}
              typingName={chat.typing && Date.now() < chat.typing.until ? chat.typing.name : null}
              active={open && tab === "room"}
            />
          )}
          {!profileOpen && tab === "people" && !peer && (
            <PeoplePane me={chat.me} signedIn={chat.signedIn} online={chat.online} inbox={chat.inbox} onOpen={openDm} />
          )}
          {!profileOpen && tab === "people" && peer && (
            <DmPane
              me={chat.me}
              signedIn={chat.signedIn}
              peer={peer}
              peerOnline={onlineIds.has(peer.id)}
              messages={chat.dmThread}
              onBack={() => setPeer(null)}
              onSend={(text) => chat.send(text, peer.id)}
              onDeleteOwn={chat.deleteOwn}
              onReact={chat.signedIn ? chat.react : undefined}
              onTyping={() => chat.pingTyping(peer.id)}
              typingName={chat.typing && chat.typing.id === peer.id && Date.now() < chat.typing.until ? chat.typing.name : null}
              active={open}
            />
          )}
          {!profileOpen && tab === "ai" && <SiftahAiPane active={open && tab === "ai"} />}
          <button
            type="button"
            aria-label="Resize messenger"
            title="Drag to resize"
            className="absolute bottom-0 right-0 z-10 size-5 cursor-nwse-resize touch-none"
            onPointerDown={onResizeDown}
            onPointerMove={onShellMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <span className="absolute bottom-1 right-1 block size-2.5 border-b-2 border-r-2 border-[#0b0b0c]" />
          </button>
        </>
    </section>
  ) : null;

  const headNode = (
    <button
      type="button"
      onPointerDown={onHeadDown}
      onPointerMove={onHeadMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClick={() => {
        if (suppressClick.current) {
          suppressClick.current = false;
          return;
        }
        setOpen((v) => !v);
      }}
      className="pointer-events-auto fixed z-[70] size-16 cursor-grab touch-none rounded-full border-[3px] border-white bg-[#0b0b0c] p-0 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.6)] outline-none ring-2 ring-[#e3121b] focus-visible:ring-4 focus-visible:ring-[#5cc8f2] active:cursor-grabbing"
      style={{ left: head.x, top: head.y }}
      aria-label={open ? "Close Siftah chat" : "Open Siftah chat"}
      aria-expanded={open}
      title="Drag to move"
    >
      {isPending ? (
        <span className="block size-full animate-pulse rounded-full bg-white/10" />
      ) : user?.profileImageUrl ? (
        <img src={user.profileImageUrl} alt="" referrerPolicy="no-referrer" className="pointer-events-none size-full rounded-full object-cover" />
      ) : user ? (
        <UserAvatar user={user} className="pointer-events-none size-full text-2xl" />
      ) : (
        <img src={SIFTAH_MARK_SRC} alt="" className="pointer-events-none size-full rounded-full object-cover" />
      )}
      {headUnread > 0 && !open ? (
        <span className="absolute -right-1 -top-1 flex min-w-6 items-center justify-center rounded-full border-2 border-white bg-[#e3121b] px-1 text-[11px] font-black leading-5 text-white" data-testid="chat-unread">
          {headUnread > 99 ? "99+" : headUnread}
        </span>
      ) : (
        <span
          className={cn(
            "absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full border-2 border-white text-[10px] font-black text-[#0b0b0c]",
            chat.roomUnread > 0 && !open ? "bg-[#5cc8f2] animate-pulse" : "bg-[#5cc8f2]",
          )}
        >
          {open ? "×" : chat.online.length > 1 ? chat.online.length : "•"}
        </span>
      )}
    </button>
  );

  const pipBody = pipRef.current && !pipRef.current.closed ? pipRef.current.document.body : null;
  return (
    <>
      {createPortal(
        <div id="siftah-chat-host">
          {!floated && windowNode}
          {headNode}
        </div>,
        document.body,
      )}
      {floated && pipBody ? createPortal(
        <div style={{ width: "100vw", height: "100vh" }}>{windowNode}</div>,
        pipBody,
      ) : null}
    </>
  );
}
