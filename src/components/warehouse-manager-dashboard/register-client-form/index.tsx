"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { toast } from "sonner";
import { ProfileAdd } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { useDrawerContext } from "../../providers/drawer-provider";
import { useWmClient } from "../../../hooks/wm/use-wm-client";
import {
  ClientRegistrationFormData,
  OrgDirectorFormData,
  OrgDocumentFormData,
} from "../../../types/client-registration";
import {
  CreateWmClientPayload,
  UpdateWmClientPayload,
  WmClient,
  WmClientCredentials,
  WmClientMode,
  WmOrgDirectorPayload,
  WmOrgDocumentPayload,
  extractWmClientCredentials,
  warehouseCommodities,
  wmClientFullName,
  wmClientId,
} from "../../../api/types/wm";
import { useCreateWmClient } from "../../../hooks/wm/use-create-wm-client";
import { useUpdateWmClient } from "../../../hooks/wm/use-update-wm-client";
import { useWmWarehouses } from "../../../hooks/wm/use-wm-warehouses";

import { Step1PersonalInformation } from "./step1-personal-information";
import { Step2ContactInformation } from "./step2-contact-information";
import { Step3BankDetails } from "./step3-bank-details";
import { Step4AccountLinking } from "./step4-account-linking";
import { ClientCredentialsModal } from "./client-credentials-modal";
import { ClientModePicker } from "./mode-picker";
import { OrgStep1CompanyInfo } from "./organization/org-step1-company";
import { OrgStep2Representative } from "./organization/org-step2-representative";
import { OrgStep3Directors } from "./organization/org-step3-directors";
import { OrgStep4Documents } from "./organization/org-step4-documents";

type Step = 1 | 2 | 3 | 4;

const trimmed = (s?: string | null) => (s && s.trim() ? s.trim() : undefined);

/**
 * Drop keys whose value is `undefined`. Used during edit-mode hydration
 * so a user mid-typing isn't overwritten when the BE detail fetch lands:
 * `stripUndefined(prev)` retains only the fields the user has actually
 * filled, letting the detail populate the rest.
 */
const stripUndefined = <T extends Record<string, unknown>>(o: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined)
  ) as Partial<T>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ── Step labels per mode ─────────────────────────────────────────────── */

const INDIVIDUAL_STEPS = [
  { number: 1 as const, title: "Personal Information", desc: "Depositor basics" },
  { number: 2 as const, title: "Contact information", desc: "Reach & address" },
  { number: 3 as const, title: "Bank details", desc: "Payout account" },
  { number: 4 as const, title: "Account Linking", desc: "Issue access" },
];

const ORGANIZATION_STEPS = [
  { number: 1 as const, title: "Company & Bank", desc: "Legal & payout" },
  { number: 2 as const, title: "Representative", desc: "Authorised signer" },
  { number: 3 as const, title: "Directors", desc: "CAC roster" },
  { number: 4 as const, title: "Documents & Focus", desc: "KYC pack" },
];

/* ── Org → payload mappers ────────────────────────────────────────────── */

const toDirectorPayload = (d: OrgDirectorFormData): WmOrgDirectorPayload => ({
  ref: d.ref,
  firstName: trimmed(d.firstName) ?? "",
  lastName: trimmed(d.lastName) ?? "",
  otherNames: trimmed(d.otherNames),
  designation: trimmed(d.designation),
  residentialAddress: trimmed(d.residentialAddress),
  phoneNumber: trimmed(d.phoneNumber),
  email: trimmed(d.email),
  mothersMaidenName: trimmed(d.mothersMaidenName),
  gender: trimmed(d.gender),
  dateOfBirth: trimmed(d.dateOfBirth),
  nationality: trimmed(d.nationality),
  stateOfOrigin: trimmed(d.stateOfOrigin),
  maritalStatus: trimmed(d.maritalStatus),
  bvn: trimmed(d.bvn),
  nin: trimmed(d.nin),
  idType: d.idType,
  idNumber: trimmed(d.idNumber),
  idIssueDate: trimmed(d.idIssueDate),
  idExpiryDate: trimmed(d.idExpiryDate),
});

const toDocumentPayload = (
  d: OrgDocumentFormData
): WmOrgDocumentPayload | null => {
  if (!d.url) return null;
  return {
    type: d.type,
    scope: d.scope,
    directorRef: d.scope === "DIRECTOR" ? d.directorRef : undefined,
    url: d.url,
  };
};

