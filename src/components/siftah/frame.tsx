import type { ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { isOpenPath, loginHref, useMemberAccess } from "@/components/member-redact";
import { authEnabled } from "@/lib/auth/client";
import { SiftahAppBar } from "./app-bar";
import { SiftahTabBar } from "./tab-bar";
import { YoutubeMusicWidget } from "@/components/youtube-music-widget";

/** Paths that render full-screen without the app chrome. Static apps gate themselves. */
const BARE = [/^\/plates/, /^\/pindrop/, /^\/arcade/, /^\/labelmaker/, /^\/labels/];

/** Global Siftah app chrome: top bar + drawer, mobile tab bar, chat head. */
export function SiftahFrame({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { locked } = useMemberAccess();
  const { pathname } = location;
  if (
    pathname === "/" ||
    pathname === "/looters" ||
    pathname === "/siftahsolutions" ||
    ["/looters-downloads", "/siftah-downloads", "/store-admin"].includes(pathname) ||
    BARE.some((re) => re.test(pathname))
  ) {
    return <>{children}</>;
  }
  const open = !authEnabled || isOpenPath(pathname);
  const hide = !open && locked;
  const callbackURL = pathname + (location.searchStr || "");

  return (
    <div className="siftah-has-tabbar min-h-dvh">
      <SiftahAppBar />
      <div className="relative">
        <div className={hide ? "pointer-events-none select-none blur-md" : undefined} aria-hidden={hide || undefined}>
          {children}
        </div>
        {hide ? (
          <a
            href={loginHref(callbackURL)}
            className="absolute inset-x-0 top-8 z-30 mx-auto grid h-24 max-w-xs place-items-center rounded-2xl bg-[#0b0b0c]/80 px-4 text-center text-sm font-black uppercase tracking-[0.16em] text-white"
          >
            Sign up to view
          </a>
        ) : null}
      </div>
      <YoutubeMusicWidget />
      <SiftahTabBar />
    </div>
  );
}
