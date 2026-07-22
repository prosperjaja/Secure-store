"use client";

import { MultiSelect } from "@mantine/core";
import { UserSquare } from "iconsax-reactjs";

import { TextInput } from "../../ui/mantine/TextInput";
import { Select } from "../../ui/mantine/select";
import { ClientRegistrationFormData } from "../../../types/client-registration";
import { useCountries } from "../../../hooks/reference/use-countries";
import { SectionHeading, FormDateInput } from "./ui";
import { ClientFileField } from "./client-file-field";
import { IdentifierField, IdentifierFieldErrors } from "./identifier-field";
import { IdentifierPreflightBanner } from "./identifier-preflight-banner";
import {
  IdentifierKind,
  IdentifierPreflight,
} from "../../../hooks/wm/use-identifier-preflight";

interface Step1Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
  /** Focus-commodity options sourced from the manager's warehouses. */
  commodityOptions?: { value: string; label: string }[];
  /**
   * Field-level error hints keyed by the form field name. The parent
   * form maps a `NIN_ALREADY_IN_USE` / `BVN_ALREADY_IN_USE` 409 into
   * a per-field entry with the human message and (when available) the
   * `existingClientCode` so the input can render a red hint + a nudge
   * to switch to the attach-existing-client flow.
   */
  fieldErrors?: IdentifierFieldErrors;
  /**
   * Fires when the user clicks the "Attach existing instead" link inside
   * a 409 hint. Receives the current identifier value so the attach panel
   * can prefill.
   */
  onSwitchToAttach?: (identifier: string) => void;
  /** Live NIN/BVN duplicate-check result rendered under the identifier card. */
  preflight?: IdentifierPreflight | null;
  onPreflightAttach?: (identifier: string, kind: IdentifierKind) => void;
  onPreflightViewProfile?: (clientId: string) => void;
}

export const Step1PersonalInformation = ({
  formData,
  onFormDataChange,
  commodityOptions,
  fieldErrors,
  onSwitchToAttach,
  preflight,
  onPreflightAttach,
  onPreflightViewProfile,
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

      {/*
        Nigerian financial-tier identifiers. Rendered as their own card so
        the security-sensitive fields don't get lost in the general
        personal-info grid. Both are optional at draft time; the BE
        enforces uniqueness per tenant and the format at persist time.
      */}
      <div className="flex flex-col gap-4 bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-[#101828]">
              Financial-tier identifiers
            </span>
            <span className="text-xs text-[#667085]">
              NIN and BVN are optional but recommended — they let the same
              client be attached across warehouses without re-registration.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <IdentifierField
            label="NIN"
            value={formData.nin ?? ""}
            error={fieldErrors?.nin}
            onSwitchToAttach={onSwitchToAttach}
            onChange={(next) => handleChange("nin", next)}
          />
          <IdentifierField
            label="BVN"
            value={formData.bvn ?? ""}
            error={fieldErrors?.bvn}
            onSwitchToAttach={onSwitchToAttach}
            onChange={(next) => handleChange("bvn", next)}
          />
        </div>

        {onPreflightAttach && onPreflightViewProfile ? (
          <IdentifierPreflightBanner
            state={preflight ?? null}
            onAttach={onPreflightAttach}
            onViewProfile={onPreflightViewProfile}
          />
        ) : null}
      </div>

      {/* Upload Profile Picture — image-only kind (5 MB, JPG/PNG/WebP). */}
      <ClientFileField
        label="Upload profile picture"
        kind="PROFILE_PHOTO"
        emptyHint="Click to upload or drag and drop a photo"
        value={formData.profilePhotoUrl ?? ""}
        onChange={(url) => handleChange("profilePhotoUrl", url)}
      />

      {/* Upload ID Document — image or PDF (10 MB). */}
      <ClientFileField
        label="Upload ID Document (Optional)"
        kind="ID_DOCUMENT"
        emptyHint="Choose file or drag and drop the depositor's ID"
        value={formData.idDocumentUrl ?? ""}
        onChange={(url) => handleChange("idDocumentUrl", url)}
      />
    </div>
  );
};

