import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Search } from "lucide-react";
import yard from "@/lib/avondale-yard.json";

export const Route = createFileRoute("/auto/yard")({
  component: YardStockPage,
});

type Car = { id: string; make: string; model: string; label: string };

const CARS = yard as Car[];

const PULL_PARTS = [
  "Engine (flexiplate to manifold)",
  "Cylinder head",
  "Auto gearbox",
  "Starter motor (with motor and gearbox)",
  "Lights, mirrors, panels",
  "Interior and trim",
];

function YardStockPage() {
  const [q, setQ] = useState("");
  const [make, setMake] = useState("");
  const makes = useMemo(() => Array.from(new Set(CARS.map((c) => c.make))).sort(), []);
  const visible = CARS.filter((c) => {
    const blob = `${c.make} ${c.model} ${c.label}`.toLowerCase();
    return blob.includes(q.toLowerCase()) && (!make || c.make === make);
  });

  return (
    <AppShell>
      <section className="siftah-hero -mx-4 overflow-hidden px-4 py-8 text-white sm:mx-0 sm:mt-4 sm:rounded-[2rem] sm:px-8">
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#5cc8f2]">Auto · yard reference</p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl">
          Avondale <span className="text-[#e3121b]">yard stock</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-white/75">
          Cars listed at Pick-a-Part Avondale (ref page 10362). Parts come off the car in the yard — Looters does not sell those parts online. Use Parts wanted if you want us to source one and deliver it. Afterpay is available on Trade Me purchases when that option is offered.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to={"/auto/parts" as "/"} className="rounded-full bg-[#e3121b] px-5 py-2.5 text-sm font-bold text-white">
            Request a part
          </Link>
          <a
            href="https://www.pickapart.co.nz/webpage/webpage.asp?Ref=10362&locationid=6"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-bold"
          >
            Open yard page
          </a>
        </div>
      </section>

      <ul className="mt-5 flex flex-wrap gap-2">
        {PULL_PARTS.map((part) => (
          <li key={part} className="rounded-full border border-black/15 bg-white px-3 py-1 text-xs font-bold text-[#0b0b0c]">
            {part}
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_14rem]">
        <div className="flex items-center gap-2 rounded-2xl border-2 border-[#0b0b0c] bg-white px-4">
          <Search className="size-5 text-[#55555c]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search make or model"
            className="h-12 min-w-0 flex-1 bg-transparent text-sm text-[#0b0b0c] outline-none"
          />
        </div>
        <select
          value={make}
          onChange={(e) => setMake(e.target.value)}
          className="h-12 rounded-2xl border-2 border-[#0b0b0c] bg-white px-3 text-sm text-[#0b0b0c]"
        >
          <option value="">All makes</option>
          {makes.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{visible.length} vehicles in this snapshot</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((car) => (
          <article key={car.id} className="rounded-2xl border-2 border-[#0b0b0c] bg-white p-4 text-[#0b0b0c]">
            <p className="text-[11px] font-black uppercase tracking-wide text-[#e3121b]">{car.make}</p>
            <h2 className="font-display text-lg leading-tight">{car.model}</h2>
            <p className="mt-2 text-xs text-muted-foreground">Yard id {car.id} · pull parts on site</p>
            <Link to={"/auto/parts" as "/"} className="mt-3 inline-block text-xs font-bold underline">
              Ask Looters to source a part
            </Link>
          </article>
        ))}
      </div>
    </AppShell>
  );
}
