"use client";

import { ReactNode, useEffect, useRef, useState } from "react";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * A gentle fade-up as a section scrolls into view. Content is visible at
 * rest: it renders shown, and only something that starts below the fold is
 * tucked away after load, to rise when it's reached. So a crawler, a link
 * preview or a visitor without JavaScript sees the whole page, and nothing
 * already on screen blinks. Reduced motion skips it entirely.
 */
export const Reveal = ({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"rest" | "waiting" | "shown">("rest");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setState("waiting");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("shown");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={
        state === "rest"
          ? undefined
          : {
              opacity: state === "waiting" ? 0 : 1,
              // `none` once shown: a lingering transform would trap fixed
              // and sticky children.
              transform: state === "waiting" ? "translateY(12px)" : "none",
              transition: `opacity 0.6s ${EASE} ${delay}s, transform 0.6s ${EASE} ${delay}s`,
            }
      }
    >
      {children}
    </div>
  );
};