/** Edit-mode prefill: WmClient → form shape. */
const clientToFormData = (c: WmClient): ClientRegistrationFormData => {
  // The BE detail projection now ships discrete firstName/lastName/middleName
  // top-level alongside the combined `name`. Prefer the discrete fields;
  // fall back to splitting `name` for legacy rows that pre-date the
  // projection expansion.
  const parts = (c.name ?? "").trim().split(/\s+/).filter(Boolean);
  const firstName = c.firstName ?? parts[0] ?? undefined;
  const lastName =
    c.lastName ?? (parts.length > 1 ? parts.slice(1).join(" ") : undefined);

  // Multi-commodity ids. The BE now ships a flat `focusCommodityIds: string[]`
  // alongside the rich `focusCommodities: { id, name }[]`. Prefer the flat
  // array (binds directly into the multi-select default), fall back to
  // projecting the rich array, then to the deprecated single-id shapes for
  // older responses.
  const fromFlat = Array.isArray(c.focusCommodityIds)
    ? c.focusCommodityIds.filter((id): id is string => Boolean(id))
    : [];
  const fromRich = Array.isArray(c.focusCommodities)
    ? c.focusCommodities
        .map((f) => f?.id)
        .filter((id): id is string => Boolean(id))
    : [];
  const legacyFocus =
    typeof c.focusCommodity === "object" && c.focusCommodity
      ? c.focusCommodity.id
      : typeof c.focusCommodity === "string"
      ? c.focusCommodity
      : undefined;
  const fallbackId = c.focusCommodityId ?? legacyFocus ?? undefined;
  const focusCommodityIds =
    fromFlat.length > 0
      ? fromFlat
      : fromRich.length > 0
      ? fromRich
      : fallbackId
      ? [fallbackId]
      : undefined;

  // The form's "Email Address" field is the client's real inbox — that's
  // `contactEmail` on the new projection, NOT the @securestore.com login
  // alias on `email`. Fall back to `email` for legacy rows that pre-date
  // the contactEmail split (the BE used to store the user-entered address
  // there). The login alias itself is shown read-only elsewhere; users
  // never edit it.
  const formEmail = c.contactEmail ?? c.email ?? undefined;

  // Mode discriminator — defaults to INDIVIDUAL when the record predates
  // the mode column being populated. Org-mode rows have their org KYC
  // hydrated further below.
  const mode: WmClientMode =
    (c.mode as WmClientMode) === "ORGANIZATION" ? "ORGANIZATION" : "INDIVIDUAL";

  return {
    mode,
    firstName,
    lastName,
    // Mapped into the org rep's "Other names" slot since the individual
    // step1 doesn't render middleName separately yet; harmless on
    // individual-mode rows (they're omitted from the create payload).
    otherNames: c.middleName ?? undefined,
    email: formEmail,
    phoneNumber: c.phone ?? c.phoneNumber ?? undefined,
    residentialAddress: c.residentialAddress ?? undefined,
    focusCommodityIds,
    occupation: c.occupation ?? undefined,
    type: (c.type as string) ?? undefined,
    description: c.description ?? undefined,
    // KYC fields — present on the detail endpoint, absent on list rows.
    // The detail-fetch effect re-hydrates the form when these land.
    //
    // BE ships gender as UPPER ("MALE" / "FEMALE") because that's the
    // canonical enum; the individual-mode Select's options are lowercase
    // ("male" / "female" / "other") and Mantine's Select compares strictly,
    // so a direct pass-through would silently render the placeholder. The
    // submit path already re-uppercases via toCreatePayload, so this
    // round-trips cleanly.
    gender: c.gender ? String(c.gender).toLowerCase() : undefined,
    dateOfBirth: c.dateOfBirth ?? undefined,
    nationality: c.nationality ?? undefined,
    stateOfOrigin: c.stateOfOrigin ?? undefined,
    state: c.state ?? undefined,
    lga: c.lga ?? undefined,
    nationalId: c.nationalId ?? undefined,
    profilePhotoUrl: c.profilePhotoUrl ?? undefined,
    idDocumentUrl: c.idDocumentUrl ?? undefined,
    accountName: c.bank?.accountName ?? undefined,
    accountNumber: c.bank?.accountNumber ?? undefined,
    bankName: c.bank?.bankName ?? undefined,
    nokFullName: c.nextOfKin?.fullName ?? undefined,
    nokAddress: c.nextOfKin?.address ?? undefined,
    nokPhone: c.nextOfKin?.phone ?? undefined,
    nokEmail: c.nextOfKin?.email ?? undefined,
    nokRelationship: c.nextOfKin?.relationship ?? undefined,
  };
};

