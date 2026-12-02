"use client";

import { CloseCircle, InfoCircle, TickCircle, Warning2 } from "iconsax-reactjs";
import { toast } from "sonner";
import { brand, gray, semantic } from "../ui/tokens";

/**
 * App toast: a plain white card with a tone icon, title, optional
 * description and a dismiss control. Mounted via
 * `toast.custom(id => <BrandedToast ... />)` from `lib/notifications.ts`
 * (`notifyError`, `notifySuccess`, `notifyInfo`), so it doesn't depend on
 * sonner's theme.
 */

type Tone = "success" | "error" | "info";

interface ToneSpec {
  /** Tinted circle behind the icon. */
  iconBg: string;
  icon: React.ReactNode;
  /** Title default copy when caller omits one. */
  defaultTitle: string;
}

const TONES: Record<Tone, ToneSpec> = {
  success: {
    iconBg: "bg-success-50",
    icon: <TickCircle size={18} color={semantic.success[700]} variant="Bold" />,
    defaultTitle: "All set",
  },
  error: {
    iconBg: "bg-danger-50",
    icon: <Warning2 size={18} color={semantic.danger[700]} variant="Bold" />,
    defaultTitle: "Something went wrong",
  },
  info: {
    iconBg: "bg-brand-50",
    icon: <InfoCircle size={18} color={brand[700]} variant="Bold" />,
    defaultTitle: "Heads up",
  },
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
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      className="flex w-[360px] max-w-[calc(100vw-32px)] items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-lg"
    >
      <span
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${spec.iconBg}`}
      >
        {spec.icon}
      </span>

      <div className="min-w-0 flex-1 pt-1">
        <div className="text-sm font-semibold text-gray-900">
          {title ?? spec.defaultTitle}
        </div>
        {description && (
          <div className="mt-0.5 whitespace-pre-line break-words text-sm text-gray-500">
            {description}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => toast.dismiss(id)}
        aria-label="Dismiss notification"
        className="-mr-1 -mt-1 shrink-0 cursor-pointer rounded-md p-1.5 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30"
      >
        <CloseCircle size={16} color={gray[400]} />
      </button>
    </div>
  );
}
