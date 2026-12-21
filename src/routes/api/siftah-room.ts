import {createFileRoute} from "@tanstack/react-router";
import {randomUUID} from "node:crypto";
import {getSessionUser} from "@/lib/auth/verify.server";
import {getSql} from "@/lib/db";
const json=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export const Route=createFileRoute("/api/siftah-room")({server:{handlers:{POST:async({request})=>{
const u=await getSessionUser();if(!u)return json({error:"Sign in required"},401);
if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Invalid origin"},403);
let b:Record<string,unknown>;try{b=await request.json();if(!b||typeof b!=="object")throw Error()}catch{return json({error:"Invalid request"},400)}
const sql=await getSql();try{
await sql.query("delete from siftah_room_sessions where expires_at<=now()");
await sql.query("delete from siftah_room_signals where expires_at<=now()");
if(b.action==="join"){const [n]=await sql.query<{n:string}>("select count(*)::text as n from siftah_room_sessions where user_id<>$1",[u.id]);if(Number(n.n)>=24)return json({error:"Live room is full (24 participants). Try again later."},429);const id=randomUUID();await sql.query("delete from siftah_room_sessions where user_id=$1",[u.id]);await sql.query("insert into siftah_room_sessions(id,user_id,expires_at) values($1,$2,now()+interval '60 seconds')",[id,u.id]);return json({id})}
if(!uuid(b.id))return json({error:"Invalid room session"},400);
const [me]=await sql.query("select id from siftah_room_sessions where id=$1 and user_id=$2 and expires_at>now()",[b.id,u.id]);if(!me)return json({error:"Session expired. Leave and rejoin the room."},410);
if(b.action==="leave"){await sql.query("delete from siftah_room_sessions where id=$1 and user_id=$2",[b.id,u.id]);return json({ok:true})}
await sql.query("update siftah_room_sessions set expires_at=now()+interval '60 seconds' where id=$1",[b.id]);
if(b.action==="poll"){const p=await sql.query<{id:string}>("select id from siftah_room_sessions where id<>$1 and expires_at>now() order by id limit 24",[b.id]);const s=await sql.query<{sender:string;kind:string;sdp:string}>("delete from siftah_room_signals where recipient=$1 and expires_at>now() returning sender,kind,sdp",[b.id]);return json({peers:p.map(x=>x.id),signals:s.map(x=>({peer:x.sender,kind:x.kind,sdp:x.sdp}))})}
if(b.action==="signal"){const sdp=typeof b.sdp==="string"?b.sdp:"";if(!uuid(b.peer)||b.peer===b.id||!["offer","answer"].includes(String(b.kind))||sdp.length>24000||!sdp.startsWith("v=0")||!sdp.includes("m=application")||/m=(audio|video)/.test(sdp))return json({error:"Invalid negotiation"},400);const [peer]=await sql.query("select id from siftah_room_sessions where id=$1 and expires_at>now()",[b.peer]);if(!peer)return json({error:"Peer left"},410);const [n]=await sql.query<{n:string}>("select count(*)::text as n from siftah_room_signals where sender=$1",[b.id]);if(Number(n.n)>=48)return json({error:"Too many signals"},429);await sql.query("insert into siftah_room_signals(sender,recipient,kind,sdp,expires_at) values($1,$2,$3,$4,now()+interval '45 seconds')",[b.id,b.peer,b.kind,sdp]);return json({ok:true})}
return json({error:"Unknown action"},400)
}catch{return json({error:"Room temporarily unavailable"},503)}
}}}});