const toCreatePayload = (
  d: ClientRegistrationFormData
): CreateWmClientPayload => {
  const isOrg = d.mode === "ORGANIZATION";

  // Shared identity fields: in org mode the firstName/lastName are the
  // representative's; in individual mode they're the depositor's. Same
  // payload slot either way — the backend's `mode` discriminator does the
  // rest.
  const base: CreateWmClientPayload = {
    mode: d.mode,
    firstName: trimmed(d.firstName) ?? "",
    lastName: trimmed(d.lastName) ?? "",
    email: trimmed(d.email),
    phoneNumber: trimmed(d.phoneNumber),
    gender: trimmed(d.gender)?.toUpperCase(),
    dateOfBirth: trimmed(d.dateOfBirth),
    type: trimmed(d.type),
    occupation: trimmed(d.occupation),
    description: trimmed(d.description),
    nationality: trimmed(d.nationality),
    stateOfOrigin: trimmed(d.stateOfOrigin),
    lga: trimmed(d.lga),
    nationalId: trimmed(d.nationalId),
    residentialAddress: trimmed(d.residentialAddress),
    focusCommodityIds:
      Array.isArray(d.focusCommodityIds) && d.focusCommodityIds.length > 0
        ? d.focusCommodityIds
        : undefined,
    // Real `/files/<key>` URLs produced by POST /storage/upload. The BE's
    // assertOwnedUrls gate now rejects anything that didn't come from
    // there, so we never send a blob: or data: URL — even legacy ones get
    // dropped by `trimmed`'s empty-string normalisation.
    profilePhotoUrl: trimmed(d.profilePhotoUrl),
    idDocumentUrl: trimmed(d.idDocumentUrl),
    bankAccountName: trimmed(d.accountName),
    bankAccountNumber: trimmed(d.accountNumber),
    bankName: trimmed(d.bankName),
    nokFullName: trimmed(d.nokFullName),
    nokAddress: trimmed(d.nokAddress),
    nokPhone: trimmed(d.nokPhone),
    nokEmail: trimmed(d.nokEmail),
    nokRelationship: trimmed(d.nokRelationship),
  };

  if (!isOrg) return base;

  return {
    ...base,
    // Company block
    rcNumber: trimmed(d.rcNumber),
    companyName: trimmed(d.companyName),
    companyCategory: d.companyCategory,
    companyCategoryOther:
      d.companyCategory === "OTHER"
        ? trimmed(d.companyCategoryOther)
        : undefined,
    dateOfIncorporation: trimmed(d.dateOfIncorporation),
    natureOfBusiness: trimmed(d.natureOfBusiness),
    sectorIndustry: trimmed(d.sectorIndustry),
    businessAddress: trimmed(d.businessAddress),
    tin: trimmed(d.tin),

    // Authorised representative extended KYC
    representativeDesignation: trimmed(d.representativeDesignation),
    otherNames: trimmed(d.otherNames),
    mothersMaidenName: trimmed(d.mothersMaidenName),
    maritalStatus: trimmed(d.maritalStatus),
    idType: d.idType,
    idNumber: trimmed(d.idNumber),
    idIssueDate: trimmed(d.idIssueDate),
    idExpiryDate: trimmed(d.idExpiryDate),

    // Repeatable blocks
    directors:
      Array.isArray(d.directors) && d.directors.length > 0
        ? d.directors.map(toDirectorPayload)
        : undefined,
    documents:
      Array.isArray(d.documents) && d.documents.length > 0
        ? (d.documents
            .map(toDocumentPayload)
            .filter(Boolean) as WmOrgDocumentPayload[])
        : undefined,
  };
};

const toUpdatePayload = (
  d: ClientRegistrationFormData
): UpdateWmClientPayload => {
  const p = toCreatePayload(d) as Partial<CreateWmClientPayload>;
  delete p.email;
  delete p.gender;
  delete p.dateOfBirth;
  return p as UpdateWmClientPayload;
};

