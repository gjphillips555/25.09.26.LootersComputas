import type { CSSProperties, ReactNode } from "react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { cn } from "@/lib/utils";

/** Every page except sign-in and legal copy. Guests must not read the rest of the site. */
export function isMemberTool(href: string): boolean {
  const path = href.split("?")[0].split("#")[0] || "/";
  if (!path.startsWith("/")) return false;
  return !isOpenPath(path);
}

export function isOpenPath(path: string): boolean {
  const clean = path.split("?")[0].split("#")[0].replace(/\/$/, "") || "/";
  return clean === "/login" || clean.startsWith("/terms") || clean === "/storepolicy";
}

export function useMemberAccess() {
  const { user, isPending } = useCurrentUserState();
  // The auth-off dev user is not an account. Only a real signed-in member can open the makers.
  const member = Boolean(user) && !user?.isDevFallback;
  return { locked: isPending || !member, ready: !isPending && member };
}

export function loginHref(callbackURL: string) {
  return `/login?callbackURL=${encodeURIComponent(callbackURL)}`;
}

const inheritFlex: CSSProperties = {
  display: "inherit",
  flexDirection: "inherit",
  alignItems: "inherit",
  justifyContent: "inherit",
  gap: "inherit",
};

/**
 * Keeps a tool link's layout, but for guests blurs every label and covers it
 * with "Sign up to view". Signed-in members get the real link.
 */
export function MemberToolLink({
  href,
  className,
  children,
  title,
  onClick,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  title?: string;
  onClick?: () => void;
}) {
  const { locked } = useMemberAccess();
  if (!locked) {
    return (
      <a href={href} className={className} title={title} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <a
      href={loginHref(href)}
      className={cn(className, "relative overflow-hidden")}
      aria-label="Sign up to view"
      title="Sign up to view"
      onClick={onClick}
    >
      <span aria-hidden="true" className="pointer-events-none select-none blur-md" style={inheritFlex}>
        {children}
      </span>
      <span className="absolute inset-0 z-10 grid place-items-center bg-black/50 px-1 text-center text-[10px] font-black uppercase leading-tight tracking-[0.12em] text-white">
        Sign up to view
      </span>
    </a>
  );
}

/** Inline mention of a member-only tool. Blurred for guests, with the same prompt. */
export function RedactedPhrase({ children, callbackURL = "/" }: { children: ReactNode; callbackURL?: string }) {
  const { locked } = useMemberAccess();
  if (!locked) return <>{children}</>;
  return (
    <a
      href={loginHref(callbackURL)}
      className="relative inline-block align-baseline text-inherit no-underline"
      aria-label="Sign up to view"
    >
      <span aria-hidden="true" className="pointer-events-none select-none blur-[6px]">
        {children}
      </span>
      <span className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-[#0b0b0c]/85 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-white">
        Sign up to view
      </span>
    </a>
  );
}
