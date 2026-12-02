"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";

/** `₦284.2M`, `3,412.5`, `12` → prefix / number / suffix; null if not numeric. */
const parse = (v: string) => {
  const m = v.match(/^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/);
  if (!m) return null;
  const n = Number(m[2].replace(/,/g, ""));
  if (Number.isNaN(n)) return null;
  const decimals = m[2].includes(".") ? m[2].split(".")[1].length : 0;
  return { prefix: m[1], n, suffix: m[3], decimals, grouped: m[2].includes(",") || n >= 1000 };
};

/**
 * Counts a numeric value up from zero on first render (and eases between
 * values after that). Non-numeric content renders unchanged, so it's safe
 * to wrap any stat value.
 */
export const CountUp = ({ value }: { value: ReactNode }) => {
  const reduce = useReducedMotion();
  const parsed =
    typeof value === "number"
      ? parse(String(value))
      : typeof value === "string"
        ? parse(value)
        : null;
  const [display, setDisplay] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    if (!parsed || reduce) return;
    const controls = animate(from.current, parsed.n, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: setDisplay,
    });
    from.current = parsed.n;
    return () => controls.stop();
  }, [parsed?.n, reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!parsed || reduce) return <>{value}</>;
  const body = display.toLocaleString(undefined, {
    minimumFractionDigits: parsed.decimals,
    maximumFractionDigits: parsed.decimals,
    useGrouping: parsed.grouped,
  });
  return (
    <>
      {parsed.prefix}
      {body}
      {parsed.suffix}
    </>
  );
};
