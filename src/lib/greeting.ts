/**
 * Time-of-day greeting helpers shared across every role dashboard. The
 * backend's `/auth/me` now reliably returns the user's first name, so we
 * always personalise — and gracefully drop the comma when no name is
 * available rather than falling back to "there".
 */
export const getTimeOfDayGreeting = (date: Date = new Date()): string => {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

/**
 * Combine the time-of-day greeting with the user's first name. Returns
 * "Good evening, John" when a name is present and just "Good evening"
 * otherwise — never "Good evening, there".
 */
export const formatGreeting = (
  firstName?: string | null,
  date: Date = new Date()
): string => {
  const base = getTimeOfDayGreeting(date);
  const trimmed = firstName?.trim();
  return trimmed ? `${base}, ${trimmed}` : base;
};
