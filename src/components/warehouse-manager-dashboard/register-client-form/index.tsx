"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader } from "@mantine/core";
import { InfoCircle } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import {
  useDrawerContext,
  useDrawerDirty,
} from "../../providers/drawer-provider";
import {
  IdentifierKind,
  useIdentifierPreflight,
} from "../../../hooks/wm/use-identifier-preflight";
import { useWmClient } from "../../../hooks/wm/use-wm-client";
import { useWmClientKyc } from "../../../hooks/wm/use-wm-client-kyc";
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
  WmClientKyc,
  WmClientMode,
  WmOrgDirectorPayload,
  WmOrgDocumentPayload,
  extractWmClientConflict,
  extractWmClientCredentials,
  isMaskedIdentifier,
  warehouseCommodities,
  wmClientFullName,
  wmClientId,
} from "../../../api/types/wm";
import { useCreateWmClient } from "../../../hooks/wm/use-create-wm-client";
import { useUpdateWmClient } from "../../../hooks/wm/use-update-wm-client";
import { useWmWarehouses } from "../../../hooks/wm/use-wm-warehouses";

import { brand, semantic } from "../../ui/tokens";
import { Notice } from "../../shared/collateral-ui";
import { messageForCode } from "../../../lib/error-copy";
import { notifyError } from "../../../lib/notifications";
import { AttachExistingClientPanel } from "./attach-existing-client-panel";
import {
  ACCOUNT_NUMBER_DIGITS,
  FieldErrors,
  Segmented,
  WizardBody,
  WizardFooter,
  WizardHeader,
  WizardStepper,
  notifyFieldErrors,
  useFocusFirstInvalid,
} from "./ui";

import { Step1PersonalInformation } from "./step1-personal-information";
import { Step2ContactInformation } from "./step2-contact-information";
import { Step3BankDetails } from "./step3-bank-details";
import { Step4AccountLinking } from "./step4-account-linking";
import { ClientCredentialsModal } from "./client-credentials-modal";
import { ClientModePicker } from "./mode-picker";
import { OrgStep1CompanyInfo } from "./organization/org-step1-company";
import { OrgStep2Representative } from "./organization/org-step2-representative";
import {
  OrgStep3Directors,
  directorErrorKey,
} from "./organization/org-step3-directors";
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

/* ── Inline errors ────────────────────────────────────────────────────── */

/** NIN and BVN are optional, but the backend takes only all 11 digits. */
const identifierErrors = (d: ClientRegistrationFormData): FieldErrors => {
  const errors: FieldErrors = {};
  if (d.nin && d.nin.length !== 11)
    errors.nin = "Enter all 11 digits, or leave it blank";
  if (d.bvn && d.bvn.length !== 11)
    errors.bvn = "Enter all 11 digits, or leave it blank";
  return errors;
};

/** The payout account number is optional, but a NUBAN has 10 digits. The
 *  masked one the detail shows (`******6789`, while the full one hasn't
 *  loaded) passes: saved back unchanged, the backend keeps the number. */
const accountNumberError = (
  d: ClientRegistrationFormData
): string | undefined => {
  const n = trimmed(d.accountNumber);
  if (
    !n ||
    isMaskedIdentifier(n) ||
    (/^\d+$/.test(n) && n.length === ACCOUNT_NUMBER_DIGITS)
  )
    return undefined;
  return `Enter the ${ACCOUNT_NUMBER_DIGITS}-digit account number`;
};

/** Edit mode: the full identifiers from /kyc in place of the masked ones
 *  the detail fills in (B-12). A value the manager has typed stays. */
const withFullIdentifiers = (
  d: ClientRegistrationFormData,
  kyc: WmClientKyc
): ClientRegistrationFormData => {
  const full = (current: string | undefined, value: string | null) =>
    value && (current === undefined || isMaskedIdentifier(current))
      ? value
      : current;
  return {
    ...d,
    nationalId: full(d.nationalId, kyc.nationalId),
    accountNumber: full(d.accountNumber, kyc.bankAccountNumber),
    idNumber: full(d.idNumber, kyc.idNumber),
    mothersMaidenName: full(d.mothersMaidenName, kyc.mothersMaidenName),
  };
};

/** A field's value by error key; a director's is `directors.<ref>.<field>`. */
const valueAt = (d: ClientRegistrationFormData, key: string): unknown => {
  if (key === "directors") return d.directors?.length ?? 0;
  const [scope, ref, field] = key.split(".");
  if (scope !== "directors" || !field)
    return d[key as keyof ClientRegistrationFormData];
  const director = d.directors?.find((x) => x.ref === ref);
  // A removed director's errors go with them.
  return director ? director[field as keyof OrgDirectorFormData] : null;
};

