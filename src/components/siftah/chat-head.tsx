import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "@tanstack/react-router";
import { ChevronDown, Maximize2, MessageSquare, Sparkles, Users } from "lucide-react";
import { DmPane, PeoplePane, RoomPane } from "./site-chat-panes";
import { SiftahAiPane } from "./ai-pane";
import { MessengerInstallButton } from "./messenger-install";
import { useSiteChat, type ChatUser } from "@/lib/site-chat/use-site-chat";

type Tab = "room" | "people" | "dm" | "ai";

/** Sits above the tab bar and the raised centre button. Shared with the music mini bar. */
const DOCK_BOTTOM = "calc(5.5rem + env(safe-area-inset-bottom))";

/**
 * Site messenger. Expanded, it fills the screen under the header (right half on desktop).
 * Minimized, it is a transparent bar on the right half, beside the music player.
 */
export function SiftahChatHead() {
  const { pathname } = useLocation();
  const onMessengerPage = pathname === "/messenger";
  const [expanded, setExpanded] = useState(onMessengerPage);
  const [tab, setTab] = useState<Tab>("people");
  const [peer, setPeer] = useState<ChatUser | null>(null);
  const [ready, setReady] = useState(false);

  const chat = useSiteChat({
    open: expanded,
    roomVisible: expanded && tab === "room",
    dmPeer: tab === "dm" ? peer?.id ?? null : null,
  });

  useEffect(() => setReady(true), []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (document.getElementById("clued-up-glow-css")) return;
    const style = document.createElement("style");
    style.id = "clued-up-glow-css";
    style.textContent = `
      @keyframes cluedGlow {
        0% { box-shadow: 0 0 0 1px rgba(225,29,46,0.7), 0 0 12px 2px rgba(225,29,46,0.45); }
        100% { box-shadow: 0 0 0 1px rgba(59,130,246,0.7), 0 0 12px 2px rgba(59,130,246,0.45); }
      }
      .clued-up-tab { animation: cluedGlow 2.2s ease-in-out infinite alternate; }
      .clued-up-tab-active { animation: cluedGlow 1.6s ease-in-out infinite alternate; }
      .clued-up-pane {
        animation: cluedGlow 2.4s ease-in-out infinite alternate;
        border-top: 1px solid rgba(225,29,46,0.35);
      }
    `;
    document.head.appendChild(style);
  }, []);

  useEffect(() => {
    if (onMessengerPage) setExpanded(true);
  }, [onMessengerPage]);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ tab?: string; peer?: ChatUser }>).detail ?? {};
      setExpanded(true);
      if (detail.peer) {
        setPeer(detail.peer);
        setTab("dm");
        return;
      }
      if (detail.tab === "room") setTab("room");
      else if (detail.tab === "ai") setTab("ai");
      else if (detail.tab === "people" || detail.tab === "messages" || detail.tab === "dm") setTab("people");
    };
    window.addEventListener("siftah:open-chat", onOpen);
    return () => window.removeEventListener("siftah:open-chat", onOpen);
  }, []);

  if (!ready) return null;

  const unread = chat.dmUnread + chat.roomUnread;
  const typingHere =
    chat.typing && (tab === "room" || (tab === "dm" && chat.typing.id === peer?.id)) ? chat.typing.name : null;

  const openDm = (user: ChatUser) => {
    setPeer(user);
    setTab("dm");
  };

  const panel = expanded ? (
    <div
      data-siftah="chat"
      className="fixed right-0 left-0 z-[54] flex flex-col overflow-hidden bg-white text-[#0b0b0c] shadow-[0_16px_40px_-20px_rgba(0,0,0,0.65)] top-[6.75rem] sm:top-[8.75rem] md:top-[4.75rem] md:left-1/2"
      style={{ bottom: DOCK_BOTTOM }}
    >
      <div className="flex shrink-0 items-center gap-1 border-b border-black/10 bg-[#0b0b0c] px-1.5 py-1.5 text-white sm:px-2">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          <TabButton active={tab === "people" || tab === "dm"} onClick={() => setTab("people")}>
            <Users className="size-3.5 shrink-0" />
            <span className="max-[420px]:sr-only">Messages</span>
            {chat.dmUnread > 0 ? <Badge n={chat.dmUnread} /> : null}
          </TabButton>
          <TabButton active={tab === "room"} onClick={() => setTab("room")}>
            <MessageSquare className="size-3.5 shrink-0" />
            <span className="max-[420px]:sr-only">Room</span>
            {chat.roomUnread > 0 ? <Badge n={chat.roomUnread} /> : null}
          </TabButton>
          <TabButton active={tab === "ai"} onClick={() => setTab("ai")} cluedUp>
            <Sparkles className="size-3.5 shrink-0" />
            <span className="max-[420px]:sr-only">Sir Nukzalot</span>
          </TabButton>
        </div>
        <MessengerInstallButton />
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e3121b] text-white"
          aria-label="Minimize messenger"
          title="Minimize"
        >
          <ChevronDown className="size-4" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        {tab === "room" ? (
          <RoomPane
            me={chat.me}
            signedIn={chat.signedIn}
            messages={chat.room}
            onlineCount={chat.online.length}
            onUser={openDm}
            onSend={(text) => chat.send(text, null)}
            onAdmin={(body) => chat.admin(body)}
            onDeleteOwn={(id) => chat.deleteOwn(id)}
            onReact={(id, emoji) => chat.react(id, emoji)}
            onTyping={() => chat.pingTyping(null)}
            typingName={typingHere}
            active
          />
        ) : null}
        {tab === "people" ? (
          <PeoplePane me={chat.me} signedIn={chat.signedIn} online={chat.online} members={chat.members} inbox={chat.inbox} onOpen={openDm} />
        ) : null}
        {tab === "dm" && peer ? (
          <DmPane
            me={chat.me}
            signedIn={chat.signedIn}
            peer={peer}
            peerOnline={chat.online.some((user) => user.id === peer.id)}
            messages={chat.dmThread}
            onBack={() => setTab("people")}
            onSend={(text) => chat.send(text, peer.id)}
            onDeleteOwn={(id) => chat.deleteOwn(id)}
            onReact={(id, emoji) => chat.react(id, emoji)}
            onTyping={() => chat.pingTyping(peer.id)}
            typingName={typingHere}
            active
          />
        ) : null}
        {tab === "ai" ? (
          <div className="clued-up-pane relative flex min-h-0 flex-1 flex-col overflow-hidden">
            <SiftahAiPane active />
          </div>
        ) : null}
      </div>
    </div>
  ) : (
    <div
      data-siftah="chat"
      className="fixed left-1/2 z-[46] w-1/2 max-w-[50vw] overflow-hidden opacity-50 transition-opacity hover:opacity-100 active:opacity-100"
      style={{ bottom: DOCK_BOTTOM }}
    >
      <div className="bg-white p-px">
        <div className="bg-[#0b0b0c] p-px">
          <div className="bg-[#e3121b] p-px">
            <div className="flex items-center gap-1 bg-[#0b0b0c] py-0.5 pr-1.5 pl-9 text-white sm:pl-10">
              <p className="min-w-0 flex-1 truncate text-[10px] font-black uppercase tracking-[0.08em]">
                Messenger{unread > 0 ? ` · ${unread > 99 ? "99+" : unread}` : ""}
              </p>
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-[#0b0b0c] bg-white text-[#0b0b0c]"
                aria-label="Expand messenger"
                title="Expand"
              >
                <Maximize2 className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(panel, document.body);
}

function TabButton({
  active,
  onClick,
  children,
  cluedUp,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  cluedUp?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-bold sm:px-2.5 ${
        cluedUp
          ? active
            ? "clued-up-tab clued-up-tab-active bg-white text-[#0b0b0c]"
            : "clued-up-tab text-white/90 hover:bg-white/10"
          : active
            ? "bg-white text-[#0b0b0c]"
            : "text-white/75 hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span className="min-w-4 rounded-full bg-[#e3121b] px-1 text-center text-[9px] font-black text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}
