import { createFileRoute } from "@tanstack/react-router";
import { createHash, randomUUID } from "node:crypto";
import { getSql } from "@/lib/db";
import { getAdminAccess } from "@/lib/admin.server";

async function ensureTables(sql: Awaited<ReturnType<typeof getSql>>) {
  await sql.query(`create table if not exists looters_parts_wanted (id text primary key, customer_name text not null, email text not null, phone text, vehicle_make text not null, vehicle_model text not null, vehicle_year integer, engine text, part_name text not null, part_details text, condition_preference text not null default 'either', budget_nzd numeric(12,2), delivery_postcode text, status text not null default 'new' check(status in ('new','in_progress','quoted','fulfilled','closed')), admin_note text, created_at timestamptz not null default now(), updated_at timestamptz not null default now())`);
  await sql.query(`create table if not exists looters_auto_parts (id text primary key, title text not null, make text, model text, description text not null default '', image_url text, image_permission boolean not null default false, supplier_name text not null, supplier_url text, supplier_cost numeric(12,2) not null check(supplier_cost>=0), delivery_cost numeric(12,2) not null default 0 check(delivery_cost>=0), stock_checked_at timestamptz, status text not null default 'draft' check(status in ('draft','active','paused','sold')), created_at timestamptz not null default now(), updated_at timestamptz not null default now())`);
}
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
function s(value: unknown, max = 500) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function publicPartDescription(value: unknown, supplier: unknown) {
  let description = s(value, 3000);
  const supplierName = s(supplier, 160).toLowerCase();
  if (supplierName) {
    let position = description.toLowerCase().indexOf(supplierName);
    while (position !== -1) {
      description = description.slice(0, position) + description.slice(position + supplierName.length);
      position = description.toLowerCase().indexOf(supplierName);
    }
  }
  return description
    .replace(/\bby\s*\./gi, "")
    .replace(/Supplier listing only:\s*/gi, "Availability, exact fitment, condition, price, warranty and delivery are confirmed before ordering. ")
    .replace(/\s+([,.])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

type PartRow = {
  id: string; title: string; make: string | null; model: string | null; category: string; source_region: string; description: string;
  image_url: string | null; part_number: string | null; vehicle_year_from: number | null; vehicle_year_to: number | null; engine: string | null;
  variant: string | null; condition: string; fitment_notes: string | null; price_nzd: number; stock_checked_at: string | null;
};
const PER_PAGE_MAX = 5000;
const SORTS = ["newest", "price_asc", "price_desc", "title", "year_desc"] as const;

function countBy(rows: PartRow[], pick: (p: PartRow) => string | null | undefined) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const key = pick(row);
    if (key) counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, count]) => ({ name, count }));
}

/** Filters, sorts and paginates the active catalogue on the server so the browser only receives one page. */
function queryCatalogue(all: PartRow[], params: URLSearchParams) {
  const q = s(params.get("q"), 120).toLowerCase();
  const make = s(params.get("make"), 80);
  const category = s(params.get("category"), 80);
  const region = s(params.get("region"), 40) || "all";
  const condition = s(params.get("condition"), 40);
  const minRaw = params.get("minPrice");
  const maxRaw = params.get("maxPrice");
  const min = minRaw !== null && minRaw !== "" && Number.isFinite(Number(minRaw)) ? Number(minRaw) : null;
  const max = maxRaw !== null && maxRaw !== "" && Number.isFinite(Number(maxRaw)) ? Number(maxRaw) : null;
  const sortParam = params.get("sort") || "newest";
  const sort = (SORTS as readonly string[]).includes(sortParam) ? sortParam : "newest";
  const terms = q.split(/\s+/).filter(Boolean);
  const matches = all.filter((p) => {
    if (make && p.make !== make) return false;
    if (category && p.category !== category) return false;
    if (region !== "all" && (p.source_region || "New Zealand") !== region) return false;
    if (condition && p.condition !== condition) return false;
    if (min !== null && p.price_nzd < min) return false;
    if (max !== null && p.price_nzd > max) return false;
    if (!terms.length) return true;
    const haystack = [p.title, p.make, p.model, p.category, p.description, p.part_number, p.vehicle_year_from, p.vehicle_year_to, p.engine, p.variant, p.fitment_notes].join(" ").toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
  if (sort === "price_asc") matches.sort((a, b) => a.price_nzd - b.price_nzd);
  else if (sort === "price_desc") matches.sort((a, b) => b.price_nzd - a.price_nzd);
  else if (sort === "title") matches.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort === "year_desc") matches.sort((a, b) => (b.vehicle_year_to || b.vehicle_year_from || 0) - (a.vehicle_year_to || a.vehicle_year_from || 0));
  const perPageRaw = params.get("perPage");
  const perPage = perPageRaw === "all" ? PER_PAGE_MAX : Math.min(PER_PAGE_MAX, Math.max(1, Math.floor(Number(perPageRaw)) || 50));
  const pages = Math.max(1, Math.ceil(matches.length / perPage));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.get("page"))) || 1));
  const prices = all.map((p) => p.price_nzd);
  return {
    items: matches.slice((page - 1) * perPage, page * perPage),
    total: matches.length,
    catalogueTotal: all.length,
    page,
    pages,
    perPage,
    facets: {
      categories: countBy(all, (p) => p.category),
      makes: countBy(all, (p) => p.make),
      regions: countBy(all, (p) => p.source_region || "New Zealand"),
      conditions: countBy(all, (p) => p.condition),
      price: { min: prices.length ? Math.floor(Math.min(...prices)) : 0, max: prices.length ? Math.ceil(Math.max(...prices)) : 0 },
    },
  };
}

