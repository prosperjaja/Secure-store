"use client";

import { useMemo } from "react";
import { Bank, Profile2User } from "iconsax-reactjs";

import { TextInput } from "../../ui/mantine/TextInput";
import { Select } from "../../ui/mantine/select";
import { ClientRegistrationFormData } from "../../../types/client-registration";
import { useBanks } from "../../../hooks/reference/use-banks";
import { SectionHeading } from "./ui";

interface Step3Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
}

export const Step3BankDetails = ({
  formData,
  onFormDataChange,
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
        grad="from-[#7A4CFF] to-[#B692FF]"
      />

      <div className="grid grid-cols-2 gap-4 bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        {/* Account Name */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Account Name
          </label>
          <TextInput
            placeholder="Enter account name here"
            value={formData.accountName || ""}
            onChange={(e) => handleChange("accountName", e.target.value)}
          />
        </div>

        {/* Account Number */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Account Number
          </label>
          <TextInput
            placeholder="10 digits number"
            value={formData.accountNumber || ""}
            onChange={(e) => handleChange("accountNumber", e.target.value)}
          />
        </div>

        {/* Bank Name — sourced from /reference/banks (Paystack-backed) */}
        <div className="flex flex-col gap-2 col-span-2">
          <label className="text-sm font-medium text-[#344054]">
            Bank Name
          </label>
          <Select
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
            styles={{
              dropdown: { color: "#000" },
            }}
          />
          {bankFromFallback && (
            <span className="text-[11px] text-[#98A2B3]">
              Showing the cached bank list — live directory is temporarily
              unavailable.
            </span>
          )}
        </div>
      </div>

      {/* Next of Kin Details */}
      <div className="flex flex-col gap-6 pt-6 border-t border-[#E5E7EB]">
        <SectionHeading
          icon={Profile2User}
          title="Next of kin"
          subtitle="Emergency contact for this client"
          grad="from-[#F79009] to-[#FDB022]"
        />

        <div className="grid grid-cols-2 gap-4 bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {/* Full Name */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Full Name
            </label>
            <TextInput
              placeholder="Enter address here"
              value={formData.nokFullName || ""}
              onChange={(e) => handleChange("nokFullName", e.target.value)}
            />
          </div>

          {/* Residential Address */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Residential Address
            </label>
            <TextInput
              placeholder="Enter Address"
              value={formData.nokAddress || ""}
              onChange={(e) => handleChange("nokAddress", e.target.value)}
            />
          </div>

          {/* Phone Number — digits-only, optional leading + for the dial code */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Phone Number
            </label>
            <TextInput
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
          </div>

          {/* Email Address */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Email Address
            </label>
            <TextInput
              placeholder="Johndoe@gmail.com"
              type="email"
              value={formData.nokEmail || ""}
              onChange={(e) => handleChange("nokEmail", e.target.value)}
            />
          </div>

          {/* Relationship */}
          <div className="flex flex-col gap-2 col-span-2">
            <label className="text-sm font-medium text-[#344054]">
              Relationship
            </label>
            <Select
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
              styles={{
                dropdown: { color: "#000" },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
