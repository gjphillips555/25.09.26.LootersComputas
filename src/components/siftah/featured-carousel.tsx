import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { nzd, type AutoListing } from "@/lib/auto/shared";
import { cn } from "@/lib/utils";

type Slide = {
  key: string;
  href: string;
  title: string;
  meta: string;
  price: string;
  priceNote?: string;
  badge: string;
  image: string | null;
  fallbackSeed: string;
};

type FeaturedPart = { id: string; title: string; make: string | null; model: string | null; category: string; image_url: string | null; price_nzd: number };

const fmtNzd = (n: number) => new Intl.NumberFormat("en-NZ", { style: "currency", currency: "NZD", maximumFractionDigits: 0 }).format(n);

/** Same illustrative sprite the parts catalogue uses when a part has no photo. */
function sprite(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const index = hash % 6;
  return {
    backgroundImage: "url(/parts/auto-fallback-sprite.svg)",
    backgroundSize: "300% 200%",
    backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 100}%`,
  };
}

function listingSlide(l: AutoListing): Slide {
  return {
    key: `l-${l.id}`,
    href: `/auto/listing/${l.id}`,
    title: l.title || `${l.year} ${l.make} ${l.model}`,
    meta: [l.region, l.odometer != null ? `${new Intl.NumberFormat("en-NZ").format(l.odometer)} km` : null].filter(Boolean).join(" · "),
    price: nzd(l.price),
    badge: "Siftah Auto",
    image: l.photos[0] || null,
    fallbackSeed: l.id,
  };
}

function partSlide(p: FeaturedPart): Slide {
  return {
    key: `p-${p.id}`,
    href: `/auto/parts?region=all&q=${encodeURIComponent(p.title)}`,
    title: p.title,
    meta: [p.make, p.model].filter(Boolean).join(" · ") || p.category,
    price: fmtNzd(p.price_nzd),
    priceNote: "est. part price",
    badge: p.category,
    image: p.image_url,
    fallbackSeed: p.id + " " + p.title,
  };
}

/** Keep at least 8 slides so the wrap-around always has distinct neighbours. */
function pad(slides: Slide[]) {
  if (!slides.length) return slides;
  const out = [...slides];
  let i = 0;
  while (out.length < 8) {
    const s = slides[i % slides.length];
    out.push({ ...s, key: `${s.key}#${Math.floor(i / slides.length) + 1}` });
    i++;
  }
  return out;
}

/**
 * Looping carousel: mobile shows one card centred with half of the previous/next cards faded at the edges;
 * desktop shows three full cards with a faded half card at each end. Arrows, swipe and ←/→ keys move it.
 */
