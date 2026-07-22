"use client";

import { TextInput } from "../../ui/mantine/TextInput";

/**
 * Numeric-only 11-digit input for NIN / BVN. Shared between the individual
 * Step 1 personal-info step and the org Step 2 representative KYC step —
 * the BE contract stores both identifiers on the same top-level
 * `nin`/`bvn` columns regardless of `mode` (for organisations, they
 * belong to the authorised representative whose name is on the record).
 *
 * Renders a live length indicator, a red hint on 409 (with the offending
 * `existingClientCode` from the BE's structured conflict payload) and a
 * link to switch into the attach-existing-client flow when the WM
 * realises they should be attaching instead of creating a duplicate.
 */
export interface IdentifierFieldProps {
  label: "NIN" | "BVN";
  value: string;
  onChange: (next: string) => void;
  error?: { message: string; existingClientCode?: string };
  onSwitchToAttach?: (identifier: string) => void;
}

/** Digits-only, capped at 11 characters (NIN + BVN are both exactly 11). */
export const clampToDigits = (raw: string, maxLength = 11): string =>
  raw.replace(/\D+/g, "").slice(0, maxLength);

export const IdentifierField = ({
  label,
  value,
  onChange,
  error,
  onSwitchToAttach,
}: IdentifierFieldProps) => {
  const hasError = Boolean(error);
  const baseInput =
    "!h-10 !rounded-lg !bg-white !text-[#101828] !font-mono !tracking-[0.15em] placeholder:!text-[#98A2B3] placeholder:!font-sans placeholder:!tracking-normal transition-shadow";
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[12px] font-semibold text-[#344054]">
        {label}
      </label>
      <TextInput
        placeholder={`Enter 11-digit ${label}`}
        value={value}
        inputMode="numeric"
        maxLength={11}
        onChange={(e) => onChange(clampToDigits(e.target.value))}
        rightSection={
          <span
            className={`text-[11px] font-mono font-semibold pr-1 tabular-nums ${
              value.length === 11
                ? "text-[#067647]"
                : value.length > 0
                  ? "text-[#B54708]"
                  : "text-[#98A2B3]"
            }`}
          >
            {value.length}/11
          </span>
        }
        rightSectionWidth={48}
        classNames={{
          input: hasError
            ? `${baseInput} !border-[#F04438] focus:!border-[#F04438] focus:!ring-2 focus:!ring-[#F04438]/20`
            : `${baseInput} !border-[#E4E7EC] focus:!border-[#7a4cff] focus:!ring-2 focus:!ring-[#7a4cff]/15`,
        }}
      />
      {hasError ? (
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-[#B42318]">{error?.message}</span>
          {error?.existingClientCode && (
            <span className="text-[11px] text-[#667085]">
              Existing client:{" "}
              <span className="font-mono font-semibold text-[#101828]">
                {error.existingClientCode}
              </span>
              {onSwitchToAttach && (
                <>
                  {" · "}
                  <button
                    type="button"
                    onClick={() => onSwitchToAttach(value)}
                    className="text-[#5925DC] font-semibold hover:underline cursor-pointer"
                  >
                    Attach the existing client instead
                  </button>
                </>
              )}
            </span>
          )}
        </div>
      ) : (
        <span className="text-[11px] text-[#98A2B3]">
          {label === "NIN"
            ? "National Identification Number — 11 digits."
            : "Bank Verification Number — 11 digits."}
        </span>
      )}
    </div>
  );
};

/**
 * Field-error shape passed down from the parent form's structured 409
 * handler. Shared so both Step 1 (individual) and OrgStep 2 (rep KYC)
 * accept the same prop.
 */
export type IdentifierFieldErrors = Partial<
  Record<"nin" | "bvn", { message: string; existingClientCode?: string }>
>;
