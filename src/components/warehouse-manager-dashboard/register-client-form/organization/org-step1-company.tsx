"use client";

import { Building, Bank, Calendar } from "iconsax-reactjs";

import { TextInput } from "../../../ui/mantine/TextInput";
import { Select } from "../../../ui/mantine/select";
import { ClientRegistrationFormData } from "../../../../types/client-registration";
import { WmOrgCompanyCategory } from "../../../../api/types/wm";
import { SectionHeading, FormDateInput } from "../ui";

interface Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
}

const CATEGORY_OPTIONS: { value: WmOrgCompanyCategory; label: string }[] = [
  { value: "PARTNERSHIP", label: "Partnership" },
  { value: "PLC", label: "PLC" },
  { value: "LLC", label: "LLC" },
  { value: "COOPERATIVE", label: "Cooperative" },
  { value: "OTHER", label: "Other" },
];

export const OrgStep1CompanyInfo = ({
  formData,
  onFormDataChange,
}: Props) => {
  const handleChange = (
    field: keyof ClientRegistrationFormData,
    value: string | undefined
  ) => onFormDataChange({ ...formData, [field]: value });

  const isOther = formData.companyCategory === "OTHER";

  return (
    <div className="flex flex-col gap-6">
      {/* Company section */}
      <div className="flex flex-col gap-4">
        <SectionHeading
          icon={Building}
          title="Company information"
          subtitle="Legal & registration details from CAC"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {/* Company name spans full width */}
          <div className="flex flex-col gap-2 md:col-span-2">
            <label className="text-sm font-medium text-[#344054]">
              Registered company name
            </label>
            <TextInput
              placeholder="e.g. Dealcraft Partners Ltd"
              value={formData.companyName || ""}
              onChange={(e) => handleChange("companyName", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              RC Number
            </label>
            <TextInput
              placeholder="e.g. RC123456"
              value={formData.rcNumber || ""}
              onChange={(e) => handleChange("rcNumber", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Company category
            </label>
            <Select
              data={CATEGORY_OPTIONS}
              placeholder="Pick category"
              value={formData.companyCategory ?? ""}
              onChange={(v) =>
                handleChange(
                  "companyCategory",
                  (v as WmOrgCompanyCategory) || undefined
                )
              }
              styles={{ dropdown: { color: "#000" } }}
            />
          </div>

          {/* Conditional "other" detail */}
          {isOther && (
            <div className="flex flex-col gap-2 md:col-span-2">
              <label className="text-sm font-medium text-[#344054]">
                If Other, provide detail
              </label>
              <TextInput
                placeholder="Describe the company type"
                value={formData.companyCategoryOther || ""}
                onChange={(e) =>
                  handleChange("companyCategoryOther", e.target.value)
                }
              />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Date of incorporation
            </label>
            <FormDateInput
              leftSection={<Calendar size={16} color="#667085" />}
              value={formData.dateOfIncorporation ?? null}
              onChange={(v) =>
                handleChange("dateOfIncorporation", v ?? undefined)
              }
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              TIN
            </label>
            <TextInput
              placeholder="e.g. TIN789012"
              value={formData.tin || ""}
              onChange={(e) => handleChange("tin", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Nature of business
            </label>
            <TextInput
              placeholder="e.g. Agricultural trading"
              value={formData.natureOfBusiness || ""}
              onChange={(e) =>
                handleChange("natureOfBusiness", e.target.value)
              }
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Sector / industry
            </label>
            <TextInput
              placeholder="e.g. Agriculture"
              value={formData.sectorIndustry || ""}
              onChange={(e) => handleChange("sectorIndustry", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2 md:col-span-2">
            <label className="text-sm font-medium text-[#344054]">
              Business address
            </label>
            <TextInput
              placeholder="Street, city, state"
              value={formData.businessAddress || ""}
              onChange={(e) => handleChange("businessAddress", e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Bank section */}
      <div className="flex flex-col gap-4">
        <SectionHeading
          icon={Bank}
          title="Bank details"
          subtitle="Company payout account — this is where payments will be made"
          grad="from-[#0E7490] to-[#0891B2]"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Bank name
            </label>
            <TextInput
              placeholder="e.g. Guaranty Trust Bank"
              value={formData.bankName || ""}
              onChange={(e) => handleChange("bankName", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Account number
            </label>
            <TextInput
              placeholder="0123456789"
              value={formData.accountNumber || ""}
              onChange={(e) => handleChange("accountNumber", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2 md:col-span-2">
            <label className="text-sm font-medium text-[#344054]">
              Account name
            </label>
            <TextInput
              placeholder="Should match the registered company name"
              value={formData.accountName || ""}
              onChange={(e) => handleChange("accountName", e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
