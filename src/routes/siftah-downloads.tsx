import { createFileRoute } from "@tanstack/react-router";
import { MiscDownloadsPage } from "@/components/misc-downloads-page";
export const Route=createFileRoute("/siftah-downloads")({head:()=>({meta:[{title:"Misc downloads | Siftah Solutions"}]}),component:()=> <MiscDownloadsPage brand="siftah"/>});
