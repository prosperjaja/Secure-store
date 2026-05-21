"use client";

import { MultiSelect } from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { DocumentUpload, UserSquare } from "iconsax-reactjs";

import { TextInput } from "../../ui/mantine/TextInput";
import { Select } from "../../ui/mantine/select";
import { ClientRegistrationFormData } from "../../../types/client-registration";
import { useCountries } from "../../../hooks/reference/use-countries";
import { SectionHeading, FormDateInput } from "./ui";

interface Step1Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
  /** Focus-commodity options sourced from the manager's warehouses. */
  commodityOptions?: { value: string; label: string }[];
}

export const Step1PersonalInformation = ({
  formData,
  onFormDataChange,
  commodityOptions,
}: Step1Props) => {
  const countries = useCountries();

  const handleChange = (
    field: keyof ClientRegistrationFormData,
    value: string | File | string[] | null
  ) => {
    onFormDataChange({
      ...formData,
      [field]: value ?? undefined,
    });
  };

  const countryOptions = (countries.data ?? []).map((c) => ({
    value: c.code,
    label: c.name,
  }));

  const selectedCommodityIds = formData.focusCommodityIds ?? [];

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        icon={UserSquare}
        title="Personal information"
        subtitle="Basic details about the depositor"
      />

      <div className="grid grid-cols-2 gap-4 bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        {/* First Name */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            First Name
          </label>
          <TextInput
            placeholder="Enter full name"
            value={formData.firstName || ""}
            onChange={(e) => handleChange("firstName", e.target.value)}
          />
        </div>

        {/* Last Name */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Last Name
          </label>
          <TextInput
            placeholder="Enter full name"
            value={formData.lastName || ""}
            onChange={(e) => handleChange("lastName", e.target.value)}
          />
        </div>

        {/* Gender */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">Gender</label>
          <Select
            placeholder="Select gender here"
            value={formData.gender || ""}
            onChange={(value) => handleChange("gender", value)}
            data={[
              { value: "male", label: "Male" },
              { value: "female", label: "Female" },
              { value: "other", label: "Other" },
            ]}
            styles={{
              dropdown: { color: "#000" },
            }}
          />
        </div>

        {/* Nationality — sourced from /reference/countries */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Nationality
          </label>
          <Select
            placeholder={
              countries.isLoading
                ? "Loading countries…"
                : "Select your country here"
            }
            value={formData.nationality || ""}
            onChange={(value) => handleChange("nationality", value)}
            data={countryOptions}
            searchable
            disabled={countries.isLoading}
            nothingFoundMessage={
              countries.isError ? "Couldn't load countries" : "No matches"
            }
            styles={{
              dropdown: { color: "#000" },
            }}
          />
        </div>

        {/* Date of Birth */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Date of Birth
          </label>
          <FormDateInput
            value={formData.dateOfBirth || null}
            onChange={(value) => handleChange("dateOfBirth", value)}
            maxDate={new Date()}
          />
        </div>

        {/* Focus Commodities — multi-select */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Focus commodities
          </label>
          <MultiSelect
            placeholder={
              commodityOptions && commodityOptions.length === 0
                ? "No commodities on your warehouses"
                : "Select one or more commodities"
            }
            value={selectedCommodityIds}
            onChange={(values) => handleChange("focusCommodityIds", values)}
            data={commodityOptions ?? []}
            searchable
            clearable
            hidePickedOptions
            disabled={!commodityOptions || commodityOptions.length === 0}
            classNames={{
              input: "!min-h-11 !rounded-lg !border-[#D0D5DD]",
            }}
            styles={{
              dropdown: { color: "#000" },
            }}
          />
          <span className="text-[11px] text-[#98A2B3]">
            Pick every commodity this depositor will be active in.
          </span>
        </div>
      </div>

      {/* Upload Profile Picture */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-[#344054]">
          Upload profile picture
        </label>
        <Dropzone
          onDrop={(files) => handleChange("profilePicture", files[0])}
          maxSize={5 * 1024 * 1024}
          accept={["image/jpeg", "image/png", "application/pdf"]}
          className="border-2 border-dashed border-[#E5E7EB] rounded-lg p-8 cursor-pointer"
        >
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="w-12 h-12 rounded-full bg-[#F5F3FF] flex items-center justify-center">
              <DocumentUpload size={24} color="#4F46E5" />
            </div>
            <p className="text-sm text-[#667085]">
              Click to upload or drag and drop here
            </p>
          </div>
        </Dropzone>
        <p className="text-xs text-[#667085]">
          Accepted format: JPG, PNG, PDF (Max 5MB)
        </p>
      </div>

      {/* Upload ID Document */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-[#344054]">
          Upload ID Document (Optional)
        </label>
        <Dropzone
          onDrop={(files) => handleChange("idDocument", files[0])}
          maxSize={5 * 1024 * 1024}
          accept={["image/jpeg", "image/png", "application/pdf"]}
          className="border-2 border-dashed border-[#E5E7EB] rounded-lg p-8 cursor-pointer"
        >
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="w-12 h-12 rounded-full bg-[#F5F3FF] flex items-center justify-center">
              <DocumentUpload size={24} color="#4F46E5" />
            </div>
            <p className="text-sm text-[#667085]">
              Choose file or drag and drop files
            </p>
          </div>
        </Dropzone>
        <p className="text-xs text-[#667085]">
          Accepted format: JPG, PNG, PDF (Max 5MB)
        </p>
      </div>
    </div>
  );
};
