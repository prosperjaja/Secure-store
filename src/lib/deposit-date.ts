/**
 * A deposit can be dated today or up to `DEPOSIT_DATE_WINDOW_DAYS` back, by
 * the calendar in Lagos. A later date would make its storage free, and the
 * backend refuses both (`DEPOSIT_DATE_OUT_OF_RANGE`, R-04).
 */
export const DEPOSIT_DATE_WINDOW_DAYS = 30;

/** Today in Lagos, as YYYY-MM-DD. */
export const lagosToday = (now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

const addDays = (ymd: string, days: number): string => {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** The earliest and latest dates a deposit can carry, as YYYY-MM-DD. */
export const depositDateBounds = () => {
  const max = lagosToday();
  return { min: addDays(max, -DEPOSIT_DATE_WINDOW_DAYS), max };
};

/** Why a YYYY-MM-DD deposit date won't be accepted, or null. */
export const depositDateError = (
  ymd: string | null | undefined,
): string | null => {
  if (!ymd) return null;
  const { min, max } = depositDateBounds();
  const day = ymd.slice(0, 10);
  if (day > max) return "The deposit date can't be in the future.";
  if (day < min)
    return `The deposit date can't be more than ${DEPOSIT_DATE_WINDOW_DAYS} days ago.`;
  return null;
};
