"use client";

import { useMemo } from "react";
import { Bank, Profile2User } from "iconsax-reactjs";

import { TextInput } from "../../ui/mantine/TextInput";
import { Select } from "../../ui/mantine/select";
import { ClientRegistrationFormData } from "../../../types/client-registration";
import { useBanks } from "../../../hooks/reference/use-banks";
import { ACCOUNT_NUMBER_DIGITS, FieldErrors, SectionHeading } from "./ui";
import { clampToDigits } from "./identifier-field";

interface Step3Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
  /** Inline errors from Continue, keyed by field. */
  errors?: FieldErrors;
}

export const Step3BankDetails = ({
  formData,
  onFormDataChange,
  errors,
}: Step3Props) => {
  const banks = useBanks();

  const handleChange = (
    field: keyof ClientRegistrationFormData,
    value: string | null
  ) => {
    onFormDataChange({
      ...formData,
      [field]: value ?? undefined,
    });
  };

  // Paystack returns duplicate bank names (different `code`/`type` rows can
  // share a display name, e.g. multiple "Zenith Bank" entries). Mantine's
  // Select rejects duplicate option values, so dedupe by name — the first
  // hit wins.
  const bankOptions = useMemo(() => {
    const seen = new Set<string>();
    const out: { value: string; label: string }[] = [];
    for (const b of banks.data?.banks ?? []) {
      const name = b.name?.trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      out.push({ value: name, label: name });
    }
    return out;
  }, [banks.data]);

  const bankFromFallback = banks.data?.meta?.source === "fallback";

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        icon={Bank}
        title="Bank details"
        subtitle="Where payouts and fees are settled"
        grad="from-brand-500 to-brand-300"
      />

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-5 sm:grid-cols-2">
        {/* Account Name */}
        <TextInput
          label="Account name"
          placeholder="Enter account name here"
          value={formData.accountName || ""}
          onChange={(e) => handleChange("accountName", e.target.value)}
        />

        {/* Account Number — a 10-digit NUBAN. Digits only, and capped in
            the handler rather than with maxLength, so a pasted
            "012 345 6789" keeps all its digits. */}
        <TextInput
          label="Account number"
          placeholder="10 digits"
          inputMode="numeric"
          autoComplete="off"
          value={formData.accountNumber || ""}
          onChange={(e) =>
            handleChange(
              "accountNumber",
              clampToDigits(e.target.value, ACCOUNT_NUMBER_DIGITS)
            )
          }
          error={errors?.accountNumber}
        />

        {/* Bank Name — sourced from /reference/banks (Paystack-backed) */}
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Select
            label="Bank name"
            placeholder={
              banks.isLoading ? "Loading banks…" : "Select your bank here"
            }
            value={formData.bankName || ""}
            onChange={(value) => handleChange("bankName", value)}
            data={bankOptions}
            searchable
            disabled={banks.isLoading}
            nothingFoundMessage={
              banks.isError ? "Couldn't load banks" : "No matches"
            }
          />
          {bankFromFallback && (
            <span className="text-xs text-gray-400">
              Showing the cached bank list — live directory is temporarily
              unavailable.
            </span>
          )}
        </div>
      </div>

      {/* Next of Kin Details */}
      <div className="flex flex-col gap-6 pt-6 border-t border-gray-200">
        <SectionHeading
          icon={Profile2User}
          title="Next of kin"
          subtitle="Emergency contact for this client"
          grad="from-warning-500 to-warning-400"
        />

        <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-5 sm:grid-cols-2">
          {/* Full Name */}
          <TextInput
            label="Full name"
            placeholder="Enter full name here"
            value={formData.nokFullName || ""}
            onChange={(e) => handleChange("nokFullName", e.target.value)}
          />

          {/* Residential Address */}
          <TextInput
            label="Residential address"
            placeholder="Enter Address"
            value={formData.nokAddress || ""}
            onChange={(e) => handleChange("nokAddress", e.target.value)}
          />

          {/* Phone Number — digits-only, optional leading + for the dial code */}
          <TextInput
            label="Phone number"
            placeholder="+234"
            value={formData.nokPhone || ""}
            onChange={(e) => {
              const raw = e.target.value;
              const hasPlus = raw.startsWith("+");
              const digits = raw.replace(/\D/g, "");
              handleChange("nokPhone", hasPlus ? `+${digits}` : digits);
            }}
            inputMode="tel"
            type="tel"
            maxLength={16}
          />

          {/* Email Address */}
          <TextInput
            label="Email address"
            placeholder="Johndoe@gmail.com"
            type="email"
            value={formData.nokEmail || ""}
            onChange={(e) => handleChange("nokEmail", e.target.value)}
          />

          {/* Relationship */}
          <Select
            className="sm:col-span-2"
            label="Relationship"
            placeholder="Select relationship status"
            value={formData.nokRelationship || ""}
            onChange={(value) => handleChange("nokRelationship", value)}
            data={[
              { value: "spouse", label: "Spouse" },
              { value: "parent", label: "Parent" },
              { value: "sibling", label: "Sibling" },
              { value: "child", label: "Child" },
              { value: "other", label: "Other" },
            ]}
          />
        </div>
      </div>
    </div>
  );
};
