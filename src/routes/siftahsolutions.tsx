import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Menu, X, MessageSquare, Printer, Home as HomeIcon } from "lucide-react";
export const Route=createFileRoute("/siftahsolutions")({head:()=>({meta:[{title:"Siftah Solutions"}]}),component:Home});
function Home(){
 const [menu,setMenu]=useState(false);
 return <main className="relative min-h-dvh bg-[#111014] text-white flex flex-col items-center justify-center gap-8 p-6 text-center">
 <header className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 border-b border-white/15 bg-[#111014] p-4">
 <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-[#e3121b] px-4 py-2.5 font-bold text-white" aria-label={menu?"Close menu":"Open menu"} aria-expanded={menu} aria-controls="siftah-solutions-menu" onClick={()=>setMenu(v=>!v)}>{menu?<X className="size-5"/>:<Menu className="size-5"/>} Menu</button>
 <a href="/" className="text-sm text-white/80">Choose destination</a>
 </header>
 {menu&&<><button type="button" aria-label="Close menu" onClick={()=>setMenu(false)} className="fixed inset-0 z-30 bg-black/60"/><nav id="siftah-solutions-menu" aria-label="Siftah Solutions apps" className="fixed left-3 top-3 z-40 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-white/25 bg-[#19191e] p-4 text-left shadow-2xl" onKeyDown={e=>{if(e.key==="Escape")setMenu(false)}}><div className="mb-4 flex items-center justify-between"><strong>Siftah Solutions</strong><button type="button" aria-label="Close menu" onClick={()=>setMenu(false)} className="rounded-lg p-2"><X className="size-5"/></button></div><a href="/siftahsolutions/messenger/" className="mb-3 flex items-center gap-3 rounded-xl bg-[#102b65] p-4 font-bold"><MessageSquare className="size-5"/> Siftah Messenger</a><a href="/plates/index.html" className="mb-3 flex items-center gap-3 rounded-xl bg-[#102b65] p-4 font-bold"><Printer className="size-5"/> Plate Maker</a><a href="/labelmaker/" className="mb-3 flex items-center gap-3 rounded-xl bg-[#e3121b] p-4 font-bold"><Printer className="size-5"/> Label Maker</a><a href="/" className="flex items-center gap-3 rounded-xl border border-white/20 p-4"><HomeIcon className="size-5"/> Choose destination</a></nav></>}
 <img src="/brand/entrance-siftah.avif" alt="Siftah Solutions" className="mt-20 w-full max-w-3xl rounded-2xl"/>
 <h1 className="text-3xl font-black">Welcome to Siftah Solutions</h1><p className="text-white/70">More tools and solutions coming soon.</p><a href="/siftahsolutions/messenger/" className="rounded-2xl bg-[#e3121b] px-8 py-4 font-black text-white">Open Siftah Messenger</a></main>
}