interface RegisterClientFormProps {
  /** When provided the form runs in edit mode (PATCH instead of POST). */
  initialClient?: WmClient | null;
}

export const RegisterClientForm = ({
  initialClient,
}: RegisterClientFormProps) => {
  const isEdit = Boolean(initialClient);
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [formData, setFormData] = useState<ClientRegistrationFormData>(() => {
    if (initialClient) {
      const fromClient = clientToFormData(initialClient);
      // Edit mode locks the mode discriminator — the backend rejects mode
      // changes, so even if the legacy client has none we treat it as
      // INDIVIDUAL.
      const initialMode: WmClientMode =
        (initialClient.mode as WmClientMode) ?? "INDIVIDUAL";
      return { ...fromClient, mode: initialMode };
    }
    return { mode: "INDIVIDUAL" };
  });
  const [credentials, setCredentials] =
    useState<WmClientCredentials | null>(null);
  const { close } = useDrawerContext();

  // The list row passed in via `initialClient` only carries the slim
  // projection — firstName/lastName/email/phone/bank/NoK — so step 1's
  // gender/DOB/nationality and step 2's state/LGA/national-ID would stay
  // empty in edit mode. Fetch the detail endpoint and re-hydrate the
  // form whenever it lands. The fetch is a no-op for the create flow
  // (no id) thanks to the hook's `enabled` guard.
  const editClientId = isEdit && initialClient ? wmClientId(initialClient) : null;
  const { data: clientDetail, isFetching: isLoadingDetail } =
    useWmClient(editClientId);

  // Re-hydrate when the detail arrives. We do this in an effect rather
  // than re-deriving on every render so the user's mid-edit input isn't
  // clobbered if the detail comes in after they've started typing —
  // explicit useEffect on `clientDetail` only fires once per fetch.
  useEffect(() => {
    if (!isEdit || !clientDetail) return;
    const fromDetail = clientToFormData(clientDetail);
    setFormData((prev) => ({
      ...fromDetail,
      // Lock the mode (BE rejects mode changes anyway, but be defensive)
      // and preserve anything the user already edited locally.
      mode: prev.mode ?? fromDetail.mode ?? "INDIVIDUAL",
      ...stripUndefined(prev as unknown as Record<string, unknown>),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientDetail, isEdit]);

  const mode: WmClientMode = formData.mode ?? "INDIVIDUAL";
  const isOrg = mode === "ORGANIZATION";
  const steps = isOrg ? ORGANIZATION_STEPS : INDIVIDUAL_STEPS;

  const createClient = useCreateWmClient();
  const updateClient = useUpdateWmClient();
  const { data: warehouses } = useWmWarehouses();

  const submitting = createClient.isPending || updateClient.isPending;

  /** Focus-commodity options sourced from the manager's assigned warehouses. */
  const commodityOptions = useMemo(() => {
    const map = new Map<string, string>();
    (warehouses ?? []).forEach((w) =>
      warehouseCommodities(w).forEach((c) => {
        const id = c.id ?? c.commodityId;
        const label = c.name ?? c.commodity ?? id;
        if (id && !map.has(id)) map.set(id, label as string);
      })
    );
    return Array.from(map, ([value, label]) => ({ value, label }));
  }, [warehouses]);

  // Mode-aware validation. Each branch maps the step number to the fields
  // that step renders; this lets us reuse the same orchestrator + stepper
  // UI without forking the component.
  const validateStep = (step: Step): string | null => {
    if (isOrg) {
      if (step === 1) {
        if (!trimmed(formData.companyName))
          return "Registered company name is required";
        if (!trimmed(formData.rcNumber)) return "RC number is required";
        if (!formData.companyCategory)
          return "Pick a company category";
        if (
          formData.companyCategory === "OTHER" &&
          !trimmed(formData.companyCategoryOther)
        )
          return "Describe the company type when selecting Other";
      }
      if (step === 2) {
        if (!trimmed(formData.firstName))
          return "Representative's first name is required";
        if (!trimmed(formData.lastName))
          return "Representative's last name is required";
        const email = trimmed(formData.email);
        if (email && !EMAIL_RE.test(email))
          return "Enter a valid representative email";
      }
      if (step === 3) {
        const directors = formData.directors ?? [];
        if (directors.length === 0) return "Add at least one director";
        for (const d of directors) {
          if (!trimmed(d.firstName) || !trimmed(d.lastName))
            return "Every director needs a first and last name";
        }
      }
      return null;
    }

    // Individual mode — unchanged from the legacy behaviour.
    if (step === 1) {
      if (!trimmed(formData.firstName)) return "First name is required";
      if (!trimmed(formData.lastName)) return "Last name is required";
    }
    if (step === 2) {
      const email = trimmed(formData.email);
      if (!email) return "Email address is required";
      if (!EMAIL_RE.test(email)) return "Enter a valid email address";
      if (!trimmed(formData.phoneNumber)) return "Phone number is required";
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(currentStep);
    if (err) {
      toast.error(err);
      return;
    }
    if (currentStep < 4) setCurrentStep((currentStep + 1) as Step);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep((currentStep - 1) as Step);
  };

  const handleSubmit = () => {
    // Walk every earlier step so the user lands on the first failing
    // one rather than seeing a 400 from the backend after step 4.
    const stepsToCheck: Step[] = isOrg ? [1, 2, 3] : [1, 2];
    for (const s of stepsToCheck) {
      const err = validateStep(s);
      if (err) {
        toast.error(err);
        setCurrentStep(s);
        return;
      }
    }

    if (isEdit && initialClient) {
      updateClient.mutate(
        { id: wmClientId(initialClient), payload: toUpdatePayload(formData) },
        { onSuccess: () => close() }
      );
      return;
    }

    createClient.mutate(toCreatePayload(formData), {
      onSuccess: (res) => {
        const creds = extractWmClientCredentials(res.responseData);
        if (creds) {
          setCredentials(creds);
        } else {
          close();
        }
      },
    });
  };

  const handleModeChange = (next: WmClientMode) => {
    if (next === mode) return;
    // Swapping modes resets any mode-specific state so a half-filled
    // individual form can't contaminate the org payload (or vice-versa).
    // We keep the focusCommodityIds since those apply to both modes.
    setFormData({ mode: next, focusCommodityIds: formData.focusCommodityIds });
    setCurrentStep(1);
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header band */}
      <div className="relative overflow-hidden px-6 pt-6 pb-5 border-b border-gray-100">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-gradient-to-br from-[#7a4cff]/15 via-[#3850d9]/10 to-transparent blur-3xl"
        />
        <div className="relative flex items-center gap-2 mb-4 text-xs font-medium text-[#98A2B3]">
          <span>Dashboard</span>
          <span className="text-[#D0D5DD]">/</span>
          <span className="text-[#5925DC] font-semibold">
            {isEdit ? "Update client" : "Register new client"}
          </span>
        </div>

        <div className="relative flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-[#3850d9] to-[#7a4cff] shadow-[0_10px_22px_-10px_rgba(56,80,217,0.7)] ring-1 ring-inset ring-white/30">
            <ProfileAdd size={22} color="#fff" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-xl font-bold tracking-tight text-[#101828]">
              {isEdit
                ? "Update client"
                : isOrg
                ? "Register an organisation"
                : "Register new client"}
            </h2>
            <p className="text-sm text-[#667085]">
              {isEdit ? (
                isLoadingDetail ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-3 h-3 rounded-full border-2 border-[#3850d9]/30 border-t-[#3850d9] animate-spin" />
                    Loading the full profile…
                  </span>
                ) : (
                  "Edit this client's profile details"
                )
              ) : isOrg ? (
                "Capture the corporate KYC pack and issue the representative's login."
              ) : (
                "Add depositor details to create a client profile and issue their warehouse ID"
              )}
            </p>
          </div>
        </div>

        {/* Mode picker — create-only. Mode is immutable on the backend, so
            edit mode hides this entirely and we render the matching stepper
            without the swap UI. */}
        {!isEdit && (
          <div className="relative mt-5">
            <ClientModePicker
              value={mode}
              onChange={handleModeChange}
              disabled={submitting}
            />
          </div>
        )}
      </div>

      {/* Stepper */}
      <div className="flex items-stretch px-6 py-5 bg-[#FBFAFF] border-b border-gray-100">
        {steps.map((step, index) => {
          const done = currentStep > step.number;
          const active = currentStep === step.number;
          return (
            <div key={step.number} className="flex items-center flex-1 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={clsx(
                    "relative w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 shrink-0",
                    done &&
                      "bg-gradient-to-br from-[#3850d9] to-[#7a4cff] text-white shadow-[0_8px_18px_-8px_rgba(56,80,217,0.7)]",
                    active &&
                      "bg-white text-[#5925DC] ring-2 ring-[#5925DC] shadow-[0_0_0_4px_rgba(89,37,220,0.12)]",
                    !done && !active && "bg-[#EEF0F4] text-[#98A2B3]"
                  )}
                >
                  {done ? (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 16 16"
                      fill="none"
                    >
                      <path
                        d="M13.3332 4L5.99984 11.3333L2.6665 8"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    step.number
                  )}
                </div>
                <div className="hidden sm:flex flex-col min-w-0">
                  <span
                    className={clsx(
                      "text-sm font-semibold leading-tight truncate transition-colors",
                      done || active ? "text-[#101828]" : "text-[#98A2B3]"
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="text-[11px] text-[#98A2B3] truncate">
                    {step.desc}
                  </span>
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className="flex-1 mx-3 h-[3px] rounded-full bg-[#EAECF0] overflow-hidden">
                  <div
                    className={clsx(
                      "h-full rounded-full bg-gradient-to-r from-[#3850d9] to-[#7a4cff] transition-all duration-500",
                      done ? "w-full" : "w-0"
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex-1 overflow-auto px-6 py-6">
        {isOrg ? (
          <>
            {currentStep === 1 && (
              <OrgStep1CompanyInfo
                formData={formData}
                onFormDataChange={setFormData}
              />
            )}
            {currentStep === 2 && (
              <OrgStep2Representative
                formData={formData}
                onFormDataChange={setFormData}
              />
            )}
            {currentStep === 3 && (
              <OrgStep3Directors
                formData={formData}
                onFormDataChange={setFormData}
              />
            )}
            {currentStep === 4 && (
              <OrgStep4Documents
                formData={formData}
                onFormDataChange={setFormData}
                commodityOptions={commodityOptions}
              />
            )}
          </>
        ) : (
          <>
            {currentStep === 1 && (
              <Step1PersonalInformation
                formData={formData}
                onFormDataChange={setFormData}
                commodityOptions={commodityOptions}
              />
            )}
            {currentStep === 2 && (
              <Step2ContactInformation
                formData={formData}
                onFormDataChange={setFormData}
                // Surface the BE-generated login alias only in edit mode —
                // we don't have one to show during initial create.
                loginAlias={
                  isEdit
                    ? clientDetail?.email ?? initialClient?.email ?? null
                    : null
                }
              />
            )}
            {currentStep === 3 && (
              <Step3BankDetails
                formData={formData}
                onFormDataChange={setFormData}
              />
            )}
            {currentStep === 4 && (
              <Step4AccountLinking
                formData={formData}
                onFormDataChange={setFormData}
              />
            )}
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-100 bg-white">
        <Button
          variant="default"
          onClick={currentStep === 1 ? close : handleBack}
          disabled={submitting}
          classNames={{
            root: "!rounded-lg !border-[#D0D5DD] !text-[#344054] hover:!bg-gray-50 !h-11 !px-6",
          }}
        >
          {currentStep === 1 ? "Cancel" : "Back"}
        </Button>
        <div className="flex items-center gap-3">
          <span className="hidden sm:block text-xs font-medium text-[#98A2B3]">
            Step {currentStep} of {steps.length}
          </span>
          <Button
            onClick={currentStep === 4 ? handleSubmit : handleNext}
            loading={submitting}
            classNames={{
              root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !h-11 !px-6 !shadow-[0_8px_20px_-8px_rgba(74,58,255,0.6)] !border-0",
            }}
          >
            {currentStep === 4
              ? isEdit
                ? "Save changes"
                : "Save & Register"
              : "Continue"}
          </Button>
        </div>
      </div>

      <ClientCredentialsModal
        opened={Boolean(credentials)}
        clientName={wmClientFullName(toCreatePayload(formData) as WmClient)}
        contactEmail={trimmed(formData.email)}
        credentials={credentials}
        onClose={() => {
          setCredentials(null);
          close();
        }}
      />
    </div>
  );
};
