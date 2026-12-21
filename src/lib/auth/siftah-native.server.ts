import {createHash} from "node:crypto";
import {getSql} from "@/lib/db";
import {getSessionUser} from "@/lib/auth/verify.server";
export const nativeToken=(r:Request)=>{const h=r.headers.get("authorization")||"";return /^Bearer siftah_native_[A-Za-z0-9_-]{43}$/.test(h)?h.slice(7):null};
export const hasNativeHeader=(r:Request)=>(r.headers.get("authorization")||"").startsWith("Bearer siftah_native_");
export const hashNative=(s:string)=>createHash("sha256").update(s).digest("hex");
export const sameOrigin=(r:Request)=>r.headers.get("origin")===new URL(r.url).origin;
export async function nativeIdentity(r:Request){const t=nativeToken(r);if(!t)return null;const sql=await getSql();const [u]=await sql.query<{id:string}>("select user_id as id from siftah_native_sessions where token_hash=$1 and expires_at>now()",[hashNative(t)]);return u?{id:u.id,email:null}:null}
export async function messengerIdentity(r:Request){if(hasNativeHeader(r))return nativeIdentity(r);if(!sameOrigin(r))return null;return getSessionUser()}
