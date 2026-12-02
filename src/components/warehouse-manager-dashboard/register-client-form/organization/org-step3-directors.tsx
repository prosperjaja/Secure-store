"use client";

import { useId, useState } from "react";
import clsx from "clsx";
import { AddCircle, ArrowDown2, ArrowUp2, Calendar, ProfileAdd, Trash, UserOctagon, Warning2 } from "iconsax-reactjs";

import { TextInput } from "../../../ui/mantine/TextInput";
import { Select } from "../../../ui/mantine/select";
import { ClientRegistrationFormData, OrgDirectorFormData } from "../../../../types/client-registration";
import { WmOrgIdType } from "../../../../api/types/wm";
import { useCountries } from "../../../../hooks/reference/use-countries";
import { SectionHeading, FormDateInput, FieldErrors } from "../ui";
import { gray, semantic } from "../../../ui/tokens";

interface Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
  /**
   * Inline errors from Continue: `directors` when there are none, and a
   * director's own under {@link directorErrorKey}.
   */
  errors?: FieldErrors;
  /** Bumped by each Continue that finds errors: opens the directors with one. */
  revealKey?: number;
}

/** Error key for one director's field: `directors.<ref>.<field>`. */
export const directorErrorKey = (
  ref: string,
  field: keyof OrgDirectorFormData
) => `directors.${ref}.${field}`;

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
  errors,
  revealKey = 0,
}: Props) => {
  const countries = useCountries();
  const countryOptions = (countries.data ?? []).map((c) => ({
    value: c.code,
    label: c.name,
  }));

  const directors = formData.directors ?? [];
  const errorOf = (ref: string, field: keyof OrgDirectorFormData) =>
    errors?.[directorErrorKey(ref, field)];
  const withErrors = () =>
    directors
      .filter((d) =>
        Object.keys(errors ?? {}).some((key) =>
          key.startsWith(`directors.${d.ref}.`)
        )
      )
      .map((d) => d.ref);
  const noDirectorsError = errors?.directors;
  const noDirectorsErrorId = useId();

  // Open cards: one at a time as the WM clicks, but a Continue with errors
  // opens every director that has one, so each error shows on its field.
  const [expanded, setExpanded] = useState<string[]>(() => {
    const flagged = withErrors();
    if (flagged.length > 0) return flagged;
    return directors[0] ? [directors[0].ref] : [];
  });
  const [revealed, setRevealed] = useState(revealKey);
  if (revealKey !== revealed) {
    setRevealed(revealKey);
    const closed = withErrors().filter((ref) => !expanded.includes(ref));
    if (closed.length > 0) setExpanded([...expanded, ...closed]);
  }
  const toggle = (ref: string, open: boolean) =>
    setExpanded(open ? expanded.filter((r) => r !== ref) : [ref]);

  const updateAll = (next: OrgDirectorFormData[]) =>
    onFormDataChange({ ...formData, directors: next });

  const handleAdd = () => {
    const fresh = newDirector();
    updateAll([...directors, fresh]);
    setExpanded([fresh.ref]);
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
    setExpanded(expanded.filter((r) => r !== ref));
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
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex h-9 items-center gap-2 self-start rounded-lg border border-gray-200 bg-white px-3.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <AddCircle size={16} color={gray[600]} />
          Add director
        </button>
      </div>

      {directors.length === 0 && (
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleAdd}
            // Lets Continue take focus here when there's no director yet.
            data-invalid={noDirectorsError ? "true" : undefined}
            aria-describedby={noDirectorsError ? noDirectorsErrorId : undefined}
            className={clsx(
              "flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 transition-colors",
              noDirectorsError
                ? "border-danger-200 bg-danger-50/40 hover:bg-danger-50"
                : "border-gray-300 bg-gray-50 hover:border-brand-300 hover:bg-brand-25"
            )}
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white text-brand-700">
              <ProfileAdd size={18} color="currentColor" />
            </span>
            <div className="flex flex-col items-center gap-1">
              <span className="text-sm font-semibold text-gray-900">
                Add the first director
              </span>
              <span className="text-xs text-gray-500">
                Repeat for every name on the CAC return
              </span>
            </div>
          </button>
          {noDirectorsError && (
            <span
              id={noDirectorsErrorId}
              className="inline-flex items-center gap-1.5 text-xs text-danger-700"
            >
              <Warning2 size={11} color={semantic.danger[700]} variant="Bold" />
              {noDirectorsError}
            </span>
          )}
        </div>
      )}

      {directors.map((d, idx) => {
        const open = expanded.includes(d.ref);
        return (
          <div
            key={d.ref}
            className="overflow-hidden rounded-xl border border-gray-200 bg-white"
          >
            {/* Card header */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-gray-100 bg-gray-50">
              <button
                type="button"
                onClick={() => toggle(d.ref, open)}
                className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                  <span className="text-xs font-semibold tabular-nums">{idx + 1}</span>
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-gray-900 truncate">
                    {directorLabel(d, idx)}
                  </span>
                  <span className="text-xs text-gray-500 truncate">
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
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-danger-700 hover:bg-danger-50 cursor-pointer transition-colors"
                >
                  <Trash size={16} color="currentColor" />
                </button>
                <button
                  type="button"
                  onClick={() => toggle(d.ref, open)}
                  aria-label={open ? "Collapse" : "Expand"}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-gray-600 hover:bg-gray-50 cursor-pointer transition-colors"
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
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="First name"
                    withAsterisk
                    placeholder="e.g. Jane"
                    value={d.firstName || ""}
                    onChange={(e) =>
                      handleField(d.ref, "firstName", e.target.value)
                    }
                    error={errorOf(d.ref, "firstName")}
                  />
                  <TextInput
                    label="Last name"
                    withAsterisk
                    placeholder="e.g. Doe"
                    value={d.lastName || ""}
                    onChange={(e) =>
                      handleField(d.ref, "lastName", e.target.value)
                    }
                    error={errorOf(d.ref, "lastName")}
                  />
                  <TextInput
                    label="Other names"
                    value={d.otherNames || ""}
                    onChange={(e) =>
                      handleField(d.ref, "otherNames", e.target.value)
                    }
                  />
                  <TextInput
                    label="Designation"
                    placeholder="e.g. Director"
                    value={d.designation || ""}
                    onChange={(e) =>
                      handleField(d.ref, "designation", e.target.value)
                    }
                  />
                  <TextInput
                    className="sm:col-span-2"
                    label="Residential address"
                    value={d.residentialAddress || ""}
                    onChange={(e) =>
                      handleField(d.ref, "residentialAddress", e.target.value)
                    }
                  />
                  <TextInput
                    label="Phone number"
                    value={d.phoneNumber || ""}
                    onChange={(e) =>
                      handleField(d.ref, "phoneNumber", e.target.value)
                    }
                  />
                  <TextInput
                    label="Email"
                    value={d.email || ""}
                    onChange={(e) =>
                      handleField(d.ref, "email", e.target.value)
                    }
                    error={errorOf(d.ref, "email")}
                  />
                  <TextInput
                    label="Mother's maiden name"
                    value={d.mothersMaidenName || ""}
                    onChange={(e) =>
                      handleField(d.ref, "mothersMaidenName", e.target.value)
                    }
                  />
                  <Select
                    label="Gender"
                    data={GENDER_OPTIONS}
                    placeholder="Select gender"
                    value={d.gender || ""}
                    onChange={(v) =>
                      handleField(d.ref, "gender", v ?? undefined)
                    }
                  />
                  <FormDateInput
                    label="Date of birth"
                    leftSection={<Calendar size={16} color={gray[500]} />}
                    value={d.dateOfBirth ?? null}
                    onChange={(v) =>
                      handleField(d.ref, "dateOfBirth", v ?? undefined)
                    }
                  />
                  <Select
                    label="Nationality"
                    data={countryOptions}
                    placeholder="Pick nationality"
                    value={d.nationality || ""}
                    onChange={(v) =>
                      handleField(d.ref, "nationality", v ?? undefined)
                    }
                    searchable
                  />
                  <TextInput
                    label="State of origin"
                    value={d.stateOfOrigin || ""}
                    onChange={(e) =>
                      handleField(d.ref, "stateOfOrigin", e.target.value)
                    }
                  />
                  <Select
                    label="Marital status"
                    data={MARITAL_OPTIONS}
                    placeholder="Select status"
                    value={d.maritalStatus || ""}
                    onChange={(v) =>
                      handleField(d.ref, "maritalStatus", v ?? undefined)
                    }
                  />
                  <TextInput
                    label="BVN"
                    placeholder="11-digit BVN"
                    value={d.bvn || ""}
                    onChange={(e) =>
                      handleField(d.ref, "bvn", e.target.value)
                    }
                  />
                  <TextInput
                    label="NIN"
                    placeholder="11-digit NIN"
                    value={d.nin || ""}
                    onChange={(e) =>
                      handleField(d.ref, "nin", e.target.value)
                    }
                  />

                  {/* ID block */}
                  <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2 pt-4 border-t border-dashed border-gray-200">
                    <div className="sm:col-span-2">
                      <span className="text-sm font-medium text-gray-900">
                        Means of identification
                      </span>
                    </div>
                    <Select
                      label="ID type"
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
                    />
                    <TextInput
                      label="ID number"
                      value={d.idNumber || ""}
                      onChange={(e) =>
                        handleField(d.ref, "idNumber", e.target.value)
                      }
                    />
                    <FormDateInput
                      label="Issue date"
                      leftSection={<Calendar size={16} color={gray[500]} />}
                      value={d.idIssueDate ?? null}
                      onChange={(v) =>
                        handleField(d.ref, "idIssueDate", v ?? undefined)
                      }
                    />
                    <FormDateInput
                      label="Expiry date"
                      leftSection={<Calendar size={16} color={gray[500]} />}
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
        );
      })}
    </div>
  );
};
