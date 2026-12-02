import { Header } from "@/src/components/shared/header";
import { Sidebar } from "@/src/components/shared/sidebar";
import { RouteGuard } from "@/src/components/providers/route-guard";
import { OrgSuspendedBanner } from "@/src/components/providers/org-suspended-gate";
import { ConnectionBanner } from "@/src/components/providers/connection-banner";
import React, { ReactNode } from "react";

const Template = ({ children }: { children: ReactNode }) => {
  return (
    <RouteGuard>
      <div className="flex h-[100dvh] w-full flex-1 bg-gray-50">
        <Sidebar />
        <div className="flex flex-col flex-1 min-w-0 h-full">
          <Header />
          {/* Children wrapper is a flex column so each page's `flex-1` actually
            has something to grow against. Without this, short pages collapse
            to content height and the body background bleeds through below
            the gradient backdrop. With it, every page fills the viewport at
            minimum and the decorative backdrop layer always spans the full
            visible area. */}
          <ConnectionBanner />
          {/* A suspended bank keeps working, with what's paused explained. */}
          <OrgSuspendedBanner />
          <div className="flex-1 min-w-0 overflow-auto flex flex-col">
            {children}
          </div>
        </div>
      </div>
    </RouteGuard>
  );
};

export default Template;
