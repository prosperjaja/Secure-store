"use client";

import { Personalcard } from "iconsax-reactjs";

import { TextInput } from "../../ui/mantine/TextInput";
import { Textarea } from "../../ui/mantine/textarea";
import { Select } from "../../ui/mantine/select";
import { ClientRegistrationFormData } from "../../../types/client-registration";
import { WM_CLIENT_TYPE_OPTIONS } from "../../../api/types/wm";
import { SectionHeading } from "./ui";

interface Step4Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
}

export const Step4AccountLinking = ({
  formData,
  onFormDataChange,
}: Step4Props) => {
  const handleChange = (
    field: keyof ClientRegistrationFormData,
    value: string | null
  ) => {
    onFormDataChange({
      ...formData,
      [field]: value ?? undefined,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        icon={Personalcard}
        title="Account linking"
        subtitle="Classify the client and add a brief profile"
        grad="from-[#F04438] to-[#FB6C5F]"
      />

      <div className="flex flex-col gap-4 bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        {/* Client Type */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Client type
          </label>
          <Select
            placeholder="Select client type"
            value={formData.type || ""}
            onChange={(value) => handleChange("type", value)}
            data={WM_CLIENT_TYPE_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
            }))}
            styles={{
              dropdown: { color: "#000" },
            }}
          />
        </div>

        {/* Occupation */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Occupation
          </label>
          <TextInput
            placeholder="Enter Occupation here"
            value={formData.occupation || ""}
            onChange={(e) => handleChange("occupation", e.target.value)}
          />
        </div>

        {/* Brief Description */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Brief Description
          </label>
          <Textarea
            placeholder="Write a brief discussion here"
            rows={5}
            value={formData.description || ""}
            onChange={(e) => handleChange("description", e.target.value)}
          />
        </div>
      </div>
    </div>
  );
};
