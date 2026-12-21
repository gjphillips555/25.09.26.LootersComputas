import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
export const Route=createFileRoute("/store-admin")({head:()=>({meta:[{title:"Store administration | Looters Computas"}]}),component:StoreAdmin});
type ProductRow={id:string;title:string;price_nzd:string|number;quantity:number;status:string;photo_ids:string[]};
type DownloadRow={id:string;title:string;status:string;thumbnail_id:string};
type Dashboard={products:ProductRow[];downloads:DownloadRow[]};
const calendarTitle="Looters Computas × Siftah Solutions — 2027 Calendar";
const calendarDescription="Free printable 12-month A4 landscape calendar featuring retro comic-style adult pin-up promotional artwork, both brands and spacious monthly date grids. Print single-sided at actual size.";
const field="mt-1 w-full rounded-lg border border-white/25 bg-[#25252b] p-3 text-white";
const button="rounded-lg bg-red-600 px-4 py-3 font-bold text-white disabled:opacity-50";
async function request(body?:FormData|Record<string,unknown>){
 const res=await fetch("/api/store-admin",body?{method:"POST",body:body instanceof FormData?body:JSON.stringify(body),headers:body instanceof FormData?undefined:{"Content-Type":"application/json"},cache:"no-store"}:{cache:"no-store"});
 const data=await res.json();if(!res.ok)throw Error(data.error||"Unable to complete request.");return data;
}
async function upload(file:File){const form=new FormData();form.set("file",file);return String((await request(form)).id)}
function StoreAdmin(){
 const {user,isPending}=useCurrentUserState();
 const [data,setData]=useState<Dashboard|null>(null),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const [photos,setPhotos]=useState<File[]>([]),[pdf,setPdf]=useState<File|null>(null),[thumb,setThumb]=useState<File|null>(null);
 const [previews,setPreviews]=useState<string[]>([]);
 useEffect(()=>{const urls=photos.map(f=>URL.createObjectURL(f));setPreviews(urls);return()=>urls.forEach(u=>URL.revokeObjectURL(u))},[photos]);
 useEffect(()=>{let active=true;setData(null);setError("");if(user&&!user.isDevFallback)request().then(d=>{if(active)setData(d)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[user?.id]);
 async function execute(task:()=>Promise<void>,success:string){setBusy(true);setError("");setNotice("");try{await task();setData(await request());setNotice(success)}catch(e){setError(e instanceof Error?e.message:"Request failed.")}finally{setBusy(false)}}
 function publishProduct(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget;const fields=new FormData(form);void execute(async()=>{if(!photos.length||photos.length>6)throw Error("Select 1–6 product photos.");const ids:string[]=[];for(const f of photos)ids.push(await upload(f));await request({op:"publish-product",title:fields.get("title"),description:fields.get("description"),category:fields.get("category"),condition:fields.get("condition"),price:fields.get("price"),quantity:fields.get("quantity"),photoIds:ids});form.reset();setPhotos([])},"Product published to Looters Computas.")}
 function publishDownload(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget;const fields=new FormData(form);void execute(async()=>{if(!pdf||!thumb)throw Error("Select the PDF and its thumbnail.");const pdfId=await upload(pdf),thumbnailId=await upload(thumb);await request({op:"publish-download",title:fields.get("title"),description:fields.get("description"),pdfId,thumbnailId});form.reset();setPdf(null);setThumb(null)},"Download published on both sites.")}
 if(isPending)return <main className="p-8">Checking sign-in…</main>;
 if(!user||user.isDevFallback)return <main className="p-8"><h1>Owner sign-in required</h1><a href="/login?callbackURL=%2Fstore-admin" className="underline">Sign in</a></main>;
 if(!data)return <main className="p-8"><h1>{error?"Access denied":"Checking owner access…"}</h1>{error&&<p>{error}</p>}<a href="/looters">Return to store</a></main>;
 return <main className="min-h-dvh bg-[#101014] text-white p-4 sm:p-8"><div className="mx-auto max-w-5xl space-y-8">
 <header className="flex flex-wrap justify-between gap-4"><div><p className="text-red-400 font-bold">LOOTERS COMPUTAS · OWNER ONLY</p><h1 className="text-3xl font-black">Store & downloads admin</h1></div><nav className="flex gap-4 items-center"><a href="/admin">Admin settings</a><a href="/looters">View store</a></nav></header>
 {error&&<p role="alert" className="rounded-lg bg-red-950 p-4">{error}</p>}{notice&&<p role="status" className="rounded-lg bg-green-950 p-4">{notice}</p>}
 <section className="rounded-2xl border border-white/20 p-5 bg-[#19191e]"><h2 className="text-2xl font-bold">Create product listing</h2><p className="my-2 text-white/70">Publish an independent store listing. Customers can enquire directly; payment and Trade Me integrations are unchanged.</p>
 <form onSubmit={publishProduct} className="grid gap-4 sm:grid-cols-2">
 <label>Product title<input className={field} name="title" required maxLength={160}/></label>
 <label>Category<input className={field} name="category" required list="store-categories" maxLength={80}/><datalist id="store-categories">{["Desktops","Laptops","Components","Gaming","Phones","Accessories","Other"].map(x=><option key={x} value={x}/>)}</datalist></label>
 <label>Condition<select className={field} name="condition">{["New","Refurbished","Excellent","Good","Fair","For parts"].map(x=><option key={x}>{x}</option>)}</select></label>
 <div className="grid grid-cols-2 gap-3"><label>Price NZD<input className={field} type="number" name="price" min=".01" max="999999" step=".01" required/></label><label>Quantity<input className={field} type="number" name="quantity" min="1" max="99" defaultValue="1" required/></label></div>
 <label className="sm:col-span-2">Description<textarea name="description" className={field} rows={5} required maxLength={6000}/></label>
 <label className="sm:col-span-2">Product photos (JPEG, PNG, WebP; up to 6, 4 MB each)<input className={field} type="file" multiple accept="image/jpeg,image/png,image/webp" required onChange={e=>setPhotos(Array.from(e.target.files||[]))}/></label>
 <div className="sm:col-span-2 flex flex-wrap gap-3">{previews.map((url,i)=><img key={url} src={url} alt={"Photo "+(i+1)} className="size-24 rounded-lg object-cover"/>)}</div>
 <button className={button+" sm:col-span-2"} disabled={busy} type="submit">{busy?"Saving…":"Publish product"}</button></form></section>
 <section className="rounded-2xl border border-white/20 bg-[#19191e] p-5"><h2 className="text-xl font-bold">Your store listings</h2>{!data.products.length&&<p className="text-white/70 mt-3">No independent listings yet.</p>}{data.products.map(p=><div key={p.id} className="flex flex-wrap gap-3 items-center border-t border-white/15 py-3 mt-3">{p.status==="published"&&p.photo_ids[0]&&<img className="size-16 object-cover rounded" src={"/api/store-media/"+p.photo_ids[0]} alt=""/>}<div className="flex-1"><strong>{p.title}</strong><p className="text-sm">NZ$ {Number(p.price_nzd).toFixed(2)} · {p.quantity} in stock · {p.status}</p></div>{["published","sold","withdrawn"].filter(s=>s!==p.status).map(s=><button key={s} className="rounded border border-white/25 p-2 text-sm disabled:opacity-50" disabled={busy} onClick={()=>void execute(async()=>{await request({op:"product-status",id:p.id,status:s})},"Listing status updated.")}>{s==="published"?"Republish":s==="sold"?"Mark sold":"Withdraw"}</button>)}</div>)}</section>
 <section className="rounded-2xl border border-white/20 p-5 bg-[#19191e]"><h2 className="text-2xl font-bold">Misc downloads</h2><p className="my-2 text-white/70">One shared download collection for both brands. The form is prefilled for the 2027 calendar; change the details for future PDFs.</p>
 <form className="space-y-4" onSubmit={publishDownload}>
 <label className="block">Download title<input className={field} name="title" defaultValue={calendarTitle} required maxLength={160}/></label>
 <label className="block">Description<textarea className={field} rows={4} name="description" defaultValue={calendarDescription} required maxLength={6000}/></label>
 <label className="block">PDF (up to 4 MB)<input className={field} type="file" required accept="application/pdf" onChange={e=>setPdf(e.target.files?.[0]||null)}/></label>
 <label className="block">Thumbnail (JPEG, PNG, WebP)<input className={field} type="file" required accept="image/jpeg,image/png,image/webp" onChange={e=>setThumb(e.target.files?.[0]||null)}/></label>
 <button className={button} disabled={busy} type="submit">Publish download to both sites</button></form>
 {data.downloads.map(d=><div key={d.id} className="flex gap-3 flex-wrap items-center border-t border-white/15 py-3 mt-4"><strong className="flex-1">{d.title} · {d.status}</strong><button disabled={busy} className="rounded border border-white/25 p-2" onClick={()=>void execute(async()=>{await request({op:"download-status",id:d.id,status:d.status==="published"?"withdrawn":"published"})},"Download status updated.")}>{d.status==="published"?"Withdraw":"Republish"}</button></div>)}
 </section></div></main>
}
