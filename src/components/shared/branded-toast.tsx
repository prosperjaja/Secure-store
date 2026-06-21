"use client";

import { motion } from "framer-motion";
import {
  CloseCircle,
  InfoCircle,
  ShieldTick,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";
import { toast } from "sonner";

/**
 * Branded replacement for sonner's default success / error / info toasts.
 *
 * Three tones, one shape. Each toast renders:
 *  - a brand-coloured tile on the left holding a tone-specific iconsax
 *    icon (the visual hook — `ShieldTick` for success, `Warning2` for
 *    error, `InfoCircle` for info)
 *  - a small overlapping badge on the bottom-right of the tile with the
 *    semantic check / cross icon (so the tone reads instantly even at
 *    a glance, without parsing the title)
 *  - a title + optional description stack
 *  - a flush dismiss control
 *
 * Mounts via `toast.custom(id => <BrandedToast ... />)` so the styling
 * doesn't depend on the underlying sonner theme. The notifications.ts
 * helpers (`notifyError`, `notifySuccess`, `notifyInfo`) are the only
 * call sites — the rest of the codebase keeps using those.
 */

type Tone = "success" | "error" | "info";

interface ToneSpec {
  /** Outer card border + ambient shadow tint. */
  cardBorder: string;
  cardShadow: string;
  /** Brand-tile colours (the icon container on the left). */
  tileBg: string;
  tileBorder: string;
  tileIcon: string;
  /** Small overlay badge bottom-right of the brand tile. */
  badgeBg: string;
  badgeIcon: React.ReactNode;
  /** Hex used for the inline iconsax icon (it doesn't take Tailwind). */
  iconHex: string;
  /** Title default copy when caller omits one. */
  defaultTitle: string;
}

const TONES: Record<Tone, ToneSpec> = {
  success: {
    cardBorder: "border-[#ABEFC6]/80",
    cardShadow: "shadow-[0_10px_32px_-12px_rgba(18,183,106,0.25)]",
    tileBg: "bg-gradient-to-br from-[#ECFDF3] to-[#D1FADF]",
    tileBorder: "ring-[#A4E4C3]",
    tileIcon: "text-[#067647]",
    badgeBg: "bg-[#12B76A]",
    badgeIcon: <TickCircle size={10} color="#fff" variant="Bold" />,
    iconHex: "#067647",
    defaultTitle: "All set",
  },
  error: {
    cardBorder: "border-[#FECDCA]/80",
    cardShadow: "shadow-[0_10px_32px_-12px_rgba(240,68,56,0.25)]",
    tileBg: "bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2]",
    tileBorder: "ring-[#FECDCA]",
    tileIcon: "text-[#B42318]",
    badgeBg: "bg-[#F04438]",
    badgeIcon: <CloseCircle size={10} color="#fff" variant="Bold" />,
    iconHex: "#B42318",
    defaultTitle: "Something went wrong",
  },
  info: {
    cardBorder: "border-[#B2DDFF]/80",
    cardShadow: "shadow-[0_10px_32px_-12px_rgba(56,80,217,0.22)]",
    tileBg: "bg-gradient-to-br from-[#EFF8FF] to-[#D1E9FF]",
    tileBorder: "ring-[#B2DDFF]",
    tileIcon: "text-[#175CD3]",
    badgeBg: "bg-[#3850D9]",
    badgeIcon: <InfoCircle size={10} color="#fff" variant="Bold" />,
    iconHex: "#175CD3",
    defaultTitle: "Heads up",
  },
};

const ToneIcon = ({ tone }: { tone: Tone }) => {
  const hex = TONES[tone].iconHex;
  if (tone === "success") {
    return <ShieldTick size={20} color={hex} variant="Bold" />;
  }
  if (tone === "error") {
    return <Warning2 size={20} color={hex} variant="Bold" />;
  }
  return <InfoCircle size={20} color={hex} variant="Bold" />;
};

interface BrandedToastProps {
  id: string | number;
  tone: Tone;
  title?: string;
  description?: string;
}

export function BrandedToast({
  id,
  tone,
  title,
  description,
}: BrandedToastProps) {
  const spec = TONES[tone];
  return (
    <motion.div
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      initial={{ opacity: 0, y: -6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      className={`flex w-[360px] items-start gap-3 rounded-2xl border bg-white p-3 ${spec.cardBorder} ${spec.cardShadow}`}
    >
      <div
        className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${spec.tileBg} ${spec.tileBorder} ${spec.tileIcon}`}
      >
        <ToneIcon tone={tone} />
        <span
          className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white ${spec.badgeBg}`}
        >
          {spec.badgeIcon}
        </span>
      </div>

      <div className="min-w-0 flex-1 pt-0.5">
        <div className="text-sm font-semibold tracking-tight text-[#101828]">
          {title ?? spec.defaultTitle}
        </div>
        {description && (
          <div className="mt-0.5 text-xs leading-relaxed text-[#475467]">
            {description}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => toast.dismiss(id)}
        aria-label="Dismiss"
        className="shrink-0 rounded-md p-1 text-[#98A2B3] transition-colors hover:bg-[#F2F4F7] hover:text-[#475467] cursor-pointer"
      >
        <CloseCircle size={14} color="currentColor" />
      </button>
    </motion.div>
  );
}
