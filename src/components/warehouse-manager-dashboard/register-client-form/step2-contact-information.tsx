"use client";

import { useEffect, useMemo } from "react";
import { Call, InfoCircle } from "iconsax-reactjs";

import { TextInput } from "../../ui/mantine/TextInput";
import { Select } from "../../ui/mantine/select";
import { ClientRegistrationFormData } from "../../../types/client-registration";
import { useNigerianStates } from "../../../hooks/reference/use-nigerian-states";
import { useLgas } from "../../../hooks/reference/use-lgas";
import { SectionHeading } from "./ui";

interface Step2Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
  /**
   * BE-generated login alias (e.g. `firstname.lastname@securestore.com`).
   * Surfaced as a read-only hint under the editable Email Address field
   * so the WM understands the difference between the client's real inbox
   * (editable) and their login username (auto-generated, immutable).
   * Empty/undefined hides the hint entirely (create flow).
   */
  loginAlias?: string | null;
}

export const Step2ContactInformation = ({
  formData,
  onFormDataChange,
  loginAlias,
}: Step2Props) => {
  const states = useNigerianStates();
  const lgas = useLgas(formData.stateOfOrigin);

  const handleChange = (
    field: keyof ClientRegistrationFormData,
    value: string | null
  ) => {
    onFormDataChange({
      ...formData,
      [field]: value ?? undefined,
    });
  };

  // When the state changes, clear a stale LGA so the user always picks a
  // valid LGA for the currently-selected state.
  useEffect(() => {
    if (!formData.lga) return;
    const list = lgas.data?.data ?? [];
    if (list.length > 0 && !list.includes(formData.lga)) {
      onFormDataChange({ ...formData, lga: undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.stateOfOrigin, lgas.data]);

  const stateOptions = useMemo(
    () =>
      (states.data ?? []).map((s) => ({
        value: s.name,
        label: s.name,
      })),
    [states.data]
  );

  const lgaOptions = useMemo(
    () => (lgas.data?.data ?? []).map((name) => ({ value: name, label: name })),
    [lgas.data]
  );

  const lgaProvenanceNote = lgas.data?.provenance?.note;
  const noLgasForState =
    Boolean(formData.stateOfOrigin) &&
    !lgas.isLoading &&
    lgaOptions.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        icon={Call}
        title="Contact information"
        subtitle="How can we reach the depositor?"
        grad="from-[#12B76A] to-[#3CCB7F]"
      />

      <div className="grid grid-cols-2 gap-4 bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        {/* Phone Number — digits-only, optional leading + for the dial code */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Phone Number
          </label>
          <TextInput
            placeholder="+234"
            value={formData.phoneNumber || ""}
            onChange={(e) => {
              const raw = e.target.value;
              // Allow a single leading "+" then digits only; reject everything else.
              const hasPlus = raw.startsWith("+");
              const digits = raw.replace(/\D/g, "");
              handleChange("phoneNumber", hasPlus ? `+${digits}` : digits);
            }}
            inputMode="tel"
            type="tel"
            maxLength={16}
          />
        </div>

        {/* Email Address — the client's real inbox (BE field: contactEmail).
            Distinct from the @securestore.com login alias the BE generates,
            which is shown below as a read-only hint in edit mode. */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Email Address
          </label>
          <TextInput
            placeholder="Johndoe@gmail.com"
            type="email"
            value={formData.email || ""}
            onChange={(e) => handleChange("email", e.target.value)}
          />
          {loginAlias && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[#667085]">
              <InfoCircle size={12} color="#667085" variant="Bold" />
              Login username:{" "}
              <span className="font-mono text-[#475467]">{loginAlias}</span>
              &nbsp;· auto-generated, cannot be changed
            </span>
          )}
        </div>

        {/* State of Origin — sourced from /reference/nigerian-states */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            State of origin
          </label>
          <Select
            placeholder={
              states.isLoading ? "Loading states…" : "Select state here"
            }
            value={formData.stateOfOrigin || ""}
            onChange={(value) => handleChange("stateOfOrigin", value)}
            data={stateOptions}
            searchable
            disabled={states.isLoading}
            nothingFoundMessage={
              states.isError ? "Couldn't load states" : "No matches"
            }
            styles={{
              dropdown: { color: "#000" },
            }}
          />
        </div>

        {/* Local Government Area — cascaded by state */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Local Government Area
          </label>
          <Select
            placeholder={
              !formData.stateOfOrigin
                ? "Pick a state first"
                : lgas.isLoading
                ? "Loading LGAs…"
                : noLgasForState
                ? "No LGAs available for this state"
                : "Select LGA here"
            }
            value={formData.lga || ""}
            onChange={(value) => handleChange("lga", value)}
            data={lgaOptions}
            searchable
            disabled={!formData.stateOfOrigin || lgas.isLoading || noLgasForState}
            nothingFoundMessage={
              lgas.isError ? "Couldn't load LGAs" : "No matches"
            }
            styles={{
              dropdown: { color: "#000" },
            }}
          />
          {noLgasForState && lgaProvenanceNote && (
            <span className="inline-flex items-start gap-1 text-[11px] text-[#B54708]">
              <InfoCircle size={12} color="#B54708" variant="Bold" />
              {lgaProvenanceNote}
            </span>
          )}
        </div>

        {/* Residential Address */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Residential Address
          </label>
          <TextInput
            placeholder="Enter address here"
            value={formData.residentialAddress || ""}
            onChange={(e) => handleChange("residentialAddress", e.target.value)}
          />
        </div>

        {/* National ID / BVN */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            National ID / BVN (Optional)
          </label>
          <TextInput
            placeholder="Enter ID Number"
            value={formData.nationalId || ""}
            onChange={(e) => handleChange("nationalId", e.target.value)}
          />
        </div>
      </div>
    </div>
  );
};
