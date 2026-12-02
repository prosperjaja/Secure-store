"use client";

import clsx from "clsx";

import { AuthedImage } from "./authed-image";

/**
 * Compact circular avatar primitive used wherever the BE projection now
 * carries a `profilePhotoUrl` on a person reference (manager filer,
 * approver, WM on a roster, etc.). Wraps `AuthedImage` because the storage
 * endpoint requires a JWT; falls back to bracketed initials so a missing
 * photo never collapses the row.
 *
 * The fallback also wins instantly when `src` is null — the most common
 * case (legacy rows, users who never uploaded). No JWT fetch fires in
 * that path, so dropping this into a long table is cheap.
 */
interface PersonAvatarProps {
  /** Real `/files/<key>` URL from `POST /storage/upload`, or null. */
  src?: string | null;
  /** Used to derive the initials when there's no photo. */
  name?: string | null;
  /** Pixel size. Defaults to 28 (table-row scale). */
  size?: number;
  /** Optional extra classes (e.g. ring colours for context). */
  className?: string;
  /** Accessible label override. Defaults to `name`. */
  alt?: string;
}

const initialsFromName = (name?: string | null): string => {
  if (!name) return "•";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "•";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return (first + last).toUpperCase() || "•";
};

/**
 * Deterministic colour pick so two rows for the same person look the same
 * across renders. Six warm/cool tones chosen to read against both light
 * and dimmed table rows.
 */
const TONES = [
  // Calm, non-semantic tints only — an avatar must never read as a status.
  { bg: "bg-brand-50", text: "text-brand-700" },
  { bg: "bg-info-50", text: "text-info-700" },
  { bg: "bg-gold-50", text: "text-gold-700" },
  { bg: "bg-financed-50", text: "text-financed-700" },
  { bg: "bg-gray-100", text: "text-gray-700" },
] as const;

const pickTone = (key?: string | null) => {
  if (!key) return TONES[0];
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return TONES[Math.abs(hash) % TONES.length];
};

export const PersonAvatar = ({
  src,
  name,
  size = 28,
  className,
  alt,
}: PersonAvatarProps) => {
  const initials = initialsFromName(name);
  const tone = pickTone(name);
  const labelAlt = alt ?? name ?? "Avatar";

  // Inline style for the size so callers don't have to remember a Tailwind
  // class for every value (size=28 doesn't have a stock w-7 mapping).
  const sizeStyle: React.CSSProperties = {
    width: size,
    height: size,
    fontSize: size <= 20 ? 9 : size <= 28 ? 10 : 12,
  };

  const baseClasses = clsx(
    "inline-flex items-center justify-center rounded-full font-semibold shrink-0 ring-1 ring-inset ring-white/40 overflow-hidden",
    tone.bg,
    tone.text,
    className
  );

  // No photo → render the initials chip directly. No JWT fetch fires.
  if (!src) {
    return (
      <span
        aria-label={labelAlt}
        className={baseClasses}
        style={sizeStyle}
      >
        {initials}
      </span>
    );
  }

  // Wrap AuthedImage in a sized span — AuthedImage's loading/failed spans
  // inherit className but not style, so a bare `style={sizeStyle}` on the
  // child would collapse during the JWT fetch. The wrapper holds size, the
  // child stretches to fill it via h-full/w-full.
  return (
    <span className={baseClasses} style={sizeStyle} aria-label={labelAlt}>
      <AuthedImage
        src={src}
        alt={labelAlt}
        className="w-full h-full object-cover"
        fallback={<span className={tone.text}>{initials}</span>}
      />
    </span>
  );
};
