import { cn } from "@/lib/utils";
type ChatUser={name:string;image?:string|null;id?:string};
export function signInHref() {
  if (typeof window === "undefined") return "/login";
  return `/login?callbackURL=${encodeURIComponent(window.location.pathname + window.location.search)}`;
}

export function ChatAvatar({ user, className, online }: { user: ChatUser; className?: string; online?: boolean }) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      {user.image ? (
        <img src={user.image} alt="" referrerPolicy="no-referrer" className="size-full rounded-full object-cover" />
      ) : (
        <span className="inline-flex size-full items-center justify-center rounded-full bg-[#e3121b] font-display text-sm text-white">
          {user.name.trim().charAt(0).toUpperCase() || "?"}
        </span>
      )}
      {online && <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white bg-[#22c55e]" />}
    </span>
  );
}