/** Drop the errors of the fields that changed between two drafts. */
const withoutEdited = (
  errors: FieldErrors,
  prev: ClientRegistrationFormData,
  next: ClientRegistrationFormData
): FieldErrors => {
  const kept = Object.entries(errors).filter(
    ([key]) => valueAt(prev, key) === valueAt(next, key)
  );
  return kept.length === Object.keys(errors).length
    ? errors
    : Object.fromEntries(kept);
};

/* ── Step labels per mode ─────────────────────────────────────────────── */

const INDIVIDUAL_STEPS = [
  { number: 1 as const, title: "Personal information", desc: "Depositor basics" },
  { number: 2 as const, title: "Contact information", desc: "Reach & address" },
  { number: 3 as const, title: "Bank details", desc: "Payout account" },
  { number: 4 as const, title: "Account linking", desc: "Issue access" },
];

const ORGANIZATION_STEPS = [
  { number: 1 as const, title: "Company and bank", desc: "Legal & payout" },
  { number: 2 as const, title: "Representative", desc: "Authorised signer" },
  { number: 3 as const, title: "Directors", desc: "CAC roster" },
  { number: 4 as const, title: "Documents and focus", desc: "KYC pack" },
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

  // The form's "Email address" field is the client's real inbox — that's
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
    // The detail-fetch effect re-hydrates the form when these land. The
    // detail masks the national ID and the account number (B-12); the
    // /kyc effect swaps in the full values.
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
    ...orgToFormData(c),
  };
};

/**
 * An organisation's company and representative details, from the detail's
 * `organization` block (list rows have none). Without them, editing an
 * organisation meant retyping its name and RC number. The detail masks the
 * representative's ID number and mother's maiden name; /kyc fills the full
 * values in, so the masked maiden name isn't copied here.
 */
