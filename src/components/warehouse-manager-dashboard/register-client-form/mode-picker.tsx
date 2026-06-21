"use client";

import clsx from "clsx";
import { Building, ProfileAdd, TickCircle } from "iconsax-reactjs";

import { WmClientMode } from "../../../api/types/wm";

interface Props {
  value: WmClientMode;
  onChange: (mode: WmClientMode) => void;
  disabled?: boolean;
}

type Card = {
  value: WmClientMode;
  title: string;
  subtitle: string;
  description: string;
  Icon: typeof Building;
  accent: string;
};

const CARDS: Card[] = [
  {
    value: "INDIVIDUAL",
    title: "Individual",
    subtitle: "Single depositor",
    description:
      "Personal account for farmers, traders or processors registering on their own behalf.",
    Icon: ProfileAdd,
    accent: "from-[#3850d9] to-[#7a4cff]",
  },
  {
    value: "ORGANIZATION",
    title: "Organisation",
    subtitle: "Company onboarding",
    description:
      "Corporate account with directors, representatives and KYC documentation. The login attaches to the authorised representative.",
    Icon: Building,
    accent: "from-[#0E7490] to-[#0891B2]",
  },
];

/**
 * Two-card mode selector rendered above the stepper on create. Choosing
 * Organisation swaps the form into the corporate-onboarding flow.
 *
 * Hidden in edit mode — `mode` is immutable on the backend, so we don't
 * even expose the picker there.
 */
export const ClientModePicker = ({ value, onChange, disabled }: Props) => {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.14em]">
          Client type
        </span>
        <p className="text-xs text-[#667085]">
          Pick the kind of account you&apos;re creating. This can&apos;t be
          changed later.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {CARDS.map((card) => {
          const active = value === card.value;
          const Icon = card.Icon;
          return (
            <button
              key={card.value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange(card.value)}
              className={clsx(
                "group relative text-left rounded-2xl border p-4 transition-all cursor-pointer overflow-hidden",
                "disabled:opacity-60 disabled:cursor-not-allowed",
                active
                  ? "border-transparent bg-white ring-2 ring-[#5925DC] shadow-[0_18px_38px_-20px_rgba(89,37,220,0.45)]"
                  : "border-[#E5E7EB] bg-white hover:border-[#C7C0FF] hover:shadow-[0_10px_24px_-16px_rgba(16,24,40,0.18)]"
              )}
            >
              {/* Accent strip on hover/active */}
              <span
                aria-hidden
                className={clsx(
                  "pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r transition-opacity",
                  card.accent,
                  active ? "opacity-100" : "opacity-0 group-hover:opacity-60"
                )}
              />

              {/* Soft glow behind icon on active */}
              {active && (
                <span
                  aria-hidden
                  className={clsx(
                    "pointer-events-none absolute -top-8 -right-8 w-32 h-32 rounded-full bg-gradient-to-br opacity-30 blur-3xl",
                    card.accent
                  )}
                />
              )}

              <div className="relative flex items-start gap-3">
                <span
                  className={clsx(
                    "inline-flex items-center justify-center w-11 h-11 rounded-xl ring-1 ring-inset transition-all flex-shrink-0",
                    active
                      ? `bg-gradient-to-br ${card.accent} text-white ring-transparent shadow-[0_10px_22px_-10px_rgba(56,80,217,0.7)]`
                      : "bg-[#F4F3FF] text-[#5925DC] ring-[#E0DDFF]"
                  )}
                >
                  <Icon
                    size={20}
                    color={active ? "#fff" : "#5925DC"}
                    variant="Bold"
                  />
                </span>

                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold tracking-tight text-[#101828]">
                      {card.title}
                    </span>
                    {active && (
                      <TickCircle
                        size={18}
                        color="#5925DC"
                        variant="Bold"
                        className="flex-shrink-0"
                      />
                    )}
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5925DC]">
                    {card.subtitle}
                  </span>
                  <p className="text-xs text-[#475467] leading-relaxed">
                    {card.description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
