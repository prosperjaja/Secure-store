"use client";

import { Calendar, ProfileTick } from "iconsax-reactjs";

import { TextInput } from "../../../ui/mantine/TextInput";
import { Select } from "../../../ui/mantine/select";
import { ClientRegistrationFormData } from "../../../../types/client-registration";
import { WmOrgIdType } from "../../../../api/types/wm";
import { useCountries } from "../../../../hooks/reference/use-countries";
import { SectionHeading, FormDateInput } from "../ui";

interface Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
}

const MARITAL_OPTIONS = [
  { value: "SINGLE", label: "Single" },
  { value: "MARRIED", label: "Married" },
  { value: "DIVORCED", label: "Divorced" },
  { value: "WIDOWED", label: "Widowed" },
];

const GENDER_OPTIONS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
];

const ID_TYPE_OPTIONS: { value: WmOrgIdType; label: string }[] = [
  { value: "NIN", label: "NIN" },
  { value: "INTERNATIONAL_PASSPORT", label: "International Passport" },
  { value: "DRIVERS_LICENSE", label: "Driver's License" },
  { value: "VOTERS_CARD", label: "Voter's Card" },
];

export const OrgStep2Representative = ({
  formData,
  onFormDataChange,
}: Props) => {
  const countries = useCountries();
  const countryOptions = (countries.data ?? []).map((c) => ({
    value: c.code,
    label: c.name,
  }));

  const handleChange = (
    field: keyof ClientRegistrationFormData,
    value: string | undefined
  ) => onFormDataChange({ ...formData, [field]: value });

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        icon={ProfileTick}
        title="Authorised representative"
        subtitle="The person signing on behalf of the company — their login is created from these details"
      />

      {/* Note callout */}
      <div className="rounded-xl border border-[#FEDF89] bg-[#FFFAEB] p-3.5 flex items-start gap-2.5">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#B54708] flex-shrink-0">
          <ProfileTick size={14} color="currentColor" variant="Bold" />
        </span>
        <p className="text-xs text-[#7A2E0E] leading-relaxed">
          The system-issued login email is derived from the representative&apos;s
          first and last name. Use the same name that appears on the CAC Form 2.
        </p>
      </div>

      {/* Identity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            First name
          </label>
          <TextInput
            placeholder="e.g. John"
            value={formData.firstName || ""}
            onChange={(e) => handleChange("firstName", e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Last name
          </label>
          <TextInput
            placeholder="e.g. Doe"
            value={formData.lastName || ""}
            onChange={(e) => handleChange("lastName", e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Other names
          </label>
          <TextInput
            placeholder="Middle name(s)"
            value={formData.otherNames || ""}
            onChange={(e) => handleChange("otherNames", e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Designation
          </label>
          <TextInput
            placeholder="e.g. CEO"
            value={formData.representativeDesignation || ""}
            onChange={(e) =>
              handleChange("representativeDesignation", e.target.value)
            }
          />
        </div>

        <div className="flex flex-col gap-2 md:col-span-2">
          <label className="text-sm font-medium text-[#344054]">
            Residential address
          </label>
          <TextInput
            placeholder="Street, city, state"
            value={formData.residentialAddress || ""}
            onChange={(e) =>
              handleChange("residentialAddress", e.target.value)
            }
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Phone number
          </label>
          <TextInput
            placeholder="+234 800 000 0000"
            value={formData.phoneNumber || ""}
            onChange={(e) => handleChange("phoneNumber", e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Email address
          </label>
          <TextInput
            placeholder="rep@company.com"
            value={formData.email || ""}
            onChange={(e) => handleChange("email", e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Mother&apos;s maiden name
          </label>
          <TextInput
            placeholder="Maiden name"
            value={formData.mothersMaidenName || ""}
            onChange={(e) =>
              handleChange("mothersMaidenName", e.target.value)
            }
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Gender
          </label>
          <Select
            data={GENDER_OPTIONS}
            placeholder="Select gender"
            value={formData.gender || ""}
            onChange={(v) => handleChange("gender", v ?? undefined)}
            styles={{ dropdown: { color: "#000" } }}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Date of birth
          </label>
          <FormDateInput
            leftSection={<Calendar size={16} color="#667085" />}
            value={formData.dateOfBirth ?? null}
            onChange={(v) => handleChange("dateOfBirth", v ?? undefined)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Nationality
          </label>
          <Select
            data={countryOptions}
            placeholder="Pick nationality"
            value={formData.nationality || ""}
            onChange={(v) => handleChange("nationality", v ?? undefined)}
            searchable
            styles={{ dropdown: { color: "#000" } }}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            State of origin
          </label>
          <TextInput
            placeholder="e.g. Lagos"
            value={formData.stateOfOrigin || ""}
            onChange={(e) => handleChange("stateOfOrigin", e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Marital status
          </label>
          <Select
            data={MARITAL_OPTIONS}
            placeholder="Select status"
            value={formData.maritalStatus || ""}
            onChange={(v) => handleChange("maritalStatus", v ?? undefined)}
            styles={{ dropdown: { color: "#000" } }}
          />
        </div>
      </div>

      {/* ID details */}
      <div className="flex flex-col gap-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#475467]">
          Means of identification
        </span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              ID type
            </label>
            <Select
              data={ID_TYPE_OPTIONS}
              placeholder="Select ID type"
              value={formData.idType || ""}
              onChange={(v) =>
                handleChange("idType", (v as WmOrgIdType) || undefined)
              }
              styles={{ dropdown: { color: "#000" } }}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              ID number
            </label>
            <TextInput
              placeholder="e.g. 12345678901"
              value={formData.idNumber || ""}
              onChange={(e) => handleChange("idNumber", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Issue date
            </label>
            <FormDateInput
              leftSection={<Calendar size={16} color="#667085" />}
              value={formData.idIssueDate ?? null}
              onChange={(v) => handleChange("idIssueDate", v ?? undefined)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Expiry date
            </label>
            <FormDateInput
              leftSection={<Calendar size={16} color="#667085" />}
              value={formData.idExpiryDate ?? null}
              onChange={(v) => handleChange("idExpiryDate", v ?? undefined)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
