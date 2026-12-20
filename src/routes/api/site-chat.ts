import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/site-chat")({server:{handlers:{POST:()=>new Response(JSON.stringify({error:"Legacy messenger retired"}),{status:410,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}})}}});
