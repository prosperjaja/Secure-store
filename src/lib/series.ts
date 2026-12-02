/**
 * Time-series gap filling. Several backend trend endpoints only return
 * buckets that had activity, which collapses charts (a year with one busy
 * month renders as a single bar). These helpers rebuild the full, ordered
 * axis in the backend's key formats so charts stay continuous.
 */

export type Granularity = "day" | "week" | "month" | "quarter" | "year";

const pad = (n: number) => String(n).padStart(2, "0");

/** ISO-8601 week key, `YYYY-Www` (weeks start Monday; week 1 holds Jan 4). */
const isoWeekKey = (date: Date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${pad(week)}`;
};

export const bucketKey = (d: Date, g: Granularity): string => {
  switch (g) {
    case "day":
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    case "week":
      return isoWeekKey(d);
    case "month":
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    case "quarter":
      return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;
    case "year":
      return String(d.getFullYear());
  }
};

const step = (d: Date, g: Granularity) => {
  const n = new Date(d);
  if (g === "day") n.setDate(n.getDate() + 1);
  else if (g === "week") n.setDate(n.getDate() + 7);
  else if (g === "month") n.setMonth(n.getMonth() + 1, 1);
  else if (g === "quarter") n.setMonth(n.getMonth() + 3, 1);
  else n.setFullYear(n.getFullYear() + 1, 0, 1);
  return n;
};

/** Every bucket key from `from` to `to` inclusive, oldest first. */
export const bucketKeys = (from: Date, to: Date, g: Granularity): string[] => {
  const keys: string[] = [];
  let cur = new Date(from);
  if (g === "month" || g === "quarter") cur.setDate(1);
  const last = bucketKey(to, g);
  for (let guard = 0; guard < 1000; guard++) {
    const k = bucketKey(cur, g);
    if (keys[keys.length - 1] !== k) keys.push(k);
    if (k === last) break;
    cur = step(cur, g);
  }
  return keys;
};

/**
 * Returns one row per key, using the matching backend row when present and
 * `empty(key)` otherwise.
 */
export function fillBuckets<T>(
  rows: T[],
  keyOf: (row: T) => string,
  keys: string[],
  empty: (key: string) => T
): T[] {
  const byKey = new Map(rows.map((r) => [keyOf(r), r]));
  return keys.map((k) => byKey.get(k) ?? empty(k));
}
