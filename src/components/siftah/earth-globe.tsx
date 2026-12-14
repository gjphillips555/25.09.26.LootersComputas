import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Crosshair, Minus, Mountain, Plus, RotateCcw } from "lucide-react";
import type { Map as MlMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const ESRI =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const LABELS =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";
const DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";

const PLACES: { label: string; center: [number, number]; zoom: number }[] = [
  { label: "World", center: [172, -41], zoom: 1.7 },
  { label: "NZ", center: [172.5, -41.2], zoom: 4.8 },
  { label: "Wellington", center: [174.7762, -41.2866], zoom: 13 },
  { label: "Auckland", center: [174.7633, -36.8485], zoom: 12 },
  { label: "Christchurch", center: [172.6362, -43.5321], zoom: 12 },
];

type Hit = { id: string; label: string; center: [number, number] };

function gibsTiles(date: string) {
  return `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/${date}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`;
}

async function latestGibsDate() {
  const today = new Date();
  const checks = await Promise.all(
    Array.from({ length: 16 }, async (_, i) => {
      const day = new Date(today);
      day.setUTCDate(day.getUTCDate() - i);
      const iso = day.toISOString().slice(0, 10);
      try {
        const res = await fetch(gibsTiles(iso).replace("{z}", "1").replace("{y}", "0").replace("{x}", "0"), {
          method: "GET",
        });
        return res.ok ? iso : "";
      } catch {
        return "";
      }
    }),
  );
  return checks.find(Boolean) || "2026-11-02";
}

/**
 * Satellite globe. Esri imagery zooms to rooftops. NASA VIIRS is the latest published pass (~250 m).
 */
export function EarthGlobe() {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"sharp" | "latest">("sharp");
  const [terrain, setTerrain] = useState(true);
  const [gibsDate, setGibsDate] = useState("2026-11-02");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    let dead = false;
    void latestGibsDate().then((iso) => {
      if (!dead) setGibsDate(iso);
    });
    return () => {
      dead = true;
    };
  }, []);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    let map: MlMap | null = null;
    void import("maplibre-gl").then((ml) => {
      if (dead || !host.current) return;
      map = new ml.Map({
        container: host.current,
        attributionControl: { compact: true },
        minZoom: 0.8,
        maxZoom: 19,
        center: [172, -41],
        zoom: 1.7,
        pitch: 18,
        style: {
          version: 8,
          projection: { type: "globe" },
          sources: {
            sat: {
              type: "raster",
              tiles: [ESRI],
              tileSize: 256,
              maxzoom: 19,
              attribution: "© Esri, Maxar, Earthstar Geographics",
            },
            labels: { type: "raster", tiles: [LABELS], tileSize: 256, maxzoom: 19 },
          },
          layers: [
            { id: "bg", type: "background", paint: { "background-color": "#071018" } },
            { id: "sat", type: "raster", source: "sat" },
            { id: "labels", type: "raster", source: "labels", paint: { "raster-opacity": 0.92 } },
          ],
        },
      });
      map.addControl(new ml.NavigationControl({ visualizePitch: true, showCompass: true }), "bottom-right");
      map.on("load", () => {
        if (dead || !map) return;
        map.addSource("dem", {
          type: "raster-dem",
          tiles: [DEM],
          encoding: "terrarium",
          tileSize: 256,
          maxzoom: 15,
        });
        map.setTerrain({ source: "dem", exaggeration: 1.15 });
        mapRef.current = map;
        setReady(true);
      });
    });
    return () => {
      dead = true;
      mapRef.current = null;
      map?.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const source = map.getSource("sat") as { setTiles?: (tiles: string[]) => void } | undefined;
    if (!source?.setTiles) return;
    if (mode === "sharp") {
      source.setTiles([ESRI]);
      map.setMaxZoom(19);
      return;
    }
    source.setTiles([gibsTiles(gibsDate)]);
    map.setMaxZoom(9);
    if (map.getZoom() > 8.4) map.easeTo({ zoom: 8, duration: 600 });
  }, [mode, gibsDate, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !map.getSource("dem")) return;
    map.setTerrain(terrain ? { source: "dem", exaggeration: 1.15 } : null);
  }, [terrain, ready]);

  const fly = (center: [number, number], zoom: number) => {
    setHits([]);
    mapRef.current?.flyTo({ center, zoom, essential: true, duration: 1600 });
  };

  const onSearch = async (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;
    setNote("");
    try {
      const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lang=en`);
      const data = (await res.json()) as {
        features?: { geometry?: { coordinates?: number[] }; properties?: Record<string, string> }[];
      };
      const next: Hit[] = (data.features ?? [])
        .map((feature, index) => {
          const [lon, lat] = feature.geometry?.coordinates ?? [];
          if (typeof lon !== "number" || typeof lat !== "number") return null;
          const p = feature.properties ?? {};
          const label = [p.name, p.city || p.state, p.country].filter(Boolean).join(", ");
          return { id: `${lon},${lat},${index}`, label: label || q, center: [lon, lat] as [number, number] };
        })
        .filter((hit): hit is Hit => Boolean(hit));
      setHits(next);
      if (!next.length) setNote("No places matched.");
    } catch {
      setNote("Search is offline. Try a place chip.");
    }
  };

  const locate = () => {
    if (!navigator.geolocation) {
      setNote("This browser has no location.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => fly([pos.coords.longitude, pos.coords.latitude], 15),
      () => setNote("Location was blocked."),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <div className="earth-map fixed inset-0 z-30 bg-[#071018]">
      <div ref={host} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-[6.75rem] z-10 flex flex-col gap-2 px-3 sm:top-[8.75rem] md:top-[4.75rem] md:right-3 md:left-auto md:w-[min(26rem,46vw)]">
        <form onSubmit={onSearch} className="pointer-events-auto relative">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a place"
            aria-label="Search a place"
            className="h-10 w-full rounded-full border border-white/15 bg-[#0b0b0c]/85 px-4 text-sm font-bold text-white outline-none backdrop-blur placeholder:text-white/40 focus:border-[#e3121b]"
          />
          {hits.length > 0 && (
            <ul className="absolute top-12 right-0 left-0 overflow-hidden rounded-2xl border border-white/10 bg-white text-[#0b0b0c] shadow-xl">
              {hits.map((hit) => (
                <li key={hit.id}>
                  <button
                    type="button"
                    className="block w-full truncate px-3 py-2 text-left text-sm font-bold hover:bg-[#e3121b] hover:text-white"
                    onClick={() => {
                      setQuery(hit.label);
                      fly(hit.center, 14);
                    }}
                  >
                    {hit.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>
        <div className="flex flex-wrap gap-1.5">
          <Chip active={mode === "sharp"} onClick={() => setMode("sharp")}>
            Rooftops
          </Chip>
          <Chip active={mode === "latest"} onClick={() => setMode("latest")}>
            Latest pass
          </Chip>
          <Chip active={terrain} onClick={() => setTerrain((on) => !on)}>
            <Mountain className="size-3.5" /> Terrain
          </Chip>
          {PLACES.map((place) => (
            <Chip key={place.label} onClick={() => fly(place.center, place.zoom)}>
              {place.label}
            </Chip>
          ))}
        </div>
        <p className="max-w-md text-[10px] font-bold leading-snug text-white/80 drop-shadow">
          {mode === "sharp"
            ? "Esri satellite composite. Zoom from the globe down to rooftops. Not a live camera."
            : `NASA VIIRS day ${gibsDate}. About 250 m. The newest published pass, not this minute.`}
          {note ? ` ${note}` : ""}
        </p>
      </div>
      <div
        className="absolute left-3 z-10 flex flex-col gap-1"
        style={{ bottom: "calc(8.75rem + env(safe-area-inset-bottom))" }}
      >
        <Round
          label="Zoom in"
          onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
        >
          <Plus className="size-4" />
        </Round>
        <Round label="Zoom out" onClick={() => mapRef.current?.zoomOut({ duration: 250 })}>
          <Minus className="size-4" />
        </Round>
        <Round label="My location" onClick={locate}>
          <Crosshair className="size-4" />
        </Round>
        <Round label="Reset view" onClick={() => fly([172, -41], 1.7)}>
          <RotateCcw className="size-4" />
        </Round>
      </div>
      {!ready && (
        <p className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-black uppercase tracking-[0.18em] text-white">
          Loading globe
        </p>
      )}
      <style>{`
        .earth-map .maplibregl-ctrl-bottom-right,
        .earth-map .maplibregl-ctrl-bottom-left { bottom: calc(5.6rem + env(safe-area-inset-bottom)); }
        .earth-map .maplibregl-ctrl-attrib { background: rgba(11,11,12,.75); color: #fff; font-size: 10px; }
        .earth-map .maplibregl-ctrl-attrib a { color: #fff; }
        .earth-map .maplibregl-ctrl-group { background: #0b0b0c; border: 1px solid rgba(255,255,255,.2); }
        .earth-map .maplibregl-ctrl-group button { filter: invert(1); }
      `}</style>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`pointer-events-auto inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wide ${
        active ? "bg-[#e3121b] text-white" : "bg-white/90 text-[#0b0b0c]"
      }`}
    >
      {children}
    </button>
  );
}

function Round({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex size-10 items-center justify-center rounded-full border border-white/15 bg-[#0b0b0c]/85 text-white shadow-lg backdrop-blur"
    >
      {children}
    </button>
  );
}
