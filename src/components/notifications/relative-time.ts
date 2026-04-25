/**
 * Tiny relative-time formatter, no external dependency.
 * `formatRelativeTime("2026-04-25T18:13:27.300Z")` → "2 hours ago" / "Just now".
 */
export const formatRelativeTime = (value: string): string => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;

  const diffMs = Date.now() - d.getTime();
  const seconds = Math.round(diffMs / 1000);
  if (seconds < 30) return "Just now";

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;

  const weeks = Math.round(days / 7);
  if (weeks < 5) return `${weeks}w ago`;

  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};
