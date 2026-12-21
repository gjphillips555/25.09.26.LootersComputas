import { getSql } from "@/lib/db";
import { nzd, type Product } from "@/lib/products";

type StoreRow = {
 id: string; title: string; description: string; category: string; condition: string;
 price_nzd: string | number; quantity: number; photo_ids: string[]; status: string;
};

export const mediaHref = (id: string) => "/api/store-media/" + encodeURIComponent(id);
export const STORE_PRODUCT_ID = /^local-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function product(row: StoreRow): Product {
 const photos = row.photo_ids.map(mediaHref);
 return {
   id: row.id, title: row.title, description: row.description, categoryPath: "/Computers/" + row.category,
   categoryNumber: null, categoryName: row.category, amount: Number(row.price_nzd),
   priceLabel: nzd(Number(row.price_nzd)), buyNow: false, photo: photos[0] ?? null, photos,
   region: "Wellington", suburb: null, listingUrl: "", isNew: row.condition === "New",
   shipping: [], maxQty: Number(row.quantity), attributes: [{ name: "Condition", value: row.condition }],
   viewCount: null, soldOut: row.status === "sold"
 };
}

export async function getOwnerStoreProducts(): Promise<Product[]> {
 const sql = await getSql();
 const rows = await sql.query<StoreRow>(
   "select id,title,description,category,condition,price_nzd,quantity,photo_ids,status from looters_store_products where status = 'published' order by created_at desc"
 );
 return rows.map(product);
}

export async function getOwnerStoreProduct(id: string): Promise<Product | null> {
 if (!STORE_PRODUCT_ID.test(id)) return null;
 const sql = await getSql();
 const rows = await sql.query<StoreRow>(
   "select id,title,description,category,condition,price_nzd,quantity,photo_ids,status from looters_store_products where id=$1 and status='published'", [id]
 );
 return rows[0] ? product(rows[0]) : null;
}

export async function getPublicDownloads() {
 const sql = await getSql();
 const rows = await sql.query<{id:string;title:string;description:string;pdf_id:string;thumbnail_id:string;bytes:number}>(
   `select d.id,d.title,d.description,d.pdf_id,d.thumbnail_id,octet_length(m.data) as bytes
    from looters_misc_downloads d join looters_store_media m on m.id=d.pdf_id
    where d.status='published' order by d.created_at desc`
 );
 return rows.map(r=>({id:r.id,title:r.title,description:r.description,pdf:mediaHref(r.pdf_id),thumbnail:mediaHref(r.thumbnail_id),bytes:Number(r.bytes)}));
}
