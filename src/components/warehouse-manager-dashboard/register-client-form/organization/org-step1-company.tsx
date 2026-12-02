"use client";

import { Building, Bank, Calendar } from "iconsax-reactjs";

import { TextInput } from "../../../ui/mantine/TextInput";
import { Select } from "../../../ui/mantine/select";
import { ClientRegistrationFormData } from "../../../../types/client-registration";
import { WmOrgCompanyCategory } from "../../../../api/types/wm";
import {
  ACCOUNT_NUMBER_DIGITS,
  FieldErrors,
  FormDateInput,
  SectionHeading,
} from "../ui";
import { clampToDigits } from "../identifier-field";
import { gray } from "../../../ui/tokens";

interface Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
  /** Inline errors from Continue, keyed by field. */
  errors?: FieldErrors;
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
  errors,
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-gray-200 bg-white p-5">
          {/* Company name spans full width */}
          <TextInput
            className="sm:col-span-2"
            label="Registered company name"
            withAsterisk
            placeholder="e.g. Dealcraft Partners Ltd"
            value={formData.companyName || ""}
            onChange={(e) => handleChange("companyName", e.target.value)}
            error={errors?.companyName}
          />

          <TextInput
            label="RC number"
            withAsterisk
            placeholder="e.g. RC123456"
            value={formData.rcNumber || ""}
            onChange={(e) => handleChange("rcNumber", e.target.value)}
            error={errors?.rcNumber}
          />

          <Select
            label="Company category"
            withAsterisk
            data={CATEGORY_OPTIONS}
            placeholder="Pick category"
            value={formData.companyCategory ?? ""}
            onChange={(v) =>
              handleChange(
                "companyCategory",
                (v as WmOrgCompanyCategory) || undefined
              )
            }
            error={errors?.companyCategory}
          />

          {/* Conditional "other" detail */}
          {isOther && (
            <TextInput
              className="sm:col-span-2"
              label="If Other, provide detail"
              withAsterisk
              placeholder="Describe the company type"
              value={formData.companyCategoryOther || ""}
              onChange={(e) =>
                handleChange("companyCategoryOther", e.target.value)
              }
              error={errors?.companyCategoryOther}
            />
          )}

          <FormDateInput
            label="Date of incorporation"
            leftSection={<Calendar size={16} color={gray[500]} />}
            value={formData.dateOfIncorporation ?? null}
            onChange={(v) =>
              handleChange("dateOfIncorporation", v ?? undefined)
            }
          />

          <TextInput
            label="TIN"
            placeholder="e.g. TIN789012"
            value={formData.tin || ""}
            onChange={(e) => handleChange("tin", e.target.value)}
          />

          <TextInput
            label="Nature of business"
            placeholder="e.g. Agricultural trading"
            value={formData.natureOfBusiness || ""}
            onChange={(e) =>
              handleChange("natureOfBusiness", e.target.value)
            }
          />

          <TextInput
            label="Sector / industry"
            placeholder="e.g. Agriculture"
            value={formData.sectorIndustry || ""}
            onChange={(e) => handleChange("sectorIndustry", e.target.value)}
          />

          <TextInput
            className="sm:col-span-2"
            label="Business address"
            placeholder="Street, city, state"
            value={formData.businessAddress || ""}
            onChange={(e) => handleChange("businessAddress", e.target.value)}
          />
        </div>
      </div>

      {/* Bank section */}
      <div className="flex flex-col gap-4">
        <SectionHeading
          icon={Bank}
          title="Bank details"
          subtitle="Company payout account — this is where payments will be made"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-gray-200 bg-white p-5">
          <TextInput
            label="Bank name"
            placeholder="e.g. Guaranty Trust Bank"
            value={formData.bankName || ""}
            onChange={(e) => handleChange("bankName", e.target.value)}
          />

          {/* A 10-digit NUBAN: digits only, capped in the handler so a
              pasted "012 345 6789" keeps all its digits. */}
          <TextInput
            label="Account number"
            placeholder="0123456789"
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

          <TextInput
            className="sm:col-span-2"
            label="Account name"
            placeholder="Should match the registered company name"
            value={formData.accountName || ""}
            onChange={(e) => handleChange("accountName", e.target.value)}
          />
        </div>
      </div>
    </div>
  );
};