export function FeaturedCarousel() {
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [width, setWidth] = useState(0);
  const [desktop, setDesktop] = useState(false);
  const [cur, setCur] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; id: number } | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    let live = true;
    const get = (url: string) => fetch(url, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    Promise.all([get("/api/auto/listings?op=search&sort=newest"), get("/api/auto/parts?op=featured&limit=8")]).then(([listings, parts]) => {
      if (!live) return;
      const a = ((listings?.items as AutoListing[] | undefined) || []).slice(0, 6).map(listingSlide);
      const b = ((parts?.items as FeaturedPart[] | undefined) || []).map(partSlide);
      setSlides(pad([...a, ...b].slice(0, 12)));
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, [slides]);

  const n = slides?.length ?? 0;
  const go = useCallback((d: number) => setCur((c) => (c + d + n) % Math.max(n, 1)), [n]);

  // Mobile: 1 full + 2 halves = 2 card widths. Desktop: 3 full + 2 halves = 4 card widths.
  const units = desktop ? 4 : 2;
  const unit = width / units;
  const gap = desktop ? 16 : 10;
  const cardW = Math.max(0, unit - gap);
  const full = desktop ? 1 : 0; // |offset| that is shown at full strength
  const reach = full + 1; // |offset| shown faded (the half cards)

  const items = useMemo(() => {
    if (!slides) return [];
    const out: { slide: Slide; rel: number }[] = [];
    for (let rel = -(reach + 1); rel <= reach + 1; rel++) {
      out.push({ slide: slides[(((cur + rel) % n) + n) % n], rel });
    }
    return out;
  }, [slides, cur, n, reach]);

  if (slides && !slides.length) return null;

  const onPointerDown = (e: ReactPointerEvent) => {
    drag.current = { x: e.clientX, id: e.pointerId };
    moved.current = false;
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 40) {
      moved.current = true;
      go(dx < 0 ? 1 : -1);
    }
  };

  const arrow = "absolute top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border-2 border-white/80 bg-[#e3121b] text-white shadow-[0_6px_18px_-4px_rgba(0,0,0,0.7)] transition hover:scale-105 hover:bg-[#ff2a33] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5cc8f2] motion-reduce:transition-none";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured on Siftah Auto"
      data-testid="featured-carousel"
      className="siftah-hero relative mt-8 overflow-hidden rounded-3xl px-0 py-6 text-white sm:py-8"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
    >
      <div className="flex flex-wrap items-end justify-between gap-2 px-4 sm:px-8">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#5cc8f2]">Siftah Auto</p>
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Fresh finds</h2>
        </div>
        <div className="flex gap-2 text-xs font-bold">
          <a href="/auto" className="rounded-full border border-white/25 px-3 py-1.5 hover:bg-white/10">All cars</a>
          <a href="/auto/parts" className="rounded-full border border-white/25 px-3 py-1.5 hover:bg-white/10">All parts</a>
        </div>
      </div>

      <div className="relative mt-5 px-4 sm:px-8">
        <div
          ref={viewport}
          className="relative h-[19.5rem] touch-pan-y select-none overflow-hidden sm:h-[22rem]"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (drag.current = null)}
          onClickCapture={(e) => {
            if (moved.current) {
              e.preventDefault();
              e.stopPropagation();
              moved.current = false;
            }
          }}
          aria-live="polite"
        >
          {!slides && <div className="absolute inset-0 animate-pulse rounded-2xl bg-white/5" aria-hidden="true" />}
          {slides &&
            width > 0 &&
            items.map(({ slide, rel }) => {
              const abs = Math.abs(rel);
              const state = abs <= full ? "active" : abs === reach ? "faded" : "hidden";
              return (
                <article
                  key={slide.key}
                  data-state={state}
                  data-rel={rel}
                  aria-roledescription="slide"
                  aria-hidden={state !== "active" || undefined}
                  className={cn(
                    "absolute top-0 h-full overflow-hidden rounded-2xl border-2 border-white/20 bg-white text-[#0b0b0c] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.8)] transition-[transform,opacity] duration-500 ease-out motion-reduce:transition-none",
                    state === "active" && "opacity-100",
                    state === "faded" && "pointer-events-none opacity-30",
                    state === "hidden" && "pointer-events-none opacity-0",
                  )}
                  style={{ width: cardW, left: (width - cardW) / 2, transform: `translateX(${rel * unit}px)` }}
                >
                  <a href={slide.href} tabIndex={state === "active" ? 0 : -1} draggable={false} className="group flex h-full flex-col focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-[#5cc8f2]">
                    <div className="relative min-h-0 flex-1 overflow-hidden bg-[#101014]">
                      {slide.image ? (
                        <img src={slide.image} alt={slide.title} loading="lazy" draggable={false} className="size-full object-cover transition duration-300 group-hover:scale-[1.04] motion-reduce:transition-none" />
                      ) : (
                        <div role="img" aria-label={`${slide.title} illustrative thumbnail`} className="size-full bg-no-repeat" style={sprite(slide.fallbackSeed)} />
                      )}
                      <span className="absolute left-2 top-2 max-w-[85%] truncate rounded-full bg-[#e3121b] px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-white">{slide.badge}</span>
                    </div>
                    <div className="space-y-0.5 border-t-2 border-[#0b0b0c] px-3 py-2.5">
                      <h3 className="line-clamp-2 min-h-[2.5em] font-display text-sm font-bold leading-tight sm:text-base">{slide.title}</h3>
                      <p className="truncate text-[11px] text-[#55555c]">{slide.meta}</p>
                      <p className="text-lg font-black leading-none text-[#e3121b]">
                        {slide.price}
                        {slide.priceNote && <span className="ml-1 text-[10px] font-medium text-[#55555c]">{slide.priceNote}</span>}
                      </p>
                    </div>
                  </a>
                </article>
              );
            })}
        </div>
        <button type="button" onClick={() => go(-1)} aria-label="Previous items" data-testid="carousel-prev" className={cn(arrow, "left-1 sm:left-3")}>
          <ChevronLeft className="size-6" strokeWidth={3} />
        </button>
        <button type="button" onClick={() => go(1)} aria-label="Next items" data-testid="carousel-next" className={cn(arrow, "right-1 sm:right-3")}>
          <ChevronRight className="size-6" strokeWidth={3} />
        </button>
      </div>
    </section>
  );
}
