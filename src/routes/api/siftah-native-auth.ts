import {createFileRoute} from "@tanstack/react-router";
import {createHash,randomBytes} from "node:crypto";
import {getSql} from "@/lib/db";
import {getSessionUser} from "@/lib/auth/verify.server";
import {hashNative,nativeToken,sameOrigin} from "@/lib/auth/siftah-native.server";
const json=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
const valid=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9_-]{43}$/.test(v);
export const Route=createFileRoute("/api/siftah-native-auth")({server:{handlers:{POST:async({request})=>{
let b:Record<string,unknown>;try{b=await request.json();if(!b||typeof b!=="object")throw Error()}catch{return json({error:"Invalid request"},400)}
const sql=await getSql();
try{
if(b.action==="approve"||b.action==="revoke-all"){
if(!sameOrigin(request))return json({error:"Invalid origin"},403);
const u=await getSessionUser();if(!u)return json({error:"Sign in with Google"},401);
if(b.confirm!==true)return json({error:"Explicit confirmation required"},400);
await sql.query("delete from siftah_native_approvals where expires_at<=now()");
await sql.query("delete from siftah_native_sessions where expires_at<=now()");
if(b.action==="revoke-all"){await sql.query("delete from siftah_native_approvals where user_id=$1",[u.id]);await sql.query("delete from siftah_native_sessions where user_id=$1",[u.id]);return json({ok:true})}
if(!valid(b.challenge))return json({error:"Invalid pairing challenge"},400);
const [a]=await sql.query<{n:string}>("select count(*)::text as n from siftah_native_approvals where user_id=$1",[u.id]);
const [s]=await sql.query<{n:string}>("select count(*)::text as n from siftah_native_sessions where user_id=$1",[u.id]);
if(Number(a.n)>=4||Number(s.n)>=10)return json({error:"Too many native sessions or pairing requests. Revoke existing sessions or try again."},429);
const rows=await sql.query("insert into siftah_native_approvals(challenge,user_id,expires_at) values($1,$2,now()+interval '5 minutes') on conflict(challenge) do nothing returning challenge",[b.challenge,u.id]);
if(!rows.length)return json({error:"Pairing was already approved. Return to the app."},409);
return json({ok:true});
}
if(b.action==="redeem"){
if(!valid(b.verifier))return json({error:"Invalid verifier"},400);
const challenge=createHash("sha256").update(b.verifier).digest("base64url");
const token="siftah_native_"+randomBytes(32).toString("base64url");
const rows=await sql.query("with approved as (delete from siftah_native_approvals where challenge=$1 and expires_at>now() returning user_id) insert into siftah_native_sessions(token_hash,user_id,expires_at) select $2,user_id,now()+interval '7 days' from approved returning user_id",[challenge,hashNative(token)]);
if(!rows.length)return json({error:"Not approved or pairing expired. Approve in the system browser first."},404);
return json({token,expiresIn:604800});
}
if(b.action==="revoke"){const t=nativeToken(request);if(!t)return json({error:"Unauthorized"},401);await sql.query("delete from siftah_native_sessions where token_hash=$1",[hashNative(t)]);return json({ok:true})}
return json({error:"Unknown action"},400);
}catch{return json({error:"Native account service unavailable"},503)}
}}}});
