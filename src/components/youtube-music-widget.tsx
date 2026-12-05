import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Maximize2, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";

/** Pooh Shiesty — 7.62 God (official video). */
const START = { id: "VDCsaY77hfI", title: "Pooh Shiesty - 7.62 God" };

type Hit = { id: string; title: string };
type DockRect = { left: number; top: number; width: number };
type FloatPos = { x: number; y: number; w: number };

type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (id: string) => void;
  setVolume: (n: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getPlayerState: () => number;
  destroy: () => void;
};

declare global {
  interface Window {
    YT?: {
      Player: new (el: HTMLElement, opts: unknown) => YTPlayer;
      PlayerState: { PLAYING: number; ENDED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const FRAME = 2;

/** Thin white, black and red outlines, search row, 16:9 video, control row. */
export function musicWidgetHeight(outerWidth: number) {
  const inner = Math.max(180, outerWidth - FRAME * 6 - 8);
  return FRAME * 6 + 40 + (inner * 9) / 16 + 4 + 40;
}

let dockRect: DockRect | null = null;
let minimizedFlag = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function setMusicDock(next: DockRect | null) {
  dockRect = next;
  notify();
}

function setMinimizedFlag(next: boolean) {
  minimizedFlag = next;
  notify();
}

function useMusicStore() {
  const [dock, setDock] = useState<DockRect | null>(dockRect);
  const [minimized, setMin] = useState(minimizedFlag);
  useEffect(() => {
    const sync = () => {
      setDock(dockRect);
      setMin(minimizedFlag);
    };
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);
  return { dock, minimized };
}

/** Empty slot where the player sits while it is open on the homepage. */
export function MusicDockSlot() {
  const ref = useRef<HTMLDivElement>(null);
  const { minimized } = useMusicStore();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const publish = () => {
      const width = el.clientWidth;
      el.style.height = minimizedFlag ? "0px" : `${musicWidgetHeight(width)}px`;
      const box = el.getBoundingClientRect();
      setMusicDock(minimizedFlag ? null : { left: box.left, top: box.top, width: box.width });
    };
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    window.addEventListener("scroll", publish, true);
    window.addEventListener("resize", publish);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", publish, true);
      window.removeEventListener("resize", publish);
      setMusicDock(null);
    };
  }, [minimized]);

  return <div ref={ref} className="w-full max-w-[440px]" aria-hidden="true" />;
}

function loadApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve();
      };
      if (!document.querySelector("script[data-yt-api]")) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.dataset.ytApi = "1";
        document.head.appendChild(script);
      }
    });
  }
  return apiPromise;
}

let apiPromise: Promise<void> | null = null;

function clamp(x: number, y: number, width: number, height: number) {
  const maxX = Math.max(8, window.innerWidth - width - 8);
  const maxY = Math.max(8, window.innerHeight - height - 8);
  return {
    x: Math.min(maxX, Math.max(8, x)),
    y: Math.min(maxY, Math.max(8, y)),
  };
}

const btn =
  "inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-[#0b0b0c]";

/**
 * Homepage music player. Open: search, the video, and red/black/white controls.
 * Minimized: a bar locked to the footer that keeps playing.
 */
