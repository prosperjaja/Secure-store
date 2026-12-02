"use client";

import clsx from "clsx";
import { Building, ProfileAdd, TickCircle } from "iconsax-reactjs";

import { WmClientMode } from "../../../api/types/wm";
import { brand, gray } from "../../ui/tokens";

interface Props {
  value: WmClientMode;
  onChange: (mode: WmClientMode) => void;
  disabled?: boolean;
}

type Card = {
  value: WmClientMode;
  title: string;
  description: string;
  Icon: typeof Building;
};

const CARDS: Card[] = [
  {
    value: "INDIVIDUAL",
    title: "Individual",
    description:
      "Personal account for a farmer, trader or other depositor.",
    Icon: ProfileAdd,
  },
  {
    value: "ORGANIZATION",
    title: "Organisation",
    description:
      "Company account with directors and KYC documents. The login belongs to the authorised representative.",
    Icon: Building,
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
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium text-gray-700">
        Client type
        <span className="ml-1 font-normal text-gray-500">
          · can&apos;t be changed later
        </span>
      </legend>

      <div role="radiogroup" className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors",
                "disabled:cursor-not-allowed disabled:opacity-60",
                active
                  ? "border-brand-600 bg-brand-25 ring-1 ring-brand-600"
                  : "border-gray-200 bg-white hover:border-gray-300"
              )}
            >
              <span
                className={clsx(
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  active ? "bg-brand-100" : "bg-gray-100"
                )}
              >
                <Icon size={16} color={active ? brand[700] : gray[500]} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gray-900">
                    {card.title}
                  </span>
                  {active && (
                    <TickCircle size={16} color={brand[600]} variant="Bold" />
                  )}
                </span>
                <span className="text-sm text-gray-500">
                  {card.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
};
