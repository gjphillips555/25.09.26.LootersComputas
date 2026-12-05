import type { ReactNode } from "react";
import { PageScrollKeys } from "@/components/page-scroll-keys";
import { AnalyticsBeacon } from "@/components/analytics-beacon";
import { SiteFooter } from "@/components/site-footer";

/**
 * Page body for routed pages. The Siftah app bar, mobile tab bar and chat head
 * are rendered once for every route by <SiftahFrame> in __root.tsx.
 * Guest redaction ("Sign up to view") is also applied once, in that frame,
 * so pages that skip this shell are covered the same way.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[calc(100dvh-4.25rem)] flex-col overflow-x-clip">
      <main className="shell-main relative mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">{children}</main>
      <SiteFooter />
      <PageScrollKeys />
      <AnalyticsBeacon />
    </div>
  );
}
