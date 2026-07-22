"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { ProfileAdd, UserAdd, UserTick } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { useDrawerContext } from "../../providers/drawer-provider";
import {
  IdentifierKind,
  useIdentifierPreflight,
} from "../../../hooks/wm/use-identifier-preflight";
import { useWmClient } from "../../../hooks/wm/use-wm-client";
import {
  ClientRegistrationFormData,
  OrgDirectorFormData,
  OrgDocumentFormData,
} from "../../../types/client-registration";
import {
  CreateWmClientPayload,
  UpdateWmClientPayload,
  WM_CLIENT_ERR,
  WmClient,
  WmClientCredentials,
  WmClientMode,
  WmOrgDirectorPayload,
  WmOrgDocumentPayload,
  extractWmClientConflict,
  extractWmClientCredentials,
  warehouseCommodities,
  wmClientFullName,
  wmClientId,
} from "../../../api/types/wm";
import { useCreateWmClient } from "../../../hooks/wm/use-create-wm-client";
import { useUpdateWmClient } from "../../../hooks/wm/use-update-wm-client";
import { useWmWarehouses } from "../../../hooks/wm/use-wm-warehouses";

import { AttachExistingClientPanel } from "./attach-existing-client-panel";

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
    // Nigerian financial-tier identifiers. Both are 11-digit strings on
    // the BE — the type is `string | null` (null when never set).
    nin: c.nin ?? undefined,
    bvn: c.bvn ?? undefined,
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
    // NIN / BVN — 11-digit strings. `trimmed` drops empty/whitespace so
    // the BE won't reject with its `/^\d{11}$/` regex when the fields are
    // untouched. Format validation is handled client-side in Step 1's
    // IdentifierField before the user reaches submit.
    nin: trimmed(d.nin),
    bvn: trimmed(d.bvn),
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
  const router = useRouter();

  /*
   * Top-level intent switch: create a brand-new client vs attach an
   * already-existing tenant client to one of the WM's warehouses. Only
   * exposed in create mode — edit mode is always the wizard, since the
   * BE rejects re-registering an already-created client.
   */
  const [intent, setIntent] = useState<"NEW" | "EXISTING">("NEW");

  /*
   * Prefill state for the attach panel. When the create submit returns a
   * `NIN_ALREADY_IN_USE` / `BVN_ALREADY_IN_USE` 409, the WM can jump
   * straight into the attach flow with the identifier pre-populated —
   * "did you mean to attach the existing client instead?"
   */
  const [attachPrefill, setAttachPrefill] = useState<{
    identifier: string;
    kind: "NIN" | "BVN";
  } | null>(null);

  /*
   * Field-level errors from the BE's structured 409. Step 1's
   * IdentifierField reads this and renders a red hint + a link to switch
   * into the attach flow. Cleared whenever the user edits the offending
   * field or switches tabs.
   */
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"nin" | "bvn", { message: string; existingClientCode?: string }>>
  >({});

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
     
  }, [clientDetail, isEdit]);

  const mode: WmClientMode = formData.mode ?? "INDIVIDUAL";
  const isOrg = mode === "ORGANIZATION";
  const steps = isOrg ? ORGANIZATION_STEPS : INDIVIDUAL_STEPS;

  const createClient = useCreateWmClient();
  const updateClient = useUpdateWmClient();
  const { data: warehouses } = useWmWarehouses();

  const submitting = createClient.isPending || updateClient.isPending;

  /*
   * Pre-flight duplicate check. As the WM completes a NIN/BVN we look the
   * person up so they learn *before* filling the whole form whether the
   * person already exists (block if in their scope, offer attach if
   * elsewhere). Only in create + "New client" mode. We pass the WM's
   * warehouse id only when there's exactly one, so `presentInOtherWarehouses`
   * reads correctly; with several we omit it (count includes all).
   */
  const lookupWarehouseId =
    warehouses && warehouses.length === 1 ? warehouses[0].id : undefined;
  const preflight = useIdentifierPreflight(
    formData.nin,
    formData.bvn,
    lookupWarehouseId,
    !isEdit && intent === "NEW",
  );
  const identifierStep: Step = mode === "ORGANIZATION" ? 2 : 1;
  const blockContinue =
    currentStep === identifierStep &&
    preflight?.result?.existsInScope === true;

  const handlePreflightAttach = (identifier: string, kind: IdentifierKind) => {
    setAttachPrefill({ identifier, kind });
    setIntent("EXISTING");
    setFieldErrors({});
  };

  const handlePreflightViewProfile = (clientId: string) => {
    router.push(`/clients/${clientId}`);
    close();
  };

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
        {
          onSuccess: () => close(),
          onError: (err) => handleConflictError(err),
        }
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
      onError: (err) => handleConflictError(err),
    });
  };

  /**
   * Maps a NIN_ALREADY_IN_USE / BVN_ALREADY_IN_USE 409 into a field-level
   * error on Step 1 and flips the wizard back to that step so the WM sees
   * the highlight. Also snapshots the current value so the "Attach existing
   * client instead" link inside the error hint can prefill the attach
   * panel without the user retyping.
   */
  const handleConflictError = (err: unknown) => {
    const conflict = extractWmClientConflict(err);
    if (!conflict) return;
    if (
      conflict.code === WM_CLIENT_ERR.NIN_ALREADY_IN_USE ||
      conflict.code === WM_CLIENT_ERR.BVN_ALREADY_IN_USE
    ) {
      const field: "nin" | "bvn" =
        conflict.field ??
        (conflict.code === WM_CLIENT_ERR.NIN_ALREADY_IN_USE ? "nin" : "bvn");
      setFieldErrors((prev) => ({
        ...prev,
        [field]: {
          message:
            conflict.message ??
            `This ${field.toUpperCase()} is already in use by another client in your organisation.`,
          existingClientCode: conflict.existingClientCode,
        },
      }));
      // Send the WM back to whichever step surfaces the NIN/BVN inputs
      // — Step 1 in the individual flow, Step 2 (the authorised
      // representative KYC) in the organisation flow. Both use the
      // shared `IdentifierField` so the red state renders identically.
      setCurrentStep(isOrg ? 2 : 1);
      toast.error(
        conflict.message ??
          "This identifier is already in use by another client."
      );
    }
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

        {/*
          Top-level intent picker — is this a brand-new client, or an
          existing tenant client we're attaching to one of the WM's
          warehouses? Only rendered in create mode; edit mode always
          shows the wizard since re-registering an existing client is
          exactly what the BE rejects. The mode picker below
          (INDIVIDUAL/ORGANIZATION) only appears under "New".
        */}
        {!isEdit && (
          <div className="relative mt-5">
            <IntentPicker
              value={intent}
              onChange={(next: "NEW" | "EXISTING") => {
                if (next === intent) return;
                setIntent(next);
                if (next === "NEW") {
                  // Coming back from Attach → clear any prefill so a
                  // second visit is a clean slate.
                  setAttachPrefill(null);
                }
              }}
              disabled={submitting}
            />
          </div>
        )}

        {/* Mode picker — create-only + only in the "New client" intent.
            Mode is immutable on the backend, so edit mode hides this
            entirely and we render the matching stepper without the swap
            UI. */}
        {!isEdit && intent === "NEW" && (
          <div className="relative mt-4">
            <ClientModePicker
              value={mode}
              onChange={handleModeChange}
              disabled={submitting}
            />
          </div>
        )}
      </div>

      {/*
        When the WM is attaching an existing client, the whole wizard
        collapses into a single-purpose panel — no stepper, no
        multi-step footer. Everything below (stepper + steps + save
        button) is skipped in that branch.
      */}
      {!isEdit && intent === "EXISTING" ? (
        <>
          <div className="flex-1 overflow-auto px-6 py-6">
            <AttachExistingClientPanel
              prefillIdentifier={attachPrefill?.identifier}
              prefillKind={attachPrefill?.kind}
            />
          </div>
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-white">
            <Button
              variant="default"
              onClick={close}
              classNames={{
                root: "!rounded-lg !border-[#D0D5DD] !text-[#344054] hover:!bg-gray-50 !h-11 !px-6",
              }}
            >
              Close
            </Button>
          </div>
        </>
      ) : (
        <>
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
                onFormDataChange={(next) => {
                  // Mirror Step 1's clear-on-edit behaviour so the red
                  // state on NIN/BVN goes away the moment the WM fixes
                  // the offending value.
                  setFieldErrors((prev) => {
                    if (!prev.nin && !prev.bvn) return prev;
                    const cleared = { ...prev };
                    if (prev.nin && next.nin !== formData.nin) delete cleared.nin;
                    if (prev.bvn && next.bvn !== formData.bvn) delete cleared.bvn;
                    return cleared;
                  });
                  setFormData(next);
                }}
                fieldErrors={fieldErrors}
                onSwitchToAttach={(identifier) => {
                  const kind: "NIN" | "BVN" = fieldErrors.nin ? "NIN" : "BVN";
                  setAttachPrefill({ identifier, kind });
                  setIntent("EXISTING");
                  setFieldErrors({});
                }}
                preflight={preflight}
                onPreflightAttach={handlePreflightAttach}
                onPreflightViewProfile={handlePreflightViewProfile}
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
                onFormDataChange={(next) => {
                  // Clear the field-level 409 hint the moment the user
                  // edits the offending value — otherwise the red state
                  // sticks after they've fixed the issue.
                  setFieldErrors((prev) => {
                    if (!prev.nin && !prev.bvn) return prev;
                    const cleared = { ...prev };
                    if (prev.nin && next.nin !== formData.nin) delete cleared.nin;
                    if (prev.bvn && next.bvn !== formData.bvn) delete cleared.bvn;
                    return cleared;
                  });
                  setFormData(next);
                }}
                commodityOptions={commodityOptions}
                fieldErrors={fieldErrors}
                onSwitchToAttach={(identifier) => {
                  // Route the "attach existing instead" link into the
                  // attach tab with the just-typed identifier pre-filled.
                  const kind: "NIN" | "BVN" = fieldErrors.nin ? "NIN" : "BVN";
                  setAttachPrefill({ identifier, kind });
                  setIntent("EXISTING");
                  setFieldErrors({});
                }}
                preflight={preflight}
                onPreflightAttach={handlePreflightAttach}
                onPreflightViewProfile={handlePreflightViewProfile}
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
            disabled={blockContinue}
            classNames={{
              root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !h-11 !px-6 !shadow-[0_8px_20px_-8px_rgba(74,58,255,0.6)] !border-0 disabled:!opacity-40 disabled:!shadow-none",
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
        </>
      )}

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

/* ─────────────────── Intent picker (New vs Existing) ─────────────────── */

/**
 * Two-tab segmented control at the top of the create drawer. Sits above
 * the INDIVIDUAL/ORGANIZATION mode picker (which only appears in the
 * "New" tab). Not rendered in edit mode.
 */
const IntentPicker = ({
  value,
  onChange,
  disabled,
}: {
  value: "NEW" | "EXISTING";
  onChange: (next: "NEW" | "EXISTING") => void;
  disabled?: boolean;
}) => {
  const tabs: {
    key: "NEW" | "EXISTING";
    label: string;
    hint: string;
    Icon: typeof UserAdd;
  }[] = [
    {
      key: "NEW",
      label: "New client",
      hint: "Register from scratch",
      Icon: UserAdd,
    },
    {
      key: "EXISTING",
      label: "Existing client",
      hint: "Attach by NIN or BVN",
      Icon: UserTick,
    },
  ];

  return (
    <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-white border border-gray-200/70 shadow-[0_1px_2px_rgba(16,24,40,0.04)] w-full sm:w-auto">
      {tabs.map((t) => {
        const active = value === t.key;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onChange(t.key)}
            disabled={disabled}
            className={clsx(
              "relative flex items-center gap-2.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors duration-200 cursor-pointer flex-1 sm:flex-none justify-center sm:justify-start",
              active ? "text-white" : "text-[#667085] hover:text-[#344054]",
              disabled && "opacity-60 cursor-not-allowed"
            )}
          >
            {active && (
              <motion.span
                layoutId="client-intent-picker-active"
                className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span
              className={clsx(
                "relative z-10 inline-flex items-center justify-center w-7 h-7 rounded-lg flex-shrink-0 transition-colors",
                active ? "bg-white/15" : "bg-[#F2F4F7]"
              )}
            >
              <t.Icon
                size={14}
                color={active ? "#fff" : "#98A2B3"}
                variant={active ? "Bold" : "Linear"}
              />
            </span>
            <span className="relative z-10 flex flex-col leading-tight items-start">
              <span>{t.label}</span>
              <span
                className={clsx(
                  "text-[10px] font-medium",
                  active ? "text-white/75" : "text-[#98A2B3]"
                )}
              >
                {t.hint}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
};