const orgToFormData = (c: WmClient): Partial<ClientRegistrationFormData> => {
  const org = (c as { organization?: Record<string, unknown> | null })
    .organization;
  if (!org || typeof org !== "object") return {};
  const rep = (org.representative ?? {}) as Record<string, unknown>;
  const text = (v: unknown) =>
    typeof v === "string" && v.trim() ? v : undefined;
  // Dates arrive as timestamps; the form's date fields take YYYY-MM-DD.
  const day = (v: unknown) =>
    typeof v === "string" && v ? v.slice(0, 10) : undefined;
  return {
    rcNumber: text(org.rcNumber),
    companyName: text(org.companyName),
    companyCategory: text(
      org.companyCategory,
    ) as ClientRegistrationFormData["companyCategory"],
    companyCategoryOther: text(org.companyCategoryOther),
    dateOfIncorporation: day(org.dateOfIncorporation),
    natureOfBusiness: text(org.natureOfBusiness),
    sectorIndustry: text(org.sectorIndustry),
    businessAddress: text(org.businessAddress),
    tin: text(org.tin),
    representativeDesignation: text(rep.designation),
    maritalStatus: text(rep.maritalStatus),
    idType: text(rep.idType) as ClientRegistrationFormData["idType"],
    idNumber: text(rep.idNumber),
    idIssueDate: day(rep.idIssueDate),
    idExpiryDate: day(rep.idExpiryDate),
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
  d: ClientRegistrationFormData,
  initial?: WmClient | null
): UpdateWmClientPayload => {
  const p = toCreatePayload(d) as Partial<CreateWmClientPayload>;
  delete p.email;
  delete p.gender;
  delete p.dateOfBirth;
  // The edit form doesn't load the directors and documents on file, and the
  // backend replaces both lists on save, so sending them would delete the
  // rest (FLOW-14). Leave them out until edit can load them.
  delete p.directors;
  delete p.documents;
  // "" clears a stored photo or ID scan; a missing key leaves it as is.
  if (!p.profilePhotoUrl && initial?.profilePhotoUrl) p.profilePhotoUrl = "";
  if (!p.idDocumentUrl && initial?.idDocumentUrl) p.idDocumentUrl = "";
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
  const { close, requestClose } = useDrawerContext();
  const router = useRouter();

  // Inline errors from the step checks, keyed by field (a director's by
  // `directors.<ref>.<field>`). Each goes as soon as its field is edited.
  const [stepErrors, setStepErrors] = useState<FieldErrors>({});
  const { formRef, attempts, focusFirstInvalid } = useFocusFirstInvalid();

  // Anything typed counts as unsaved until the client is saved, so a
  // stray click outside or Esc asks before throwing it away.
  const [touched, setTouched] = useState(false);
  const editForm = (next: ClientRegistrationFormData) => {
    setStepErrors((prev) => withoutEdited(prev, formData, next));
    setFormData(next);
    setTouched(true);
  };
  useDrawerDirty(touched && !credentials);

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

  // The detail masks the identifiers (B-12), so the edit form reads them in
  // full from /kyc (audited, so once per form). Whichever answer lands
  // first, the full values end up in the form: they replace the masked
  // placeholders, and the detail effect above keeps what's already there.
  const { data: clientKyc, isFetching: isLoadingKyc } =
    useWmClientKyc(editClientId);
  useEffect(() => {
    if (!isEdit || !clientKyc) return;
    setFormData((prev) => withFullIdentifiers(prev, clientKyc));
  }, [clientKyc, isEdit]);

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
  // UI without forking the component. Every problem comes back at once,
  // keyed by field, so each one shows on its own input.
  const validateStep = (step: Step): FieldErrors => {
    const errors: FieldErrors = {};
    const email = trimmed(formData.email);
    const accountNumber = accountNumberError(formData);
    if (isOrg) {
      if (step === 1) {
        if (!trimmed(formData.companyName))
          errors.companyName = "Enter the registered company name";
        if (!trimmed(formData.rcNumber))
          errors.rcNumber = "Enter the RC number";
        if (!formData.companyCategory)
          errors.companyCategory = "Pick a company category";
        if (
          formData.companyCategory === "OTHER" &&
          !trimmed(formData.companyCategoryOther)
        )
          errors.companyCategoryOther = "Describe the company type";
        if (accountNumber) errors.accountNumber = accountNumber;
      }
      if (step === 2) {
        if (!trimmed(formData.firstName))
          errors.firstName = "Enter the first name";
        if (!trimmed(formData.lastName))
          errors.lastName = "Enter the last name";
        // The link to set the representative's password goes here.
        if (!email) errors.email = "Enter an email address";
        else if (!EMAIL_RE.test(email))
          errors.email = "Enter a valid email address";
        Object.assign(errors, identifierErrors(formData));
      }
      // Directors aren't editable in edit mode (see toUpdatePayload).
      if (step === 3 && !isEdit) {
        const directors = formData.directors ?? [];
        if (directors.length === 0)
          errors.directors = "Add at least one director";
        for (const d of directors) {
          if (!trimmed(d.firstName))
            errors[directorErrorKey(d.ref, "firstName")] =
              "Enter the first name";
          if (!trimmed(d.lastName))
            errors[directorErrorKey(d.ref, "lastName")] =
              "Enter the last name";
          // The backend refuses a director email it can't read as one.
          const directorEmail = trimmed(d.email);
          if (directorEmail && !EMAIL_RE.test(directorEmail))
            errors[directorErrorKey(d.ref, "email")] =
              "Enter a valid email address";
        }
      }
      return errors;
    }

    // Individual mode.
    if (step === 1) {
      if (!trimmed(formData.firstName))
        errors.firstName = "Enter the first name";
      if (!trimmed(formData.lastName)) errors.lastName = "Enter the last name";
      Object.assign(errors, identifierErrors(formData));
    }
    if (step === 2) {
      if (!email) errors.email = "Enter an email address";
      else if (!EMAIL_RE.test(email))
        errors.email = "Enter a valid email address";
      if (!trimmed(formData.phoneNumber))
        errors.phoneNumber = "Enter a phone number";
    }
    if (step === 3 && accountNumber) errors.accountNumber = accountNumber;
    return errors;
  };

  /** Show a step's errors on its fields and take the WM to the first. */
  const showStepErrors = (step: Step, errors: FieldErrors) => {
    setStepErrors(errors);
    setCurrentStep(step);
    focusFirstInvalid();
    notifyFieldErrors(errors);
  };

  const handleNext = () => {
    const errors = validateStep(currentStep);
    if (Object.keys(errors).length > 0) {
      showStepErrors(currentStep, errors);
      return;
    }
    setStepErrors({});
    if (currentStep < 4) setCurrentStep((currentStep + 1) as Step);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep((currentStep - 1) as Step);
  };

  const handleSubmit = () => {
    // Walk every earlier step so the user lands on the first failing
    // one rather than seeing a 400 from the backend after step 4.
    const stepsToCheck: Step[] = [1, 2, 3];
    for (const s of stepsToCheck) {
      const errors = validateStep(s);
      if (Object.keys(errors).length > 0) {
        showStepErrors(s, errors);
        return;
      }
    }

    if (isEdit && initialClient) {
      updateClient.mutate(
        {
          id: wmClientId(initialClient),
          payload: toUpdatePayload(formData, clientDetail ?? initialClient),
        },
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
      // Our copy: the backend's `message` is developer text.
      const message =
        messageForCode(conflict.code, {
          existingClientCode: conflict.existingClientCode,
        }) ??
        `This ${field.toUpperCase()} is already in use by another client in your organisation.`;
      setFieldErrors((prev) => ({
        ...prev,
        [field]: {
          message,
          existingClientCode: conflict.existingClientCode,
        },
      }));
      // Send the WM back to whichever step surfaces the NIN/BVN inputs
      // — Step 1 in the individual flow, Step 2 (the authorised
      // representative KYC) in the organisation flow. Both use the
      // shared `IdentifierField` so the red state renders identically.
      setCurrentStep(isOrg ? 2 : 1);
      focusFirstInvalid();
      // The mutation hooks leave this conflict to the form, so it's told
      // here (titled by its code, e.g. "NIN already in use").
      notifyError(
        err,
        isEdit ? "Could not update client" : "Could not register client"
      );
    }
  };

  // Each mode keeps its own draft, so a half-filled individual form can't
  // leak into the organisation payload (or vice versa), and switching back
  // brings back what was typed. Focus commodities apply to both modes.
  const drafts = useRef<
    Partial<Record<WmClientMode, ClientRegistrationFormData>>
  >({});
  const handleModeChange = (next: WmClientMode) => {
    if (next === mode) return;
    drafts.current[mode] = formData;
    const saved = drafts.current[next];
    setFormData({
      ...(saved ?? { mode: next }),
      focusCommodityIds: formData.focusCommodityIds,
    });
    setFieldErrors({});
    setStepErrors({});
    setCurrentStep(1);
  };

  return (
    <div ref={formRef} className="flex h-full flex-col bg-white">
      <WizardHeader
        title={
          isEdit
            ? "Update client"
            : isOrg
              ? "Register an organisation"
              : "Register new client"
        }
        description={
          isEdit ? (
            isLoadingDetail || isLoadingKyc ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader size={12} color={brand[600]} />
                Loading the full profile…
              </span>
            ) : (
              "Edit this client's profile details."
            )
          ) : isOrg ? (
            "Capture the corporate KYC pack and issue the representative's login."
          ) : (
            "Add depositor details to create a client profile and issue their warehouse ID."
          )
        }
      >
        {/*
          Top-level intent picker — is this a brand-new client, or an
          existing tenant client we're attaching to one of the WM's
          warehouses? Only rendered in create mode; edit mode always
          shows the wizard since re-registering an existing client is
          exactly what the BE rejects. The mode picker below
          (INDIVIDUAL/ORGANIZATION) only appears under "New".
        */}
        {!isEdit && (
          <Segmented
            label="Registration type"
            value={intent}
            options={[
              { key: "NEW", label: "New client", hint: "Register from scratch" },
              {
                key: "EXISTING",
                label: "Existing client",
                hint: "Attach by NIN or BVN",
              },
            ]}
            onChange={(next) => {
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
        )}

        {/* Mode picker — create-only + only in the "New client" intent.
            Mode is immutable on the backend, so edit mode hides this
            entirely and we render the matching stepper without the swap
            UI. */}
        {!isEdit && intent === "NEW" && (
          <ClientModePicker
            value={mode}
            onChange={handleModeChange}
            disabled={submitting}
          />
        )}
      </WizardHeader>

      {/*
        When the WM is attaching an existing client, the whole wizard
        collapses into a single-purpose panel — no stepper, no
        multi-step footer.
      */}
      {!isEdit && intent === "EXISTING" ? (
        <>
          <WizardBody>
            <AttachExistingClientPanel
              prefillIdentifier={attachPrefill?.identifier}
              prefillKind={attachPrefill?.kind}
            />
          </WizardBody>
          <WizardFooter
            right={
              <Button variant="default" onClick={requestClose}>
                Close
              </Button>
            }
          />
        </>
      ) : (
        <>
          <WizardStepper steps={steps} current={currentStep} />

          <WizardBody>
            {isOrg ? (
              <>
                {currentStep === 1 && (
                  <OrgStep1CompanyInfo
                    formData={formData}
                    onFormDataChange={editForm}
                    errors={stepErrors}
                  />
                )}
                {currentStep === 2 && (
                  <OrgStep2Representative
                    formData={formData}
                    errors={stepErrors}
                    onFormDataChange={(next) => {
                      // Mirror Step 1's clear-on-edit behaviour so the red
                      // state on NIN/BVN goes away the moment the WM fixes
                      // the offending value.
                      setFieldErrors((prev) => {
                        if (!prev.nin && !prev.bvn) return prev;
                        const cleared = { ...prev };
                        if (prev.nin && next.nin !== formData.nin)
                          delete cleared.nin;
                        if (prev.bvn && next.bvn !== formData.bvn)
                          delete cleared.bvn;
                        return cleared;
                      });
                      editForm(next);
                    }}
                    fieldErrors={fieldErrors}
                    onSwitchToAttach={(identifier) => {
                      const kind: "NIN" | "BVN" = fieldErrors.nin
                        ? "NIN"
                        : "BVN";
                      setAttachPrefill({ identifier, kind });
                      setIntent("EXISTING");
                      setFieldErrors({});
                    }}
                    preflight={preflight}
                    onPreflightAttach={handlePreflightAttach}
                    onPreflightViewProfile={handlePreflightViewProfile}
                  />
                )}
                {currentStep === 3 &&
                  (isEdit ? (
                    <Notice
                      tone="info"
                      icon={
                        <InfoCircle
                          size={16}
                          color={semantic.info[700]}
                          variant="Bold"
                        />
                      }
                      title="Directors stay as they are"
                    >
                      Directors can&apos;t be changed while editing a client
                      yet. Saving keeps the directors already on file.
                    </Notice>
                  ) : (
                    <OrgStep3Directors
                      formData={formData}
                      onFormDataChange={editForm}
                      errors={stepErrors}
                      revealKey={attempts}
                    />
                  ))}
                {currentStep === 4 && (
                  <OrgStep4Documents
                    formData={formData}
                    onFormDataChange={editForm}
                    commodityOptions={commodityOptions}
                    documentsLocked={isEdit}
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
                        if (prev.nin && next.nin !== formData.nin)
                          delete cleared.nin;
                        if (prev.bvn && next.bvn !== formData.bvn)
                          delete cleared.bvn;
                        return cleared;
                      });
                      editForm(next);
                    }}
                    commodityOptions={commodityOptions}
                    errors={stepErrors}
                    fieldErrors={fieldErrors}
                    onSwitchToAttach={(identifier) => {
                      // Route the "attach existing instead" link into the
                      // attach tab with the just-typed identifier pre-filled.
                      const kind: "NIN" | "BVN" = fieldErrors.nin
                        ? "NIN"
                        : "BVN";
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
                    onFormDataChange={editForm}
                    errors={stepErrors}
                    // Surface the BE-generated login alias only in edit mode —
                    // we don't have one to show during initial create.
                    loginAlias={
                      isEdit
                        ? (clientDetail?.email ?? initialClient?.email ?? null)
                        : null
                    }
                  />
                )}
                {currentStep === 3 && (
                  <Step3BankDetails
                    formData={formData}
                    onFormDataChange={editForm}
                    errors={stepErrors}
                  />
                )}
                {currentStep === 4 && (
                  <Step4AccountLinking
                    formData={formData}
                    onFormDataChange={editForm}
                  />
                )}
              </>
            )}
          </WizardBody>

          <WizardFooter
            left={
              <Button
                variant="default"
                onClick={currentStep === 1 ? requestClose : handleBack}
                disabled={submitting}
              >
                {currentStep === 1 ? "Cancel" : "Back"}
              </Button>
            }
            hint={`Step ${currentStep} of ${steps.length}`}
            right={
              <Button
                variant="primary"
                onClick={currentStep === 4 ? handleSubmit : handleNext}
                loading={submitting}
                disabled={blockContinue}
              >
                {currentStep === 4
                  ? isEdit
                    ? "Save changes"
                    : "Save and register"
                  : "Continue"}
              </Button>
            }
          />
        </>
      )}

      <ClientCredentialsModal
        opened={Boolean(credentials)}
        clientName={wmClientFullName(toCreatePayload(formData) as WmClient)}
        credentials={credentials}
        onClose={() => {
          setCredentials(null);
          close();
        }}
      />
    </div>
  );
};
