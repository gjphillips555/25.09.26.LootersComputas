import { createFileRoute } from "@tanstack/react-router";
import { MiscDownloadsPage } from "@/components/misc-downloads-page";
export const Route=createFileRoute("/looters-downloads")({head:()=>({meta:[{title:"Misc downloads | Looters Computas"}]}),component:()=> <MiscDownloadsPage brand="looters"/>});