export function YoutubeMusicWidget() {
  const { dock, minimized } = useMusicStore();
  const shellRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const queueRef = useRef<Hit[]>([START]);
  const indexRef = useRef(0);
  const dragRef = useRef<{ dx: number; dy: number; startX: number; startY: number; moved: boolean } | null>(null);
  const [ready, setReady] = useState(false);
  const [floating, setFloating] = useState<FloatPos | null>(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<Hit[]>([START]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Hit[]>([]);
  const [searching, setSearching] = useState(false);
  const [miniBottom, setMiniBottom] = useState(0);

  useEffect(() => {
    queueRef.current = queue;
    indexRef.current = index;
  }, [queue, index]);

  useEffect(() => {
    let dead = false;
    const host = hostRef.current;
    if (!host) return;
    void loadApi().then(() => {
      if (dead || !hostRef.current || !window.YT?.Player) return;
      playerRef.current = new window.YT.Player(hostRef.current, {
        videoId: START.id,
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          origin: window.location.origin,
        },
        events: {
          onStateChange: (event: { data: number }) => {
            const playingNow = event.data === window.YT?.PlayerState.PLAYING;
            setPlaying(playingNow);
            if (event.data === window.YT?.PlayerState.ENDED) step(1);
          },
        },
      });
    });
    return () => {
      dead = true;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
    // The player is created once. Track changes go through loadVideoById.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!minimized) return;
    if (!minimized) {
      document.documentElement.style.removeProperty("--music-mini");
      return;
    }
    const place = () => {
      const tab = window.matchMedia("(max-width: 1023px)").matches ? 76 : 0;
      setMiniBottom(tab);
      document.documentElement.style.setProperty("--music-mini", `${44 + tab}px`);
    };
    place();
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      document.documentElement.style.removeProperty("--music-mini");
    };
  }, [minimized]);

  const playIndex = (list: Hit[], nextIndex: number) => {
    if (!list.length) return;
    const wrapped = (nextIndex + list.length) % list.length;
    setQueue(list);
    setIndex(wrapped);
    setResults([]);
    playerRef.current?.loadVideoById(list[wrapped].id);
    setPlaying(true);
  };

  const step = (dir: number) => {
    const list = queueRef.current;
    playIndex(list, indexRef.current + dir);
  };

  const togglePlay = () => {
    const player = playerRef.current;
    if (!player) return;
    if (player.getPlayerState() === window.YT?.PlayerState.PLAYING) player.pauseVideo();
    else player.playVideo();
  };

  const toggleMute = () => {
    const player = playerRef.current;
    if (!player) return;
    if (player.isMuted()) {
      player.unMute();
      player.setVolume(volume || 80);
      setMuted(false);
    } else {
      player.mute();
      setMuted(true);
    }
  };

  const onVolume = (value: number) => {
    setVolume(value);
    setMuted(value === 0);
    const player = playerRef.current;
    if (!player) return;
    if (value === 0) player.mute();
    else {
      player.unMute();
      player.setVolume(value);
    }
  };

  const onSearch = async (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/music-search?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { results?: Hit[] };
      setResults(data.results ?? []);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (minimized || event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, input, iframe, a")) return;
    const shell = shellRef.current;
    if (!shell) return;
    const box = shell.getBoundingClientRect();
    dragRef.current = {
      dx: event.clientX - box.left,
      dy: event.clientY - box.top,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const shell = shellRef.current;
    if (!drag || !shell) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
    drag.moved = true;
    setDragging(true);
    const box = shell.getBoundingClientRect();
    const next = clamp(event.clientX - drag.dx, event.clientY - drag.dy, box.width, box.height);
    setFloating({ ...next, w: box.width });
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const minimize = () => {
    setFloating(null);
    setMinimizedFlag(true);
  };

  const maximize = () => {
    setMinimizedFlag(false);
    const dockNow = dockRect;
    const onScreen = dockNow && dockNow.top > 72 && dockNow.top + 280 < window.innerHeight;
    if (onScreen) return;
    const w = Math.min(440, window.innerWidth - 16);
    const spot = clamp((window.innerWidth - w) / 2, 88, w, musicWidgetHeight(w));
    setFloating({ ...spot, w });
  };

  if (!ready) return null;

  const width = floating?.w ?? dock?.width ?? Math.min(400, window.innerWidth - 24);
  const place = floating ?? (dock ? { x: dock.left, y: dock.top, w: dock.width } : { x: 16, y: 88, w: width });
  const track = queue[index] ?? START;

  const transport = (compact: boolean) => (
    <>
      <button type="button" className={`${btn} bg-white text-[#0b0b0c]`} onClick={() => step(-1)} aria-label="Previous">
        <SkipBack className="size-4" fill="currentColor" />
      </button>
      <button type="button" className={`${btn} bg-[#e3121b] text-white`} onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
        {playing ? <Pause className="size-4" fill="currentColor" /> : <Play className="size-4" fill="currentColor" />}
      </button>
      <button type="button" className={`${btn} bg-[#0b0b0c] text-white`} onClick={() => step(1)} aria-label="Next">
        <SkipForward className="size-4" fill="currentColor" />
      </button>
      {compact ? null : (
        <button type="button" className={`${btn} bg-white text-[#e3121b]`} onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"}>
          {muted || volume === 0 ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
      )}
    </>
  );

  const node = (
    <div
      ref={shellRef}
      className={minimized ? "fixed inset-x-0 z-[45] opacity-50 transition-opacity hover:opacity-100" : "fixed z-[45] w-[min(440px,calc(100vw-16px))]"}
      style={minimized ? { bottom: miniBottom } : { left: place.x, top: place.y, width }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className={minimized ? "bg-white p-px pr-14 sm:pr-16" : "cursor-grab rounded-2xl bg-white p-0.5 shadow-[0_12px_28px_-16px_rgba(0,0,0,0.75)] active:cursor-grabbing"}>
        <div className={minimized ? "bg-[#0b0b0c] p-px" : "rounded-[14px] bg-[#0b0b0c] p-0.5"}>
          <div className={minimized ? "bg-[#e3121b] p-px" : "rounded-xl bg-[#e3121b] p-0.5"}>
            <div className={minimized ? "bg-[#0b0b0c] px-2 py-0.5" : "rounded-[10px] bg-[#0b0b0c]"}>
              {minimized ? (
                <div className="flex items-center gap-1.5 text-white">
                  <p className="min-w-0 flex-1 truncate text-[10px] font-black uppercase tracking-[0.12em]">{track.title}</p>
                  {transport(true)}
                  <button
                    type="button"
                    className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-[#0b0b0c] bg-white px-2 text-[9px] font-black uppercase tracking-wide text-[#0b0b0c]"
                    onClick={maximize}
                    aria-label="Expand player"
                    title="Expand"
                  >
                    <Maximize2 className="size-3" />
                    Expand
                  </button>
                </div>
              ) : (
                <form onSubmit={onSearch} className="relative flex gap-1 p-1">
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search YouTube music"
                    aria-label="Search YouTube music"
                    className="h-8 min-w-0 flex-1 rounded-full border border-[#0b0b0c] bg-white px-3 text-xs font-bold text-[#0b0b0c] outline-none placeholder:text-[#0b0b0c]/40 focus:border-[#e3121b]"
                  />
                  <button
                    type="button"
                    onClick={minimize}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-[#0b0b0c] bg-[#e3121b] text-white"
                    aria-label="Minimize player"
                    title="Minimize"
                  >
                    <ChevronDown className="size-4" />
                  </button>
                  {results.length ? (
                    <ul className="absolute top-10 right-10 left-1 z-10 max-h-52 overflow-auto rounded-xl border border-[#0b0b0c] bg-white text-[#0b0b0c] shadow-xl">
                      {results.map((hit, hitIndex) => (
                        <li key={hit.id}>
                          <button
                            type="button"
                            className="block w-full truncate px-3 py-2 text-left text-sm font-bold hover:bg-[#e3121b] hover:text-white"
                            onClick={() => playIndex(results, hitIndex)}
                          >
                            {hit.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </form>
              )}
              {searching && !minimized ? (
                <p className="px-4 pb-1 text-[10px] font-bold uppercase tracking-widest text-white/50">Searching</p>
              ) : null}
              <div className={minimized ? "pointer-events-none fixed -left-[420px] top-0 h-[180px] w-[320px] opacity-0" : "mx-1 overflow-hidden rounded-md border border-white bg-black"}>
                <div className={minimized || dragging ? "pointer-events-none h-full w-full" : "aspect-video"}>
                  <div ref={hostRef} className="h-full w-full" />
                </div>
              </div>
              {minimized ? null : (
                <div className="flex items-center justify-center gap-1 px-1 py-1">
                  <button type="button" className={`${btn} bg-[#e3121b] text-white`} onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
                    {playing ? <Pause className="size-4" fill="currentColor" /> : <Play className="size-4" fill="currentColor" />}
                  </button>
                  <button type="button" className={`${btn} bg-[#0b0b0c] text-white`} onClick={toggleMute} aria-label={muted ? "Unmute" : "Volume"}>
                    {muted || volume === 0 ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : volume}
                    onChange={(event) => onVolume(Number(event.target.value))}
                    aria-label="Volume"
                    className="h-1.5 w-16 accent-[#e3121b]"
                  />
                  {transport(true)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(node, document.body);
}

