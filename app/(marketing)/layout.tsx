import type { Metadata } from "next";

import { SiteFooter } from "@/src/components/marketing/site-footer";
import { SiteHeader } from "@/src/components/marketing/site-header";
import { SiteMotion } from "@/src/components/marketing/site-motion";

export const metadata: Metadata = {
  title: {
    template: "%s · SecureStore",
    default: "SecureStore",
  },
};

/** The public site: every page shares the header and the footer. */
export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-clip bg-white text-gray-900">
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-brand-900 px-4 py-2.5 text-[14px] font-medium text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
      >
        Skip to content
      </a>
      <SiteMotion>
        <SiteHeader />
        <main id="content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </SiteMotion>
    </div>
  );
}
