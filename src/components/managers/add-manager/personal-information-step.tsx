"use client";

import { TextInput, Select, Textarea } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { Calendar, Sms, User } from "iconsax-reactjs";

import { ManagerGender } from "../../../api/types/managers";
import { ProfilePhotoDropzone } from "./profile-photo-dropzone";

export type PersonalInfoFormData = {
  firstName: string;
  middleName: string;
  lastName: string;
  gender: ManagerGender | "";
  dateOfBirth: Date | null;
  residentialAddress: string;
  phoneNumber: string;
  contactEmail: string;
  employmentDate: Date | null;
  profilePhotoUrl: string;
};

export type PersonalInfoErrors = Partial<
  Record<keyof PersonalInfoFormData, string>
>;

type Props = {
  formData: PersonalInfoFormData;
  errors?: PersonalInfoErrors;
  onFormDataChange: (data: PersonalInfoFormData) => void;
  /** True when in edit mode, used to relax employment date defaulting etc. */
  isEdit?: boolean;
};

const genderOptions: { value: ManagerGender; label: string }[] = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
];

const inputClasses = {
  label: "text-[12px] font-semibold text-[#344054] mb-1",
  input:
    "!h-11 !rounded-lg border-[#E5E7EB] bg-white !text-[#101828] focus:!border-[#A5B4FC]",
};

export const PersonalInformationStep = ({
  formData,
  errors,
  onFormDataChange,
}: Props) => {
  const handleInputChange = <K extends keyof PersonalInfoFormData>(
    field: K,
    value: PersonalInfoFormData[K]
  ) => {
    onFormDataChange({ ...formData, [field]: value });
  };

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      {/* Section: Identity */}
      <SectionCard
        icon={<User size={16} color="#5925DC" variant="Bold" />}
        title="Identity"
        hint="Legal name on file"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextInput
            label="First name"
            withAsterisk
            placeholder="e.g. Amina"
            value={formData.firstName}
            error={errors?.firstName}
            onChange={(e) => handleInputChange("firstName", e.target.value)}
            classNames={inputClasses}
          />
          <TextInput
            label="Middle name"
            placeholder="Optional"
            value={formData.middleName}
            onChange={(e) => handleInputChange("middleName", e.target.value)}
            classNames={inputClasses}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextInput
            label="Last name"
            withAsterisk
            placeholder="e.g. Bello"
            value={formData.lastName}
            error={errors?.lastName}
            onChange={(e) => handleInputChange("lastName", e.target.value)}
            classNames={inputClasses}
          />
          <Select
            label="Gender"
            placeholder="Select gender"
            value={formData.gender || null}
            onChange={(value) =>
              handleInputChange("gender", (value ?? "") as ManagerGender | "")
            }
            data={genderOptions}
            classNames={inputClasses}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DateInput
            label="Date of birth"
            placeholder="YYYY-MM-DD"
            value={formData.dateOfBirth}
            onChange={(value) =>
              handleInputChange(
                "dateOfBirth",
                value ? new Date(value as unknown as string) : null
              )
            }
            valueFormat="YYYY-MM-DD"
            rightSection={<Calendar size={16} color="#667085" />}
            classNames={inputClasses}
          />
          <DateInput
            label="Date of employment"
            placeholder="YYYY-MM-DD"
            value={formData.employmentDate}
            onChange={(value) =>
              handleInputChange(
                "employmentDate",
                value ? new Date(value as unknown as string) : null
              )
            }
            valueFormat="YYYY-MM-DD"
            rightSection={<Calendar size={16} color="#667085" />}
            classNames={inputClasses}
          />
        </div>
      </SectionCard>

      {/* Section: Contact */}
      <SectionCard
        icon={<Sms size={16} color="#175CD3" variant="Bold" />}
        title="Contact"
        hint="How to reach this manager"
        tone="blue"
      >
        <TextInput
          label="Phone number"
          withAsterisk
          placeholder="+2348012345678"
          value={formData.phoneNumber}
          error={errors?.phoneNumber}
          onChange={(e) => handleInputChange("phoneNumber", e.target.value)}
          classNames={inputClasses}
        />
        <TextInput
          label="Contact email"
          withAsterisk
          type="email"
          placeholder="manager@example.com"
          value={formData.contactEmail}
          error={errors?.contactEmail}
          onChange={(e) => handleInputChange("contactEmail", e.target.value)}
          classNames={inputClasses}
          description="The login email is auto-generated — this is for personal contact only."
        />

        <Textarea
          label="Residential address"
          placeholder="Street, city, state"
          value={formData.residentialAddress}
          onChange={(e) =>
            handleInputChange("residentialAddress", e.target.value)
          }
          autosize
          minRows={2}
          maxRows={4}
          classNames={{
            label: inputClasses.label,
            input: "!rounded-lg border-[#E5E7EB] bg-white !text-[#101828]",
          }}
        />

        <ProfilePhotoDropzone
          value={formData.profilePhotoUrl}
          onChange={(v) => handleInputChange("profilePhotoUrl", v)}
        />
      </SectionCard>
    </div>
  );
};

const TONE_STYLES = {
  indigo: {
    iconBg: "bg-[#F4F3FF]",
    accent: "ring-[#E0DDFF]",
  },
  blue: {
    iconBg: "bg-[#EFF8FF]",
    accent: "ring-[#B2DDFF]",
  },
} as const;

const SectionCard = ({
  icon,
  title,
  hint,
  tone = "indigo",
  children,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
  tone?: keyof typeof TONE_STYLES;
  children: React.ReactNode;
}) => {
  const t = TONE_STYLES[tone];
  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
      <header className="flex items-center gap-2.5 px-5 py-3.5 border-b border-gray-100 bg-gradient-to-r from-[#FBFAFF] via-white to-[#FBFAFF]">
        <span
          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg ${t.iconBg} ring-1 ring-inset ${t.accent}`}
        >
          {icon}
        </span>
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-semibold text-[#101828]">{title}</span>
          {hint && <span className="text-[11px] text-[#667085]">{hint}</span>}
        </div>
      </header>
      <div className="p-5 flex flex-col gap-4">{children}</div>
    </section>
  );
};
