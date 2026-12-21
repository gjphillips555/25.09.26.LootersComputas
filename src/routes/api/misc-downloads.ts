import { createFileRoute } from "@tanstack/react-router";
import { getPublicDownloads } from "@/lib/owner-store.server";
export const Route=createFileRoute("/api/misc-downloads")({server:{handlers:{GET:async()=>{
 try{return Response.json({downloads:await getPublicDownloads()},{headers:{"Cache-Control":"no-store"}});}
 catch(err){console.error("[misc-downloads]",err);return Response.json({error:"Downloads temporarily unavailable."},{status:503});}
}}}});
