import { createFileRoute } from "@tanstack/react-router";
import { randomInt, createHmac, randomUUID } from "node:crypto";
import { getSessionUser } from "@/lib/auth/verify.server";
import { getSql } from "@/lib/db";
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const code=()=>Array.from({length:10},()=>alphabet[randomInt(alphabet.length)]).join("");
const secret=()=>process.env.BETTER_AUTH_SECRET || "";
const token=(id:string,owner:string)=>createHmac("sha256",secret()).update(owner+":"+id).digest("hex");
type Profile={user_id:string;contact_id:string;display_name:string;search_name:string;discoverable:boolean;avatar:string|null};
const publicProfile=(p:Profile,owner:string)=>({key:token(p.contact_id,owner),name:p.display_name,searchName:p.search_name,avatar:p.avatar});
export const Route=createFileRoute("/api/private-messenger")({server:{handlers:{POST:async({request})=>{
 const u=await getSessionUser(); if(!u)return json({error:"Sign in with Google"},401);
 if(!secret())return json({error:"Authentication configuration unavailable"},503);
 if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Invalid origin"},403);
 let b:Record<string,unknown>;try{b=await request.json();if(!b||typeof b!=="object")throw Error();}catch{return json({error:"Invalid request"},400);}
 const sql=await getSql();
 try{
 await sql.query(`insert into siftah_private_profiles(user_id,contact_id,display_name,search_name) values($1,$2,'Siftah member',$3) on conflict(user_id) do nothing`,[u.id,code(),"member-"+randomUUID()]);
 let [me]=await sql.query<Profile>("select * from siftah_private_profiles where user_id=$1",[u.id]);
 if(b.action==="settings"){
 const display=typeof b.displayName==="string"?b.displayName.trim():"";
 const search=typeof b.searchName==="string"?b.searchName.trim().toLowerCase():"";
 if(!display||display.length>60||!/^[a-z0-9_.-]{3,60}$/.test(search))return json({error:"Choose a display name and a search name (3–60 letters, numbers, dots, underscores or hyphens)."},400);
 await sql.query("update siftah_private_profiles set display_name=$1,search_name=$2,discoverable=$3 where user_id=$4",[display,search,b.discoverable===true,u.id]);
 }else if(b.action==="rotate"){
 if(b.confirm!==true)return json({error:"Confirmation required"},400);
 await sql.query("delete from siftah_private_signals where sender_id=$1 or recipient_id=$1",[me.contact_id]);
 const next=typeof b.newId==="string"&&/^[A-Za-z0-9]{10}$/.test(b.newId)?b.newId:code();
 if(next===me.contact_id)return json({error:"Choose a different Contact ID"},400);
 await sql.query(`with removed as (delete from siftah_private_contacts where owner_id=$1 or peer_id=$1 returning owner_id) update siftah_private_profiles set contact_id=$2 where user_id=$3 and contact_id=$1`,[me.contact_id,next,u.id]);
 }else if(b.action==="signal"||b.action==="poll"){
 await sql.query("delete from siftah_private_signals where expires_at<=now()");
 if(b.action==="poll"){
 const rows=await sql.query<{call_id:string;kind:string;sdp:string;sender_id:string;display_name:string}>(`with received as (delete from siftah_private_signals where recipient_id=$1 and expires_at>now() returning *) select received.call_id,received.kind,received.sdp,received.sender_id,p.display_name from received join siftah_private_profiles p on p.contact_id=received.sender_id`,[me.contact_id]);
 return json({signals:rows.map(x=>({callId:x.call_id,kind:x.kind,sdp:x.sdp,peer:token(x.sender_id,u.id),name:x.display_name}))});
 }
 const peers=await sql.query<Profile>(`select distinct p.* from siftah_private_profiles p join siftah_private_contacts c on (c.owner_id=$1 and c.peer_id=p.contact_id) or (c.peer_id=$1 and c.owner_id=p.contact_id)`,[me.contact_id]);
 const peer=peers.find(p=>token(p.contact_id,u.id)===b.key);
 const callId=typeof b.callId==="string"?b.callId:"",kind=b.kind,sdp=typeof b.sdp==="string"?b.sdp:"";
 if(!peer||!(/^[a-f0-9-]{36}$/i.test(callId))||(kind!=="offer"&&kind!=="answer")||sdp.length>24000||!sdp.startsWith("v=0")||!sdp.includes("m=application")||/m=(audio|video)/.test(sdp))return json({error:"Invalid connection negotiation"},400);
 const [count]=await sql.query<{n:string}>("select count(*)::text as n from siftah_private_signals where sender_id=$1",[me.contact_id]);
 if(Number(count.n)>20)return json({error:"Too many connection requests"},429);
 await sql.query("insert into siftah_private_signals(id,sender_id,recipient_id,call_id,kind,sdp,expires_at) values($1,$2,$3,$4,$5,$6,now()+interval '2 minutes')",[randomUUID(),me.contact_id,peer.contact_id,callId,kind,sdp]);
 return json({ok:true});
 }else if(b.action==="search"||b.action==="add"){
 const bucket=Math.floor(Date.now()/60000);
 const [limit]=await sql.query<{hits:number}>(`insert into siftah_private_search_limits(user_id,bucket,hits) values($1,$2,1) on conflict(user_id) do update set hits=case when siftah_private_search_limits.bucket=$2 then siftah_private_search_limits.hits+1 else 1 end,bucket=$2 returning hits`,[u.id,bucket]);
 if(limit.hits>30)return json({error:"Too many searches. Try again in a minute."},429);
 const q=typeof b.query==="string"?b.query.trim().toLowerCase():"";
 if(!/^[a-z0-9_.-]{3,60}$/.test(q))return json({results:[]});
 const rows=await sql.query<Profile>(`select * from siftah_private_profiles where user_id<>$1 and (search_name=$2 or (discoverable and strpos(search_name,$2)>0)) order by search_name limit 30`,[u.id,q]);
 if(b.action==="search")return json({results:rows.map(p=>publicProfile(p,u.id))});
 const target=rows.find(p=>token(p.contact_id,u.id)===b.key);
 if(!target)return json({error:"Contact not found"},404);
 await sql.query("insert into siftah_private_contacts(owner_id,peer_id) values($1,$2) on conflict do nothing",[me.contact_id,target.contact_id]);
 }else if(b.action==="remove"){
 const rows=await sql.query<Profile>("select p.* from siftah_private_profiles p join siftah_private_contacts c on c.peer_id=p.contact_id where c.owner_id=$1",[me.contact_id]);
 const target=rows.find(p=>token(p.contact_id,u.id)===b.key);
 if(target)await sql.query("delete from siftah_private_contacts where owner_id=$1 and peer_id=$2",[me.contact_id,target.contact_id]);
 }else if(b.action!=="load")return json({error:"Unknown action"},400);
 [me]=await sql.query<Profile>("select * from siftah_private_profiles where user_id=$1",[u.id]);
 const rows=await sql.query<Profile>("select p.* from siftah_private_profiles p join siftah_private_contacts c on c.peer_id=p.contact_id where c.owner_id=$1 order by p.display_name",[me.contact_id]);
 return json({me:{deviceNamespace:token("local-device-storage",u.id),id:me.contact_id,displayName:me.display_name,searchName:me.search_name,discoverable:me.discoverable},contacts:rows.map(p=>publicProfile(p,u.id))});
 }catch{return json({error:"Unable to save. Your search name or Contact ID may already be taken."},409);}
 }}}});
