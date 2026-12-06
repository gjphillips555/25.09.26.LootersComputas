import { useState, type ChangeEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/admin/parts-import")({ component: PartsImportPage });

type ImportRow = {
  id?: string; title: string; make?: string; model?: string; description?: string;
  category?: string; sourceRegion?: string; partNumber?: string; yearFrom?: number | null;
  yearTo?: number | null; engine?: string; variant?: string; condition?: string;
  fitmentNotes?: string; sourceSystem?: string; sourceListingId?: string;
  supplier: string; supplierUrl?: string; cost: number; delivery: number;
  imageUrl?: string; imagePermission?: boolean; publish?: boolean; stockConfirmed?: boolean;
};
type ImportResult = { row: number; ok: boolean; id?: string; error?: string };

function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n") { row.push(cell.trim()); if (row.some((v) => v)) rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  row.push(cell.trim());
  if (row.some((v) => v)) rows.push(row);
  if (quoted) throw new Error("CSV has an unclosed quote.");
  return rows;
}
function bool(value: string | undefined) {
  return ["true", "yes", "1", "y"].includes((value || "").trim().toLowerCase());
}
function rowsFromCsv(input: string): ImportRow[] {
  const matrix = parseCsv(input);
  if (matrix.length < 2) throw new Error("The CSV needs a header and at least one parts row.");
  const headers = matrix[0].map((h) => h.trim().toLowerCase().replace(/[ _-]/g, ""));
  const get = (row: string[], key: string, aliases: string[] = []) => {
    const i = headers.findIndex((h) => [key, ...aliases].includes(h));
    return i < 0 ? "" : row[i] || "";
  };
  return matrix.slice(1).map((row) => ({
    id: get(row, "id") || undefined,
    title: get(row, "title", ["part", "partname"]),
    make: get(row, "make") || undefined,
    model: get(row, "model") || undefined,
    description: get(row, "description", ["details"]) || undefined,
    category: get(row, "category") || "Other",
    sourceRegion: get(row, "sourceregion", ["region"]) || "New Zealand",
    partNumber: get(row, "partnumber", ["oepartnumber", "oemnumber"]) || undefined,
    yearFrom: get(row, "yearfrom", ["yearstart"]) ? Number(get(row, "yearfrom", ["yearstart"])) : null,
    yearTo: get(row, "yearto", ["yearend"]) ? Number(get(row, "yearto", ["yearend"])) : null,
    engine: get(row, "engine") || undefined,
    variant: get(row, "variant", ["series"]) || undefined,
    condition: get(row, "condition") || "Unknown",
    fitmentNotes: get(row, "fitmentnotes", ["fitment"]) || undefined,
    sourceSystem: get(row, "sourcesystem", ["source"]) || "Manual",
    sourceListingId: get(row, "sourcelistingid", ["externalid", "listingid"]) || undefined,
    supplier: get(row, "supplier", ["suppliername"]),
    supplierUrl: get(row, "supplierurl", ["sourceurl"]) || undefined,
    cost: Number(get(row, "cost", ["suppliercost"])),
    delivery: Number(get(row, "delivery", ["deliverycost"]) || 0),
    imageUrl: get(row, "imageurl") || undefined,
    imagePermission: bool(get(row, "imagepermission")),
    publish: bool(get(row, "publish")),
    stockConfirmed: bool(get(row, "stockconfirmed")),
  }));
}

