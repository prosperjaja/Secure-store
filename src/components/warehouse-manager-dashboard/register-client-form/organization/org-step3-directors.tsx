"use client";

import { useState } from "react";
import clsx from "clsx";
import { AddCircle, ArrowDown2, ArrowUp2, Calendar, ProfileAdd, Trash, UserOctagon } from "iconsax-reactjs";

import { TextInput } from "../../../ui/mantine/TextInput";
import { Select } from "../../../ui/mantine/select";
import { ClientRegistrationFormData, OrgDirectorFormData } from "../../../../types/client-registration";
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

const makeRef = (): string =>
  `d${Math.floor(Math.random() * 1_000_000_000).toString(36)}`;

const newDirector = (): OrgDirectorFormData => ({ ref: makeRef() });

const directorLabel = (d: OrgDirectorFormData, idx: number): string => {
  const name = [d.firstName, d.lastName].filter(Boolean).join(" ").trim();
  if (name) return name;
  return `Director ${idx + 1}`;
};

export const OrgStep3Directors = ({
  formData,
  onFormDataChange,
}: Props) => {
  const countries = useCountries();
  const countryOptions = (countries.data ?? []).map((c) => ({
    value: c.code,
    label: c.name,
  }));

  const directors = formData.directors ?? [];
  const [expanded, setExpanded] = useState<string | null>(
    directors[0]?.ref ?? null
  );

  const updateAll = (next: OrgDirectorFormData[]) =>
    onFormDataChange({ ...formData, directors: next });

  const handleAdd = () => {
    const fresh = newDirector();
    updateAll([...directors, fresh]);
    setExpanded(fresh.ref);
  };

  const handleRemove = (ref: string) => {
    // Cascade: drop any documents scoped to this director so a stale ref
    // never makes it into the payload.
    const nextDocs = (formData.documents ?? []).filter(
      (doc) => !(doc.scope === "DIRECTOR" && doc.directorRef === ref)
    );
    onFormDataChange({
      ...formData,
      directors: directors.filter((d) => d.ref !== ref),
      documents: nextDocs,
    });
    if (expanded === ref) setExpanded(null);
  };

  const handleField = (
    ref: string,
    field: keyof OrgDirectorFormData,
    value: string | undefined
  ) =>
    updateAll(
      directors.map((d) =>
        d.ref === ref ? { ...d, [field]: value } : d
      )
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <SectionHeading
          icon={UserOctagon}
          title="Directors"
          subtitle="Add every director listed on the CAC Form 2 or 7"
          grad="from-[#9333ea] to-[#c026d3]"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="self-start inline-flex items-center gap-2 px-3.5 h-9 rounded-lg text-sm font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] hover:opacity-95 cursor-pointer shadow-[0_6px_16px_-6px_rgba(74,58,255,0.5)]"
        >
          <AddCircle size={16} color="#fff" variant="Bold" />
          Add director
        </button>
      </div>

      {directors.length === 0 && (
        <button
          type="button"
          onClick={handleAdd}
          className="group rounded-2xl border-2 border-dashed border-[#E0DDFF] bg-[#FBFAFF] p-8 flex flex-col items-center gap-3 hover:border-[#C7C0FF] hover:bg-[#F4F3FF] transition-all cursor-pointer"
        >
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white ring-1 ring-inset ring-[#E0DDFF] text-[#5925DC] shadow-[0_4px_12px_-6px_rgba(89,37,220,0.3)] group-hover:scale-105 transition-transform">
            <ProfileAdd size={22} color="currentColor" variant="Bold" />
          </span>
          <div className="flex flex-col items-center gap-1">
            <span className="text-sm font-semibold text-[#101828]">
              Add the first director
            </span>
            <span className="text-xs text-[#667085]">
              Repeat for every name on the CAC return
            </span>
          </div>
        </button>
      )}

      {directors.map((d, idx) => {
        const open = expanded === d.ref;
        return (
          <div
            key={d.ref}
            className="rounded-2xl border border-gray-100 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden"
          >
            {/* Card header */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-white via-[#FBFAFF] to-[#F4F3FF]/40">
              <button
                type="button"
                onClick={() => setExpanded(open ? null : d.ref)}
                className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#9333ea] to-[#c026d3] text-white shadow-[0_6px_16px_-8px_rgba(147,51,234,0.6)] ring-1 ring-inset ring-white/30 shrink-0">
                  <span className="text-sm font-bold">{idx + 1}</span>
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-[#101828] truncate">
                    {directorLabel(d, idx)}
                  </span>
                  <span className="text-[11px] text-[#667085] truncate">
                    {d.designation || "Director"}
                    {d.idNumber ? ` · ${d.idType ?? "ID"} ${d.idNumber}` : ""}
                  </span>
                </div>
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleRemove(d.ref)}
                  aria-label="Remove director"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer transition-colors"
                >
                  <Trash size={16} color="currentColor" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(open ? null : d.ref)}
                  aria-label={open ? "Collapse" : "Expand"}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#475467] hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  {open ? (
                    <ArrowUp2 size={16} color="currentColor" />
                  ) : (
                    <ArrowDown2 size={16} color="currentColor" />
                  )}
                </button>
              </div>
            </div>

            {/* Card body */}
            <div
              className={clsx(
                "grid transition-all duration-300 ease-out",
                open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      First name
                    </label>
                    <TextInput
                      placeholder="e.g. Jane"
                      value={d.firstName || ""}
                      onChange={(e) =>
                        handleField(d.ref, "firstName", e.target.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      Last name
                    </label>
                    <TextInput
                      placeholder="e.g. Doe"
                      value={d.lastName || ""}
                      onChange={(e) =>
                        handleField(d.ref, "lastName", e.target.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      Other names
                    </label>
                    <TextInput
                      value={d.otherNames || ""}
                      onChange={(e) =>
                        handleField(d.ref, "otherNames", e.target.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      Designation
                    </label>
                    <TextInput
                      placeholder="e.g. Director"
                      value={d.designation || ""}
                      onChange={(e) =>
                        handleField(d.ref, "designation", e.target.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <label className="text-sm font-medium text-[#344054]">
                      Residential address
                    </label>
                    <TextInput
                      value={d.residentialAddress || ""}
                      onChange={(e) =>
                        handleField(d.ref, "residentialAddress", e.target.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      Phone number
                    </label>
                    <TextInput
                      value={d.phoneNumber || ""}
                      onChange={(e) =>
                        handleField(d.ref, "phoneNumber", e.target.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      Email
                    </label>
                    <TextInput
                      value={d.email || ""}
                      onChange={(e) =>
                        handleField(d.ref, "email", e.target.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      Mother&apos;s maiden name
                    </label>
                    <TextInput
                      value={d.mothersMaidenName || ""}
                      onChange={(e) =>
                        handleField(d.ref, "mothersMaidenName", e.target.value)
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
                      value={d.gender || ""}
                      onChange={(v) =>
                        handleField(d.ref, "gender", v ?? undefined)
                      }
                      styles={{ dropdown: { color: "#000" } }}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      Date of birth
                    </label>
                    <FormDateInput
                      leftSection={<Calendar size={16} color="#667085" />}
                      value={d.dateOfBirth ?? null}
                      onChange={(v) =>
                        handleField(d.ref, "dateOfBirth", v ?? undefined)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      Nationality
                    </label>
                    <Select
                      data={countryOptions}
                      placeholder="Pick nationality"
                      value={d.nationality || ""}
                      onChange={(v) =>
                        handleField(d.ref, "nationality", v ?? undefined)
                      }
                      searchable
                      styles={{ dropdown: { color: "#000" } }}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      State of origin
                    </label>
                    <TextInput
                      value={d.stateOfOrigin || ""}
                      onChange={(e) =>
                        handleField(d.ref, "stateOfOrigin", e.target.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      Marital status
                    </label>
                    <Select
                      data={MARITAL_OPTIONS}
                      placeholder="Select status"
                      value={d.maritalStatus || ""}
                      onChange={(v) =>
                        handleField(d.ref, "maritalStatus", v ?? undefined)
                      }
                      styles={{ dropdown: { color: "#000" } }}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      BVN
                    </label>
                    <TextInput
                      placeholder="11-digit BVN"
                      value={d.bvn || ""}
                      onChange={(e) =>
                        handleField(d.ref, "bvn", e.target.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-[#344054]">
                      NIN
                    </label>
                    <TextInput
                      placeholder="11-digit NIN"
                      value={d.nin || ""}
                      onChange={(e) =>
                        handleField(d.ref, "nin", e.target.value)
                      }
                    />
                  </div>

                  {/* ID block */}
                  <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 mt-2 pt-4 border-t border-dashed border-gray-200">
                    <div className="md:col-span-2">
                      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#475467]">
                        Means of identification
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium text-[#344054]">
                        ID type
                      </label>
                      <Select
                        data={ID_TYPE_OPTIONS}
                        placeholder="Select ID type"
                        value={d.idType || ""}
                        onChange={(v) =>
                          handleField(
                            d.ref,
                            "idType",
                            (v as WmOrgIdType) || undefined
                          )
                        }
                        styles={{ dropdown: { color: "#000" } }}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium text-[#344054]">
                        ID number
                      </label>
                      <TextInput
                        value={d.idNumber || ""}
                        onChange={(e) =>
                          handleField(d.ref, "idNumber", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium text-[#344054]">
                        Issue date
                      </label>
                      <FormDateInput
                        leftSection={<Calendar size={16} color="#667085" />}
                        value={d.idIssueDate ?? null}
                        onChange={(v) =>
                          handleField(d.ref, "idIssueDate", v ?? undefined)
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium text-[#344054]">
                        Expiry date
                      </label>
                      <FormDateInput
                        leftSection={<Calendar size={16} color="#667085" />}
                        value={d.idExpiryDate ?? null}
                        onChange={(v) =>
                          handleField(d.ref, "idExpiryDate", v ?? undefined)
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
