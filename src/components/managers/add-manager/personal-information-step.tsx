"use client";

import { TextInput, Select, Textarea } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { Calendar } from "iconsax-reactjs";

import { ManagerGender } from "../../../api/types/managers";
import { FormSection } from "../../financier-management/parts";
import fieldStyles from "../../ui/mantine/TextInput/text-input.module.css";
import { gray } from "../../ui/tokens";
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
    <div className="flex flex-col gap-8">
      <FormSection title="Identity" description="Legal name on file">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextInput
            label="First name"
            withAsterisk
            placeholder="e.g. Amina"
            value={formData.firstName}
            error={errors?.firstName}
            onChange={(e) => handleInputChange("firstName", e.target.value)}
          />
          <TextInput
            label="Middle name"
            placeholder="Optional"
            value={formData.middleName}
            onChange={(e) => handleInputChange("middleName", e.target.value)}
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
          />
          <Select
            label="Gender"
            placeholder="Select gender"
            value={formData.gender || null}
            onChange={(value) =>
              handleInputChange("gender", (value ?? "") as ManagerGender | "")
            }
            data={genderOptions}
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
            rightSection={<Calendar size={16} color={gray[400]} />}
            classNames={fieldStyles}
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
            rightSection={<Calendar size={16} color={gray[400]} />}
            classNames={fieldStyles}
          />
        </div>
      </FormSection>

      <FormSection title="Contact" description="How to reach this manager">
        <TextInput
          label="Phone number"
          withAsterisk
          placeholder="+2348012345678"
          value={formData.phoneNumber}
          error={errors?.phoneNumber}
          onChange={(e) => handleInputChange("phoneNumber", e.target.value)}
        />
        <TextInput
          label="Contact email"
          withAsterisk
          type="email"
          placeholder="manager@example.com"
          value={formData.contactEmail}
          error={errors?.contactEmail}
          onChange={(e) => handleInputChange("contactEmail", e.target.value)}
          description="The login email is generated automatically. The link to set their password goes here."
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
        />

        <ProfilePhotoDropzone
          value={formData.profilePhotoUrl}
          onChange={(v) => handleInputChange("profilePhotoUrl", v)}
        />
      </FormSection>
    </div>
  );
};