function PartsImportPage() {
  const { user, isPending } = useCurrentUserState();
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [results, setResults] = useState<ImportResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(""); setResults([]); setRows([]);
    try {
      if (!file.name.toLowerCase().endsWith(".csv")) throw new Error("Choose a .csv file.");
      const parsed = rowsFromCsv(await file.text());
      if (parsed.length > 5000) throw new Error("Import up to 5,000 rows per file. Split larger files into batches.");
      setRows(parsed); setFileName(file.name);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not read CSV."); }
    event.target.value = "";
  }

  async function importRows() {
    setBusy(true); setError(""); setResults([]); setDone(0); setTotal(rows.length);
    const all: ImportResult[] = [];
    try {
      for (let start = 0; start < rows.length; start += 500) {
        const batch = rows.slice(start, start + 500);
        const response = await fetch("/api/auto/parts", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "bulk_import", items: batch }),
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Bulk import failed. Sign in with an authorised admin account.");
        const batchResults = (payload.results || []) as ImportResult[];
        all.push(...batchResults.map((r) => ({ ...r, row: r.row + start })));
        setResults([...all]); setDone(Math.min(start + batch.length, rows.length));
      }
      setRows([]);
    } catch (e) { setError(e instanceof Error ? e.message : "Import failed."); }
    finally { setBusy(false); }
  }

  if (isPending) return <main className="mx-auto max-w-4xl p-6">Checking sign-in…</main>;
  if (!user) return <main className="mx-auto max-w-lg p-6"><section className="rounded-2xl border bg-card p-6 text-center"><h1 className="text-2xl font-bold">Admin sign-in required</h1><a className="mt-4 inline-flex rounded-xl bg-red-600 px-5 py-3 font-bold text-white" href="/login?callbackURL=%2Fadmin%2Fparts-import">Sign in</a><p className="mt-4"><Link to="/admin" className="underline">Back to Admin Toolbox</Link></p></section></main>;

  const successful = results.filter((r) => r.ok).length;
  const failed = results.length - successful;
  return <main className="mx-auto min-h-dvh max-w-5xl space-y-5 px-4 py-6">
    <header className="rounded-2xl bg-[#09090c] p-5 text-white"><p className="text-xs font-black uppercase tracking-widest text-red-400">Looters Autoparts · Admin</p><h1 className="mt-2 text-3xl font-black">Bulk catalogue importer</h1><p className="mt-2 max-w-2xl text-sm text-white/70">Load up to 5,000 supplier part records from CSV. Imports run in batches of 500 and remain drafts until you explicitly confirm stock and publish.</p><Link to="/admin" className="mt-4 inline-block text-sm underline">← Back to Admin Toolbox</Link></header>
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-bold">1. Select a CSV file</h2>
      <p className="mt-1 text-sm text-muted-foreground">Import fitment-rich listings with part numbers, year ranges, engine and variant details, source IDs and private supplier pricing.</p><a href="/templates/looters-autoparts-import-template.csv" download className="mt-2 inline-flex rounded-lg border border-border px-3 py-2 text-xs font-bold underline">Download CSV template</a>
      <label className="mt-4 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-border p-8 text-center hover:bg-secondary/40"><span className="text-3xl">📄</span><span className="mt-2 font-bold">Choose parts CSV</span><span className="mt-1 text-xs text-muted-foreground">CSV only · up to 5,000 rows</span><input type="file" accept=".csv,text/csv" className="sr-only" onChange={chooseFile}/></label>
      {fileName && <p className="mt-3 text-sm font-semibold">{fileName} · {rows.length.toLocaleString()} rows ready</p>}
    </section>
    {rows.length > 0 && <section className="rounded-2xl border border-border bg-card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">2. Preview before import</h2><span className="text-xs text-muted-foreground">{rows.length.toLocaleString()} rows</span></div><p className="mt-1 text-xs text-muted-foreground">All imported rows start as drafts unless both publish and stockConfirmed are set to true. Part numbers and vehicle fitment are searchable. Supplier costs and supplier details remain private. Imports stay drafts until stock and fitment are confirmed.</p><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead><tr className="border-b border-border text-muted-foreground">{["Part","Vehicle","Part no. / fitment","Category","Region","Supplier","Cost","Publish"].map((h)=><th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>{rows.slice(0,12).map((r,i)=><tr key={i} className="border-b border-border/60"><td className="p-2 font-semibold">{r.title||"—"}</td><td className="p-2">{[r.make,r.model].filter(Boolean).join(" ")||"—"}</td><td className="p-2">{[r.partNumber,r.yearFrom&&r.yearTo?(r.yearFrom+"–"+r.yearTo):r.yearFrom||r.yearTo,r.engine,r.variant,r.condition].filter(Boolean).join(" · ")||"—"}</td><td className="p-2">{r.category}</td><td className="p-2">{r.sourceRegion}</td><td className="p-2">{r.supplier||"—"}</td><td className="p-2">{Number.isFinite(r.cost)?r.cost.toFixed(2):"Invalid"}</td><td className="p-2">{r.publish&&r.stockConfirmed?"Yes":"Draft"}</td></tr>)}</tbody></table></div>{rows.length>12&&<p className="mt-2 text-xs text-muted-foreground">Showing first 12 rows only.</p>}<button disabled={busy} onClick={importRows} className="mt-5 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy?"Importing…":"Import "+rows.length.toLocaleString()+" parts"}</button></section>}
    {(busy||results.length>0)&&<section className="rounded-2xl border border-border bg-card p-5"><h2 className="font-bold">Import results</h2><p className="mt-1 text-sm text-muted-foreground">{done.toLocaleString()} / {total.toLocaleString()} processed · {successful.toLocaleString()} imported · {failed.toLocaleString()} failed</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-red-600 transition-all" style={{width:total?((done/total)*100)+"%":"0%"}}/></div>{results.filter(r=>!r.ok).slice(0,30).map(r=><p key={r.row} className="mt-2 text-xs text-red-500">Row {r.row}: {r.error}</p>)}</section>}
    {error&&<p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500">{error}</p>}
  </main>;
}
