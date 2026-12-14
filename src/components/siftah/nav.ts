import {
  Car, CarFront, ClipboardCheck, Cpu, FileText, Fingerprint, Gamepad2, Globe, Home, Layers,
  MapPin, MessageSquare, MessagesSquare, Printer, Settings, ShieldCheck, ShoppingBag, Sparkles,
  Store, Wallet, type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  external?: boolean;
  tone?: "red" | "blue" | "ink" | "white";
};

export const PLATES: NavItem = {
  href: "/plates/index.html", label: "Plate maker", hint: "True-size 360×124 mm NZ plate stickers",
  icon: CarFront, external: true, tone: "red",
};
export const DECALS: NavItem = {
  href: "/decals/index.html", label: "Misc Decals", hint: "Japanese OEM radiator, battery & caution labels",
  icon: Layers, external: true, tone: "ink",
};
export const AUTO: NavItem = { href: "/auto", label: "Siftah Auto", hint: "Cars for sale · list yours", icon: Car, tone: "blue" };
export const REGO: NavItem = { href: "/auto/rego", label: "Rego Checker", hint: "Plate lookup & expiry reminders", icon: ClipboardCheck, tone: "blue" };
export const VIN_GUIDE: NavItem = {
  href: "/auto/vin", label: "VIN Guide", hint: "Minimum ID, ownership, authenticity, PPSR",
  icon: Fingerprint, tone: "blue",
};
export const PINDROP: NavItem = {
  href: "/pindrop/", label: "PinDrop", hint: "Offline map pins for tools, radars & crew",
  icon: MapPin, external: true, tone: "red",
};
export const EARTH: NavItem = {
  href: "/earth", label: "Earth", hint: "Satellite globe, zoom to rooftops", icon: Globe, tone: "blue",
};

export const APPS: NavItem[] = [
  PLATES,
  EARTH,
  PINDROP,
  { href: "/", label: "Marketplace", hint: "Buy, sell & swap tech", icon: Home, tone: "ink" },
  AUTO,
  REGO,
  VIN_GUIDE,
  { href: "/shop", label: "Shop", hint: "Browse categories", icon: ShoppingBag, tone: "ink" },
  { href: "/sell", label: "Sell", hint: "List your gear", icon: Store, tone: "ink" },
  { href: "/arcade", label: "Arcade", hint: "Free browser games", icon: Gamepad2, tone: "blue" },
  { href: "/messenger?chat=ai", label: "AI Chatbot", hint: "Mr CluedUp AI chat, images & modes", icon: Sparkles, external: true, tone: "red" },
  { href: "/messenger?chat=people", label: "Private Messages", hint: "Siftah private inbox", icon: MessageSquare, external: true, tone: "ink" },
  { href: "/messenger?chat=room", label: "Siftah Chatroom", hint: "Community live chat", icon: MessagesSquare, external: true, tone: "blue" },
  { href: "/forum", label: "Forum", hint: "Community den", icon: MessagesSquare, tone: "ink" },
  { href: "/account", label: "Wallet", hint: "Account & PayPal", icon: Wallet, tone: "ink" },
  { href: "/labelmaker/index.html", label: "Label Maker", hint: "Edit & save a show-car label", icon: Printer, external: true, tone: "ink" },
  { href: "/prints", label: "Prints", hint: "Print studio", icon: Printer, tone: "ink" },
  { href: "/build", label: "PC Builder", hint: "Spec a custom rig", icon: Cpu, tone: "ink" },
  { href: "/overlay", label: "Overlay", hint: "Stream overlay studio", icon: Layers, tone: "ink" },
  { href: "/settings", label: "Settings", hint: "Customise your tab bar", icon: Settings, tone: "ink" },
];

export const LEGAL: NavItem[] = [
  { href: "/termsandconditions", label: "Terms & Conditions", hint: "", icon: FileText },
  { href: "/storepolicy", label: "Store Policy", hint: "", icon: ShieldCheck },
];

export const AUTO_MENU: NavItem[] = [
  { href: "/auto", label: "Auto listings", hint: "Cars for sale · list yours", icon: Car, tone: "blue" },
  { href: "/auto/parts", label: "Looters Autoparts", hint: "Wellington parts · sourced and delivered", icon: CarFront, tone: "red" },
  { href: "/auto/yard", label: "Yard stock", hint: "Pick-a-Part Avondale cars in the yard", icon: MapPin, tone: "ink" },
  REGO,
  VIN_GUIDE,
  { href: "/auto/misc", label: "Misc Stuff", hint: "Guides, downloads & NZ vehicle security", icon: FileText, tone: "ink" },
  { ...PLATES, label: "Plate maker" },
  { href: "/labelmaker/index.html", label: "Label maker", hint: "Edit and save a show-car label", icon: Printer, external: true, tone: "ink" },
  DECALS,
];

export const TOP_LINKS: NavItem[] = [
  APPS[3], APPS[7], PINDROP, APPS[9], APPS[10], APPS[8],
];

export function isActive(pathname: string, href: string): boolean {
  const clean = href.replace(/index\\.html$/, "").replace(/\\/$/, "") || "/";
  if (clean === "/") return pathname === "/";
  return pathname === clean || pathname.startsWith(clean + "/");
}
