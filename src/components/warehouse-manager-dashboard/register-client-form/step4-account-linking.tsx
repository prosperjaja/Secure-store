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
        grad="from-danger-500 to-danger-400"
      />

      <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5">
        {/* Client Type */}
        <Select
          label="Client type"
          placeholder="Select client type"
          value={formData.type || ""}
          onChange={(value) => handleChange("type", value)}
          data={WM_CLIENT_TYPE_OPTIONS.map((o) => ({
            value: o.value,
            label: o.label,
          }))}
        />

        {/* Occupation */}
        <TextInput
          label="Occupation"
          placeholder="Enter Occupation here"
          value={formData.occupation || ""}
          onChange={(e) => handleChange("occupation", e.target.value)}
        />

        {/* Brief Description */}
        <Textarea
          label="Brief description"
          placeholder="Write a brief discussion here"
          rows={5}
          value={formData.description || ""}
          onChange={(e) => handleChange("description", e.target.value)}
        />
      </div>
    </div>
  );
};
