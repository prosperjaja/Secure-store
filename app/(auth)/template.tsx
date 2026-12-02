import React, { ReactNode } from "react";

/* Auth screens size themselves (AuthWrapper is min-h-[100dvh]); a centring
   wrapper here would clip their top once content outgrows the viewport. */
const Template = ({ children }: { children: ReactNode }) => (
  <div className="w-full">{children}</div>
);

export default Template;
