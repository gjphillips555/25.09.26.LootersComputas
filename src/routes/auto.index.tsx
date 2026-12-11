import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CarFront, ClipboardCheck, Fingerprint, Link2, Loader2, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ListingCard, SearchEverywhere, autoApi } from "@/components/auto/auto-ui";
import { SharedLinkCard, type Viewer } from "@/components/auto/shared-link-card";
import {
  BODY_TYPES, FUELS, NZ_REGIONS, POPULAR_MAKES, SORTS, TRANSMISSIONS, type AutoListing, type SharedLink,
} from "@/lib/auto/shared";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auto/")({
  head: () => ({
    meta: [
      { title: "Siftah Auto · NZ cars for sale | Siftah Solutions" },
      { name: "description", content: "Browse and list cars for sale in New Zealand on Siftah Auto, and search Trade Me, Turners, AutoTrader and more in one place." },
    ],
  }),
  component: AutoBrowse,
});

const FIELDS = ["q", "make", "model", "yearMin", "yearMax", "priceMin", "priceMax", "odoMax", "region", "body", "fuel", "trans", "sort", "page", "kind"] as const;
const STRUCTURED = ["make", "model", "yearMin", "yearMax", "odoMax", "region", "body", "fuel", "trans"] as const;
type Field = (typeof FIELDS)[number];
type Filters = Partial<Record<Field, string>>;

function readUrl(): Filters {
  if (typeof window === "undefined") return {};
  const sp = new URLSearchParams(window.location.search);
  const f: Filters = {};
  for (const k of FIELDS) {
    const v = sp.get(k);
    if (v) f[k] = v;
  }
  return f;
}

type External = { id: string; label: string; ok: boolean; items: AutoListing[]; total: number };

