import { forwardRef } from "react";
import { MantineLoaderComponent } from "@mantine/core";

import classes from "./ring-loader.module.css";

/**
 * Thin ring spinner that inherits `currentColor`, so it reads correctly on
 * any button variant (white on primary, ink on default).
 */
export const RingLoader: MantineLoaderComponent = forwardRef(
  ({ className, ...others }, ref) => (
    <span
      {...others}
      ref={ref}
      className={[classes.ring, className].filter(Boolean).join(" ")}
      aria-hidden
    />
  )
);
RingLoader.displayName = "RingLoader";
