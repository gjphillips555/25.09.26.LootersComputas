import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import "../entrance.css";
export const Route = createFileRoute("/")({ head: () => ({meta:[{title:"Choose your destination | Looters Computas"}],links:[{rel:"canonical",href:"https://www.looterscomputas.online/"}]}), component: Entrance });
function Entrance(){
 const [selected,setSelected]=useState<""|"looters"|"siftahsolutions">("");
 const [notice,setNotice]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const last=useRef<HTMLButtonElement|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[]);
 function choose(value:"looters"|"siftahsolutions",button:HTMLButtonElement){if(timer.current)clearTimeout(timer.current);setNotice(false);last.current=button;setSelected(value);dialog.current?.showModal();}
 function cancel(){dialog.current?.close();setSelected("");setNotice(true);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>setNotice(false),5000);last.current?.focus();}
 return <main className="entry"><header><p>WELCOME TO</p><h1>LOOTERSCOMPUTAS.ONLINE</h1><p>CHOOSE YOUR DESTINATION</p></header><div className="entry-grid">{([{id:"looters",name:"Looters Computas",image:"/brand/entrance-looters-hd.avif"},{id:"siftahsolutions",name:"Siftah Solutions",image:"/brand/entrance-siftah-hd.avif"}] as const).map(item=><button type="button" key={item.id} className={"entry-choice "+(selected===item.id?"chosen":"")} onClick={e=>choose(item.id,e.currentTarget)} aria-label={"Enter "+item.name}><img src={item.image} alt={item.name} width="1280" height="426"/><span>{item.name} ›</span></button>)}</div><dialog className="entry-dialog" ref={dialog} onCancel={e=>{e.preventDefault();cancel()}} aria-labelledby="entry-question"><h2 id="entry-question">U sure you picked the right one buddy?</h2><div className="entry-actions"><button type="button" className="yes" aria-label="Yes, continue" onClick={()=>{if(selected)window.location.assign("/"+selected)}}>✓</button><button type="button" className="no" aria-label="No, go back" onClick={cancel}>✕</button></div></dialog>{notice&&<div className="entry-notice" role="status">MAKE UR MIND UP THEN</div>}</main>;
}