function AutoBrowse() {
  const [filters, setFilters] = useState<Filters>({});
  const [draft, setDraft] = useState<Filters>({});
  const [items, setItems] = useState<AutoListing[]>([]);
  const [external, setExternal] = useState<External[]>([]);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(24);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [shared, setShared] = useState<SharedLink[]>([]);
  const [sharedTotal, setSharedTotal] = useState(0);
  const [viewer, setViewer] = useState<Viewer | null>(null);

  // Load filters from URL once
  useEffect(() => {
    const f = readUrl();
    setFilters(f);
    setDraft(f);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams();
    for (const k of FIELDS) {
      const v = filters[k];
      if (v) sp.set(k, v);
    }
    if (!sp.get("page")) sp.set("page", "1");
    if (!sp.get("sort")) sp.set("sort", "newest");
    const qs = sp.toString();
    try {
      const [listRes, sharedRes] = await Promise.all([
        autoApi<{ items: AutoListing[]; total: number; pageSize: number; external?: External[] }>(`/api/auto/listings?${qs}`),
        autoApi<{ items: SharedLink[]; total: number; viewer: Viewer | null }>(`/api/auto/shared?${qs}`),
      ]);
      if (listRes.ok) {
        setItems(listRes.data.items || []);
        setTotal(listRes.data.total || 0);
        setPageSize(listRes.data.pageSize || 24);
        setExternal(listRes.data.external || []);
      }
      if (sharedRes.ok) {
        setShared(sharedRes.data.items || []);
        setSharedTotal(sharedRes.data.total || 0);
        setViewer(sharedRes.data.viewer ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void load();
  }, [load]);

  // Sync URL
  useEffect(() => {
    const sp = new URLSearchParams();
    for (const k of FIELDS) {
      const v = filters[k];
      if (v) sp.set(k, v);
    }
    const qs = sp.toString();
    const next = qs ? `/auto?${qs}` : "/auto";
    if (typeof window !== "undefined" && window.location.pathname + window.location.search !== next) {
      window.history.replaceState(null, "", next);
    }
  }, [filters]);

  const set = (k: Field, v: string) => setDraft((d) => ({ ...d, [k]: v || undefined }));
  const apply = (e?: FormEvent) => {
    e?.preventDefault();
    setFilters({ ...draft, page: "1" });
  };
  const clear = () => {
    setDraft({});
    setFilters({});
  };

  const kind = filters.kind || "all";
  const page = Math.max(1, Number(filters.page) || 1);
  const pages = Math.max(1, Math.ceil(total / pageSize));

  const filteredShared = useMemo(() => {
    if (kind === "siftah") return [];
    return shared;
  }, [kind, shared]);

  const filteredItems = useMemo(() => {
    if (kind === "shared") return [];
    return items;
  }, [kind, items]);

  const filterPanel = (
    <div className="space-y-3 text-sm">
      <label className="block">
        <span className="text-xs font-bold text-[#55555c]">Make</span>
        <select value={draft.make || ""} onChange={(e) => set("make", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3">
          <option value="">Any make</option>
          {POPULAR_MAKES.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-bold text-[#55555c]">Model</span>
        <input value={draft.model || ""} onChange={(e) => set("model", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3" placeholder="e.g. Hilux" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-xs font-bold text-[#55555c]">Year from</span>
          <input type="number" value={draft.yearMin || ""} onChange={(e) => set("yearMin", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3" />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-[#55555c]">Year to</span>
          <input type="number" value={draft.yearMax || ""} onChange={(e) => set("yearMax", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3" />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-xs font-bold text-[#55555c]">Price min</span>
          <input type="number" value={draft.priceMin || ""} onChange={(e) => set("priceMin", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3" />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-[#55555c]">Price max</span>
          <input type="number" value={draft.priceMax || ""} onChange={(e) => set("priceMax", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3" />
        </label>
      </div>
      <label className="block">
        <span className="text-xs font-bold text-[#55555c]">Max odometer (km)</span>
        <input type="number" value={draft.odoMax || ""} onChange={(e) => set("odoMax", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3" />
      </label>
      <label className="block">
        <span className="text-xs font-bold text-[#55555c]">Region</span>
        <select value={draft.region || ""} onChange={(e) => set("region", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3">
          <option value="">Anywhere in NZ</option>
          {NZ_REGIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-bold text-[#55555c]">Body</span>
        <select value={draft.body || ""} onChange={(e) => set("body", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3">
          <option value="">Any</option>
          {BODY_TYPES.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-bold text-[#55555c]">Fuel</span>
        <select value={draft.fuel || ""} onChange={(e) => set("fuel", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3">
          <option value="">Any</option>
          {FUELS.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-bold text-[#55555c]">Transmission</span>
        <select value={draft.trans || ""} onChange={(e) => set("trans", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3">
          <option value="">Any</option>
          {TRANSMISSIONS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-bold text-[#55555c]">Sort</span>
        <select value={draft.sort || "newest"} onChange={(e) => set("sort", e.target.value)} className="mt-1 h-10 w-full rounded-xl border-2 border-[#0b0b0c] bg-white px-3">
          {SORTS.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </label>
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={() => apply()} className="flex-1 rounded-full bg-[#0b0b0c] py-2.5 text-xs font-bold text-white">Apply</button>
        <button type="button" onClick={clear} className="rounded-full border-2 border-[#0b0b0c] px-3 py-2.5 text-xs font-bold">Clear</button>
      </div>
    </div>
  );

  return (
    <AppShell>
      <section className="siftah-hero -mx-4 overflow-hidden px-4 py-8 text-white sm:mx-0 sm:mt-4 sm:rounded-[2rem] sm:px-8">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#5cc8f2]">Siftah Auto · New Zealand</p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl">Find your next <span className="text-[#e3121b]">ride</span></h1>
        <p className="mt-3 max-w-2xl text-sm text-white/75">
          Browse Siftah listings, share cars from other sites, and jump out to Trade Me, Turners and more — all from one place.
        </p>
        <form onSubmit={apply} className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border-2 border-white/20 bg-white px-3 py-2 text-[#0b0b0c]">
          <Search className="size-5 shrink-0 text-[#55555c]" />
          <input
            value={draft.q || ""}
            onChange={(e) => set("q", e.target.value)}
            placeholder="Search make, model or keyword (e.g. Hilux, Aqua, Ranger)"
            className="min-w-0 flex-1 bg-transparent text-sm text-[#0b0b0c] outline-none"
            aria-label="Search cars"
          />
          <button type="submit" className="rounded-full bg-[#e3121b] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#ff2a33]">Search</button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to={"/auto/sell" as "/"} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0b0b0c] hover:bg-[#5cc8f2]">
            <Plus className="size-4" /> List a vehicle
          </Link>
          <Link to={"/auto/share" as "/"} className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-sm font-bold hover:bg-white/10" data-testid="share-cta">
            <Link2 className="size-4" /> Share a car from another site
          </Link>
          <Link to={"/auto/rego" as "/"} className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-sm font-bold hover:bg-white/10" data-testid="rego-cta">
            <ClipboardCheck className="size-4" /> Rego Checker
          </Link>
          <Link to={"/auto/vin" as "/"} className="inline-flex items-center gap-1.5 rounded-full border border-[#5cc8f2]/50 bg-[#5cc8f2]/10 px-4 py-2 text-sm font-bold text-[#5cc8f2] hover:bg-[#5cc8f2]/20" data-testid="vin-guide-cta">
            <Fingerprint className="size-4" /> VIN Guide
          </Link>
          <Link to={"/plates/index.html" as "/"} className="inline-flex items-center gap-1.5 rounded-full border border-[#e3121b]/50 bg-[#e3121b] px-4 py-2 text-sm font-bold text-white hover:bg-[#ff2a33]" data-testid="plate-maker-cta">
            <CarFront className="size-4" /> Plate Maker
          </Link>
          <Link to={"/auto/sell" as "/"} hash="mine" className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-sm font-bold hover:bg-white/10">
            My listings
          </Link>
          <Link to={"/auto/parts" as "/"} className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-sm font-bold hover:bg-white/10">
            Autoparts
          </Link>
          <Link to={"/auto/yard" as "/"} className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-sm font-bold hover:bg-white/10">
            Yard stock
          </Link>
          <Link to={"/auto/misc" as "/"} className="inline-flex items-center gap-1.5 rounded-full border border-[#5cc8f2]/50 bg-[#5cc8f2]/10 px-4 py-2 text-sm font-bold text-[#5cc8f2] hover:bg-[#5cc8f2]/20">
            Misc Stuff
          </Link>
        </div>
      </section>

      <SearchEverywhere className="mt-4" q={filters.q} make={filters.make} model={filters.model} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border-2 border-[#0b0b0c] bg-[#f4f4f5] p-4">
            <p className="mb-3 font-display text-lg">Filters</p>
            {filterPanel}
          </div>
        </aside>

        <div>
          <div className="mb-3 flex flex-wrap gap-1 rounded-full border-2 border-[#0b0b0c] bg-white p-1 text-xs font-bold sm:inline-flex" role="tablist" aria-label="Show" data-testid="kind-toggle">
            {([["all", "All"], ["siftah", "Siftah listings"], ["shared", "Shared links"]] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={kind === k}
                onClick={() => setFilters((f) => ({ ...f, kind: k === "all" ? undefined : k, page: "1" }))}
                className={cn("rounded-full px-4 py-2", kind === k ? "bg-[#0b0b0c] text-white" : "text-[#0b0b0c] hover:bg-black/5")}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-[#55555c]" role="status">
              {loading ? (
                <span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading…</span>
              ) : (
                <>
                  {kind !== "shared" && <span>{total} Siftah listing{total === 1 ? "" : "s"}</span>}
                  {kind !== "siftah" && sharedTotal > 0 && (
                    <span>{kind !== "shared" ? " · " : ""}{sharedTotal} shared link{sharedTotal === 1 ? "" : "s"}</span>
                  )}
                </>
              )}
            </p>
            <button type="button" className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0b0b0c] bg-white px-3 py-1.5 text-xs font-bold lg:hidden" onClick={() => setShowFilters(true)}>
              <SlidersHorizontal className="size-4" /> Filters
            </button>
          </div>

          {filteredShared.length > 0 && (
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredShared.map((s) => (
                <SharedLinkCard key={s.id} link={s} viewer={viewer} onChanged={load} />
              ))}
            </div>
          )}

          {filteredItems.length === 0 && !loading && kind !== "shared" ? (
            <div className="rounded-3xl border-2 border-dashed border-black/20 p-10 text-center">
              <CarFront className="mx-auto size-12 text-[#e3121b]" />
              <h2 className="mt-3 font-display text-2xl">No matching listings yet</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#55555c]">Try clearing filters, or list a vehicle / share a car from another site.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link to={"/auto/sell" as "/"} className="rounded-full bg-[#e3121b] px-5 py-2.5 text-sm font-bold text-white">List a vehicle</Link>
                <Link to={"/auto/share" as "/"} className="rounded-full border-2 border-[#0b0b0c] px-5 py-2.5 text-sm font-bold">Share a link</Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}

          {pages > 1 && kind !== "shared" && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: String(page - 1) }))}
                className="rounded-full border-2 border-[#0b0b0c] bg-white px-4 py-2 text-xs font-bold disabled:opacity-40"
              >
                Prev
              </button>
              <span className="text-sm font-bold">Page {page} / {pages}</span>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setFilters((f) => ({ ...f, page: String(page + 1) }))}
                className="rounded-full border-2 border-[#0b0b0c] bg-white px-4 py-2 text-xs font-bold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}

          {external.some((e) => e.items.length > 0) && (
            <div className="mt-10 space-y-6">
              <h2 className="font-display text-2xl">Also on other sites</h2>
              {external.filter((e) => e.items.length).map((src) => (
                <div key={src.id}>
                  <p className="mb-3 text-sm font-bold text-[#55555c]">{src.label}</p>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {src.items.map((listing) => (
                      <ListingCard key={listing.id} listing={listing} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-xl">Filters</p>
              <button type="button" onClick={() => setShowFilters(false)} aria-label="Close" className="rounded-full p-2 hover:bg-black/5"><X className="size-5" /></button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </AppShell>
  );
}