export const Route = createFileRoute("/api/auto/parts")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const sql = await getSql();
        await ensureTables(sql);
        const op = new URL(request.url).searchParams.get("op") || "catalogue";
        if (op === "catalogue" || op === "featured") {
          const rows = await sql.query("select id,title,make,model,coalesce(category,'Other') as category,coalesce(source_region,'New Zealand') as source_region,description,image_url,part_number,vehicle_year_from,vehicle_year_to,engine,variant,condition,fitment_notes,supplier_name as _supplier_name,round((supplier_cost+delivery_cost)*1.25,2)::float as price_nzd,stock_checked_at from looters_auto_parts where status='active' order by created_at desc limit 5000");
          const all = rows.map(({ _supplier_name, ...part }) => ({ ...part, description: publicPartDescription(part.description, _supplier_name) })) as PartRow[];
          if (op === "featured") {
            // A few parts from different categories (photos first) for the homepage carousel.
            const groups = new Map<string, PartRow[]>();
            for (const part of [...all].sort((a, b) => Number(Boolean(b.image_url)) - Number(Boolean(a.image_url)))) {
              const list = groups.get(part.category) || [];
              list.push(part);
              groups.set(part.category, list);
            }
            const picked: PartRow[] = [];
            const limit = Math.min(12, Math.max(1, Number(new URL(request.url).searchParams.get("limit")) || 8));
            for (let round = 0; picked.length < limit; round++) {
              let added = false;
              for (const list of groups.values()) {
                if (list[round] && picked.length < limit) { picked.push(list[round]); added = true; }
              }
              if (!added) break;
            }
            return json({ items: picked, total: all.length });
          }
          return json(queryCatalogue(all, new URL(request.url).searchParams));
        }
        const admin = await getAdminAccess().catch(() => null);
        if (!admin) return json({ error: "Admin access required." }, 403);
        if (op === "mail") {
          const requests = await sql.query("select * from looters_parts_wanted order by created_at desc limit 300");
          const parts = await sql.query("select id,title,supplier_name,status,round((supplier_cost+delivery_cost)*1.25,2)::float as price_nzd from looters_auto_parts order by created_at desc limit 300");
          return json({ requests, parts });
        }
        return json({ error: "Unknown operation." }, 400);
      },
      POST: async ({ request }) => {
        const origin = request.headers.get("origin");
        if (origin && origin !== new URL(request.url).origin) return json({ error: "Invalid request origin." }, 403);
        const body = await request.json().catch(() => null) as Record<string, unknown> | null;
        if (!body) return json({ error: "Invalid request." }, 400);
        const sql = await getSql();
        await ensureTables(sql);
        if (body.action === "wanted") {
          if (s(body.website, 200)) return json({ ok: true });
          const name = s(body.name, 120);
          const email = s(body.email, 180).toLowerCase();
          const make = s(body.vehicleMake, 80);
          const model = s(body.vehicleModel, 100);
          const part = s(body.partName, 160);
          const condition = s(body.condition, 20) || "either";
          const emailParts = email.split("@");
          const emailValid = emailParts.length === 2 && emailParts[0].length > 0 && emailParts[1].includes(".") && !emailParts[1].startsWith(".") && !emailParts[1].endsWith(".") && !email.includes(" ");
          if (!name || !emailValid || !make || !model || !part) {
            return json({ error: "Complete your name, valid email, vehicle make/model and part needed." }, 400);
          }
          if (!["new", "used", "either"].includes(condition)) return json({ error: "Choose new, used or either." }, 400);
          const budget = body.budget == null || body.budget === "" ? null : Number(body.budget);
          if (budget !== null && (!Number.isFinite(budget) || budget < 0 || budget > 1000000)) return json({ error: "Enter a valid budget." }, 400);
          const year = body.vehicleYear == null || body.vehicleYear === "" ? null : Number(body.vehicleYear);
          if (year !== null && (!Number.isInteger(year) || year < 1950 || year > new Date().getFullYear() + 1)) return json({ error: "Enter a valid year." }, 400);
          await sql.query(
            "insert into looters_parts_wanted(id,customer_name,email,phone,vehicle_make,vehicle_model,vehicle_year,engine,part_name,part_details,condition_preference,budget_nzd,delivery_postcode) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)",
            [randomUUID(), name, email, s(body.phone, 40) || null, make, model, year, s(body.engine, 80) || null, part, s(body.details, 2000) || null, condition, budget, s(body.postcode, 12) || null]
          );
          return json({ ok: true });
        }
        const admin = await getAdminAccess().catch(() => null);
        if (!admin) return json({ error: "Admin access required." }, 403);
        if (body.action === "bulk_import") {
          const rows = Array.isArray(body.items) ? body.items : [];
          if (!rows.length) return json({ error: "Add at least one part row." }, 400);
          if (rows.length > 500) return json({ error: "Import up to 500 parts per batch." }, 400);
          const results: Array<{ row: number; id?: string; ok: boolean; error?: string }> = [];
          for (let index = 0; index < rows.length; index++) {
            const row = rows[index] as Record<string, unknown>;
            if (!row || typeof row !== "object" || Array.isArray(row)) {
              results.push({ row: index + 1, ok: false, error: "Row must be an object." });
              continue;
            }
            const title = s(row.title, 180);
            const supplier = s(row.supplier, 160);
            const make = s(row.make, 80);
            const model = s(row.model, 100);
            const cost = Number(row.cost);
            const delivery = row.delivery == null || row.delivery === "" ? 0 : Number(row.delivery);
            const image = s(row.imageUrl, 1000);
            const permission = row.imagePermission === true;
            const sourceRegion = s(row.sourceRegion, 40) || "New Zealand";
            const category = s(row.category, 80) || "Other";
            const partNumber = s(row.partNumber, 100);
            const yearFrom = row.yearFrom == null || row.yearFrom === "" ? null : Number(row.yearFrom);
            const yearTo = row.yearTo == null || row.yearTo === "" ? null : Number(row.yearTo);
            const condition = s(row.condition, 30) || "Unknown";
            const engine = s(row.engine, 100);
            const variant = s(row.variant, 120);
            const fitmentNotes = s(row.fitmentNotes, 1200);
            const sourceSystem = s(row.sourceSystem, 40) || "Manual";
            const sourceListingId = s(row.sourceListingId, 180);
            const publish = row.publish === true && row.stockConfirmed === true;
            if ((yearFrom !== null && (!Number.isInteger(yearFrom) || yearFrom < 1950 || yearFrom > 2100)) || (yearTo !== null && (!Number.isInteger(yearTo) || yearTo < 1950 || yearTo > 2100)) || (yearFrom !== null && yearTo !== null && yearFrom > yearTo)) {
              results.push({ row: index + 1, ok: false, error: "Vehicle year range is invalid." });
              continue;
            }
            if (!["New", "Used", "Reconditioned", "Unknown"].includes(condition)) {
              results.push({ row: index + 1, ok: false, error: "Condition must be New, Used, Reconditioned or Unknown." });
              continue;
            }
            if (!title || !supplier || !Number.isFinite(cost) || cost < 0 || !Number.isFinite(delivery) || delivery < 0) {
              results.push({ row: index + 1, ok: false, error: "Title, supplier, and valid non-negative supplier/delivery costs are required." });
              continue;
            }
            if (!["New Zealand", "Offshore"].includes(sourceRegion)) {
              results.push({ row: index + 1, ok: false, error: "Region must be New Zealand or Offshore." });
              continue;
            }
            if (image && (!permission || !image.startsWith("https://"))) {
              results.push({ row: index + 1, ok: false, error: "Image URL requires confirmed reuse permission and HTTPS." });
              continue;
            }
            const suppliedId = s(row.id, 40);
            const fingerprint = sourceListingId ? [sourceSystem.toLowerCase(), sourceListingId].join("|") : [supplier.toLowerCase(), title.toLowerCase(), make.toLowerCase(), model.toLowerCase(), sourceRegion.toLowerCase()].join("|");
            const id = suppliedId || "imp-" + createHash("sha256").update(fingerprint).digest("hex").slice(0, 32);
            const status = publish ? "active" : "draft";
            try {
              await sql.query(
                "insert into looters_auto_parts(id,title,make,model,description,image_url,image_permission,supplier_name,supplier_url,supplier_cost,delivery_cost,stock_checked_at,status,category,source_region,part_number,vehicle_year_from,vehicle_year_to,engine,variant,condition,fitment_notes,source_system,source_listing_id,last_seen_at,source_checked_at) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,case when $12='active' then now() else null end,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,now(),now()) on conflict(id) do update set title=excluded.title,make=excluded.make,model=excluded.model,description=excluded.description,image_url=excluded.image_url,image_permission=excluded.image_permission,supplier_name=excluded.supplier_name,supplier_url=excluded.supplier_url,supplier_cost=excluded.supplier_cost,delivery_cost=excluded.delivery_cost,stock_checked_at=case when excluded.status='active' then now() else null end,status=excluded.status,category=excluded.category,source_region=excluded.source_region,part_number=excluded.part_number,vehicle_year_from=excluded.vehicle_year_from,vehicle_year_to=excluded.vehicle_year_to,engine=excluded.engine,variant=excluded.variant,condition=excluded.condition,fitment_notes=excluded.fitment_notes,source_system=excluded.source_system,source_listing_id=excluded.source_listing_id,last_seen_at=now(),source_checked_at=now(),updated_at=now()",
                [id, title, make || null, model || null, s(row.description, 3000), image || null, permission, supplier, s(row.supplierUrl, 1000) || null, cost, delivery, status, category, sourceRegion, partNumber || null, yearFrom, yearTo, engine || null, variant || null, condition, fitmentNotes || null, sourceSystem, sourceListingId || null]
              );
              results.push({ row: index + 1, id, ok: true });
            } catch {
              results.push({ row: index + 1, ok: false, error: "Database rejected this row." });
            }
          }
          const imported = results.filter((item) => item.ok).length;
          return json({ ok: imported > 0, imported, failed: results.length - imported, results });
        }
        if (body.action === "save_part") {
          const id = s(body.id, 40) || randomUUID();
          const title = s(body.title, 180);
          const supplier = s(body.supplier, 160);
          const cost = Number(body.cost);
          const delivery = Number(body.delivery);
          const status = s(body.status, 20) || "draft";
          const image = s(body.imageUrl, 1000);
          const permission = body.imagePermission === true;
          if (!title || !supplier || !Number.isFinite(cost) || cost < 0 || !Number.isFinite(delivery) || delivery < 0 || !["draft", "active", "paused", "sold"].includes(status)) {
            return json({ error: "Enter a title, supplier, valid costs and status." }, 400);
          }
          if (image && (!permission || !image.startsWith("https://"))) return json({ error: "Supplier image reuse permission must be confirmed." }, 400);
          await sql.query(
            "insert into looters_auto_parts(id,title,make,model,description,image_url,image_permission,supplier_name,supplier_url,supplier_cost,delivery_cost,stock_checked_at,status,category,source_region) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,case when $12='active' then now() else null end,$12,$13,$14) on conflict(id) do update set title=excluded.title,make=excluded.make,model=excluded.model,description=excluded.description,image_url=excluded.image_url,image_permission=excluded.image_permission,supplier_name=excluded.supplier_name,supplier_url=excluded.supplier_url,supplier_cost=excluded.supplier_cost,delivery_cost=excluded.delivery_cost,stock_checked_at=case when excluded.status='active' then now() else null end,status=excluded.status,category=excluded.category,source_region=excluded.source_region,updated_at=now()",
            [id, title, s(body.make, 80) || null, s(body.model, 100) || null, s(body.description, 3000), image || null, permission, supplier, s(body.supplierUrl, 1000) || null, cost, delivery, status, s(body.category, 80) || "Other", s(body.sourceRegion, 40) || "New Zealand"]
          );
          return json({ ok: true, id, priceNzd: Math.round((cost + delivery) * 1.25 * 100) / 100 });
        }
        if (body.action === "update_request") {
          const id = s(body.id, 40);
          const status = s(body.status, 20);
          if (!id || !["new", "in_progress", "quoted", "fulfilled", "closed"].includes(status)) return json({ error: "Invalid update." }, 400);
          const rows = await sql.query("update looters_parts_wanted set status=$2,admin_note=$3,updated_at=now() where id=$1 returning id", [id, status, s(body.note, 4000)]);
          if (!rows.length) return json({ error: "Request not found." }, 404);
          return json({ ok: true });
        }
        return json({ error: "Unknown action." }, 400);
      },
    },
  },
});
