import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";

export const Route=createFileRoute("/api/store-media/$id")({
 server:{handlers:{GET:async({params})=>{
  const id=String(params.id);
  if(!/^[0-9a-f-]{36}$/i.test(id))return new Response("Not found",{status:404});
  const sql=await getSql();
  const [row]=await sql.query<{content_type:string;data:Uint8Array}>(
   `select content_type,data from looters_store_media m where id=$1 and
    (exists(select 1 from looters_store_products p where p.status='published' and m.id=any(p.photo_ids))
     or exists(select 1 from looters_misc_downloads d where d.status='published' and (d.pdf_id=m.id or d.thumbnail_id=m.id)))`,[id]);
  if(!row)return new Response("Not found",{status:404});
  const headers:Record<string,string>={"Content-Type":row.content_type,"Cache-Control":"public, max-age=300","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"};
  if(row.content_type==="application/pdf")headers["Content-Disposition"]='attachment; filename="looters-siftah-download.pdf"';
  return new Response(row.data as unknown as BodyInit,{headers});
 }}}
});
