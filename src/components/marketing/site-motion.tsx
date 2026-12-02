"use client";

import { ReactNode, RefObject, useEffect, useState } from "react";
import {
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";

/** The site's easing: quick to start, long to settle. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/** Framer Motion follows the visitor's reduced-motion setting site-wide. */
export const SiteMotion = ({ children }: { children: ReactNode }) => (
  <MotionConfig reducedMotion="user">{children}</MotionConfig>
);

/**
 * Whether an element's animation has played. It starts true, so the
 * server's page, a link preview and anything already on screen show the
 * finished state. Something below the fold is reset after load and plays
 * as it scrolls into view. Reduced motion never resets it.
 */
export const usePlayOnView = (ref: RefObject<Element | null>) => {
  const [play, setPlay] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight * 0.85 && box.bottom > 0) return;
    setPlay(false);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setPlay(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);

  return play;
};

const WHOLE = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

/** A figure that counts up from zero when `play` turns true. */
export const CountUp = ({
  to,
  play,
  decimals = 0,
  prefix = "",
  suffix = "",
  delay = 0,
  duration = 1.4,
}: {
  to: number;
  play: boolean;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  delay?: number;
  duration?: number;
}) => {
  const value = useMotionValue(to);
  const text = useTransform(
    value,
    (v) =>
      `${prefix}${decimals ? v.toFixed(decimals) : WHOLE.format(Math.round(v))}${suffix}`,
  );

  useEffect(() => {
    if (!play) {
      value.jump(0);
      return;
    }
    const controls = animate(value, to, { duration, delay, ease: EASE });
    return () => controls.stop();
  }, [play, to, delay, duration, value]);

  return <motion.span className="tabular-nums">{text}</motion.span>;
};
