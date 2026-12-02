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
 * A plain string error is the step check's (e.g. a part-typed number).
 */
export interface IdentifierFieldProps {
  label: "NIN" | "BVN";
  value: string;
  onChange: (next: string) => void;
  error?: string | { message: string; existingClientCode?: string };
  onSwitchToAttach?: (identifier: string) => void;
}

/** Digits-only, capped at `maxLength`: 11 by default (NIN + BVN are both
 *  exactly 11); bank account numbers pass 10. */
export const clampToDigits = (raw: string, maxLength = 11): string =>
  raw.replace(/\D+/g, "").slice(0, maxLength);

export const IdentifierField = ({
  label,
  value,
  onChange,
  error,
  onSwitchToAttach,
}: IdentifierFieldProps) => {
  const message = typeof error === "string" ? error : error?.message;
  const existingClientCode =
    typeof error === "string" ? undefined : error?.existingClientCode;
  const hasError = Boolean(message);
  return (
    <div className="flex flex-col gap-1.5">
      <TextInput
        label={label}
        placeholder={`Enter 11-digit ${label}`}
        value={value}
        inputMode="numeric"
        maxLength={11}
        onChange={(e) => onChange(clampToDigits(e.target.value))}
        rightSection={
          <span
            className={`text-xs font-mono font-semibold pr-1 tabular-nums ${
              value.length === 11
                ? "text-success-700"
                : value.length > 0
                  ? "text-warning-700"
                  : "text-gray-400"
            }`}
          >
            {value.length}/11
          </span>
        }
        rightSectionWidth={48}
        error={hasError}
        classNames={{ input: "font-mono tabular-nums" }}
      />
      {hasError ? (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-danger-700">{message}</span>
          {existingClientCode && (
            <span className="text-xs text-gray-500">
              Existing client:{" "}
              <span className="font-mono font-semibold text-gray-900">
                {existingClientCode}
              </span>
              {onSwitchToAttach && (
                <>
                  {" · "}
                  <button
                    type="button"
                    onClick={() => onSwitchToAttach(value)}
                    className="font-medium text-brand-700 hover:underline"
                  >
                    Attach the existing client instead
                  </button>
                </>
              )}
            </span>
          )}
        </div>
      ) : (
        <span className="text-xs text-gray-500">
          {label === "NIN"
            ? "National identification number, 11 digits."
            : "Bank verification number, 11 digits."}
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
