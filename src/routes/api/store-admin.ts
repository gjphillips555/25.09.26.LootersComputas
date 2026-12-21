import { createFileRoute } from "@tanstack/react-router";
import { randomUUID } from "node:crypto";
import { getAdminAccess } from "@/lib/admin.server";
import { getSql } from "@/lib/db";

const MAX = 4 * 1024 * 1024;
const ID = /^[0-9a-f-]{36}$/i;
const json = (body: unknown, status = 200) => Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const value = (x:unknown,max:number) => typeof x === "string" ? x.trim().slice(0,max) : "";

export const Route = createFileRoute("/api/store-admin")({
 server:{handlers:{
  GET: async () => {
   if (!await getAdminAccess()) return json({error:"Owner access required."},403);
   const sql=await getSql();
   const products=await sql.query("select id,title,price_nzd,quantity,status,photo_ids from looters_store_products order by created_at desc");
   const downloads=await sql.query("select id,title,status,thumbnail_id from looters_misc_downloads order by created_at desc");
   return json({products,downloads});
  },
  POST: async ({request}) => {
   const owner=await getAdminAccess();
   if(!owner) return json({error:"Owner access required."},403);
   if(request.headers.get("origin")!==new URL(request.url).origin) return json({error:"Invalid request origin."},403);
   const sql=await getSql();
   try {
    if(request.headers.get("content-type")?.startsWith("multipart/form-data")){
     const form=await request.formData();const file=form.get("file");
     if(!(file instanceof File)||file.size===0||file.size>MAX) return json({error:"Choose a file under 4 MB."},400);
     const bytes=Buffer.from(await file.arrayBuffer());
     const type=file.type;
     const valid=(type==="image/jpeg"&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)
       ||(type==="image/png"&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
       ||(type==="image/webp"&&bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP")
       ||(type==="application/pdf"&&bytes.toString("ascii",0,5)==="%PDF-");
     if(!valid) return json({error:"Use JPEG, PNG, WebP or PDF files only."},400);
     const id=randomUUID();
     await sql.query("insert into looters_store_media(id,owner_id,content_type,data) values ($1,$2,$3,$4)",[id,owner.userId,type,bytes]);
     return json({id});
    }
    if(!request.headers.get("content-type")?.startsWith("application/json")) return json({error:"JSON required."},415);
    const body=await request.json() as Record<string,unknown>;
    const title=value(body.title,160),description=value(body.description,6000);
    const op=body.op;
    if(op==="publish-product"){
     const category=value(body.category,80),condition=value(body.condition,50);
     const price=Number(body.price),quantity=Number(body.quantity);
     const ids=Array.isArray(body.photoIds)?body.photoIds.map(String):[];
     if(!title||!description||!category||!["New","Excellent","Good","Fair","For parts","Refurbished"].includes(condition)||!Number.isFinite(price)||price<=0||price>999999||!Number.isInteger(quantity)||quantity<1||quantity>99||!ids.length||ids.length>6||new Set(ids).size!==ids.length||ids.some(id=>!ID.test(id))) return json({error:"Check product fields, price, quantity and photos."},400);
     const media=await sql.query<{id:string}>("select id from looters_store_media where owner_id=$1 and id=any($2::text[]) and content_type like 'image/%'",[owner.userId,ids]);
     if(media.length!==ids.length) return json({error:"Invalid photo selection."},400);
     const id="local-"+randomUUID();
     await sql.query("insert into looters_store_products(id,owner_id,title,description,category,condition,price_nzd,quantity,photo_ids) values ($1,$2,$3,$4,$5,$6,$7,$8,$9::text[])",[id,owner.userId,title,description,category,condition,Math.round(price*100)/100,quantity,ids]);
     return json({id},201);
    }
    if(op==="publish-download"){
     const pdfId=value(body.pdfId,36),thumbnailId=value(body.thumbnailId,36);
     if(!title||!description||!ID.test(pdfId)||!ID.test(thumbnailId)) return json({error:"Title, description, PDF and thumbnail required."},400);
     const media=await sql.query<{id:string;content_type:string}>("select id,content_type from looters_store_media where owner_id=$1 and id=any($2::text[])",[owner.userId,[pdfId,thumbnailId]]);
     if(!media.some(m=>m.id===pdfId&&m.content_type==="application/pdf")||!media.some(m=>m.id===thumbnailId&&m.content_type.startsWith("image/")))return json({error:"Invalid PDF or thumbnail."},400);
     const id=randomUUID();
     await sql.query("insert into looters_misc_downloads(id,owner_id,title,description,pdf_id,thumbnail_id) values ($1,$2,$3,$4,$5,$6)",[id,owner.userId,title,description,pdfId,thumbnailId]);
     return json({id},201);
    }
    if(op==="product-status"){
     const id=value(body.id,42),status=value(body.status,20);
     if(!/^local-[0-9a-f-]{36}$/i.test(id)||!["published","withdrawn","sold"].includes(status))return json({error:"Invalid status."},400);
     await sql.query("update looters_store_products set status=$1 where id=$2 and owner_id=$3",[status,id,owner.userId]);return json({ok:true});
    }
    if(op==="download-status"){
     const id=value(body.id,36),status=value(body.status,20);
     if(!ID.test(id)||!["published","withdrawn"].includes(status))return json({error:"Invalid status."},400);
     await sql.query("update looters_misc_downloads set status=$1 where id=$2 and owner_id=$3",[status,id,owner.userId]);return json({ok:true});
    }
    return json({error:"Unknown action."},400);
   }catch(err){console.error("[store-admin]",err);return json({error:"Unable to save. Check the file or try again."},500);}
  }
 }}
});
