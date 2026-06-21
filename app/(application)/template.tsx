import { Header } from "@/src/components/shared/header";
import { Sidebar } from "@/src/components/shared/sidebar";
import React, { ReactNode } from "react";

const Template = ({ children }: { children: ReactNode }) => {
  return (
    <div className="flex items-start h-[100dvh] w-full flex-1 bg-[#f5f5f6]">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 h-full">
        <Header />
        {/* Children wrapper is a flex column so each page's `flex-1` actually
            has something to grow against. Without this, short pages collapse
            to content height and the body background bleeds through below
            the gradient backdrop. With it, every page fills the viewport at
            minimum and the decorative backdrop layer always spans the full
            visible area. */}
        <div className="flex-1 min-w-0 overflow-auto flex flex-col">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Template;
