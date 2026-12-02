/**
 * Warehouse-manager portal types.
 * Mirrors the manager-facing /store/v1/manager/* endpoints — the WM's own
 * clients, assigned warehouses, commodity grading parameters and deposits.
 *
 * NOTE: this is distinct from src/api/types/managers.ts, which models the
 * tenant-admin's view of managers under /store/v1/admin/managers/*.
 *
 * Read shapes are kept loose (optional + index signatures) because the
 * backend may surface extra fields or nest things differently across
 * deployments — we render whatever is present rather than hard-failing.
 */

import type { SentLink, SentPasswordLink } from "./auth";
import type { WithdrawalActors } from "./withdrawals";

import { ManagerListMeta } from "./managers";

/* ─────────────────────────── Clients ─────────────────────────── */

export type WmClientStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "SUSPENDED"
  | "PENDING"
  | string;

/**
 * Client classification. The backend takes/returns a free-ish string; we keep
 * a known union for the UI filters but tolerate anything else.
 */
/** The backend's `ClientType`; organisations default to COMPANY. */
export type WmClientType = "FARMER" | "TRADER" | "COMPANY" | "OTHER" | string;

/** A client row as returned by GET /manager/clients. */
export interface WmClient {
  /** Some backends omit `id` and use `clientId` as the UUID identifier. */
  id?: string;
  /** UUID identifier — what /manager/clients/{id} and deposits expect. */
  clientId?: string | null;
  /** Human-readable code, e.g. "CLT-2026-0001". */
  clientCode?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  /** Discrete middle name — recently added to the detail projection. */
  middleName?: string | null;
  /** Pre-joined display name when the backend provides it. */
  name?: string | null;
  /**
   * Login alias (e.g. `firstname.lastname@securestore.com`). The BE
   * generates this at create time; the user never enters it themselves
   * and cannot change it from the edit form. Treat as read-only.
   */
  email?: string | null;
  /**
   * Real mailbox the client provided at registration — where welcome /
   * password-reset / OTP emails land. The edit form's "Email Address"
   * field binds here, NOT to `email`.
   */
  contactEmail?: string | null;
  phoneNumber?: string | null;
  /** Backend detail endpoint returns the phone under `phone`. */
  phone?: string | null;
  type?: WmClientType | null;
  status?: WmClientStatus;
  occupation?: string | null;
  /**
   * Multi-commodity focus. Backend returns an array of `{ id, name }`
   * objects on `GET /manager/clients/:id` and on the create response.
   */
  focusCommodities?: { id: string; name?: string | null }[] | null;
  /**
   * Same data as `focusCommodities` but already projected to a string
   * array — populates the form's multi-select default in one read.
   * Recently added to the detail projection. Prefer this when present.
   */
  focusCommodityIds?: string[] | null;
  /** @deprecated Legacy single-commodity field — kept for tolerance with
   *  responses that pre-date the multi-commodity migration. */
  focusCommodityId?: string | null;
  /** @deprecated Legacy nested form of the single focus commodity. */
  focusCommodity?: string | { id?: string; name?: string } | null;
  residentialAddress?: string | null;
  bank?: {
    accountName?: string | null;
    accountNumber?: string | null;
    bankName?: string | null;
  } | null;
  nextOfKin?: {
    fullName?: string | null;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    relationship?: string | null;
  } | null;

  /* ── Detail-endpoint KYC fields ────────────────────────────────────────
   *
   * Present on `GET /manager/clients/:id` (the full Prisma projection) but
   * absent from the list row. The form's edit mode reads these so the
   * "Update client" drawer can prefill every step instead of just the
   * fields the list happens to ship.
   *
   * All optional and nullable — older clients created before a given
   * field landed will have `null`.
   */
  gender?: string | null;
  dateOfBirth?: string | null;
  nationality?: string | null;
  stateOfOrigin?: string | null;
  state?: string | null;
  lga?: string | null;
  nationalId?: string | null;
  /**
   * Nigerian financial-tier identifiers. 11-digit strings enforced at the
   * BE boundary (regex `/^\d{11}$/`). Each is unique per tenant when set;
   * a mismatch surfaces as a `NIN_ALREADY_IN_USE` / `BVN_ALREADY_IN_USE`
   * 409 on create/update.
   */
  nin?: string | null;
  bvn?: string | null;
  description?: string | null;
  /** Real `/files/<key>` URL from `POST /storage/upload`. */
  profilePhotoUrl?: string | null;
  /** Real `/files/<key>` URL from `POST /storage/upload`. */
  idDocumentUrl?: string | null;
  /** Discriminator for org vs individual; defaults to INDIVIDUAL when null. */
  mode?: WmClientMode | string | null;
  // Aggregates the list/detail endpoints attach
  receiptsCount?: number;
  totalReceipts?: number;
  activeReceipts?: number;
  totalWeightMt?: number;
  /** Canonical field on `/manager/clients` list rows. ISO timestamp, or
   *  `null` when the client has no deposits yet. */
  lastDeposit?: string | null;
  /** @deprecated Legacy alias for `lastDeposit` — kept so older list
   *  responses still render correctly until they're rolled forward. */
  lastDepositAt?: string | null;
  /** Sum of outstanding fees in `currency`. `null` when no fee policy resolves. */
  outstandingFee?: number | null;
  /** ISO 4217 currency code for `outstandingFee` (e.g. "NGN"). */
  currency?: string | null;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

/**
 * Receipt aggregates returned alongside the client detail. The backend
 * surfaces these under `receiptStats` with short keys
 * (`active`/`liened`/`cancelled`/`total`); older/other shapes used the
 * longer keys — we accept both.
 */
export interface WmClientReceiptStats {
  active?: number;
  liened?: number;
  total?: number;
  activeReceipts?: number;
  totalReceipts?: number;
  underLien?: number;
  cancelled?: number;
  activeWeightMt?: number;
  totalWeightMt?: number;
  outstandingFee?: number;
  [key: string]: unknown;
}

export type WmReceiptGroup = "ACTIVE" | "LIENED" | "CANCELLED";

/** A receipt row from GET /manager/clients/{id}/receipts. */
export interface WmClientReceipt {
  id: string;
  receiptNumber?: string | null;
  /** Legacy/alt key — kept for tolerance. */
  receiptCode?: string | null;
  status?: string | null;
  approvalStatus?: string | null;
  grade?: string | number | null;
  group?: WmReceiptGroup | string | null;
  isParent?: boolean;
  supersededAt?: string | null;
  childReceiptIds?: string[];
  commodity?: string | null;
  commodityName?: string | null;
  unit?: string | null;
  warehouse?: string | null;
  quantity?: number | string | null;
  netWeightMt?: number | null;
  rootReceiptId?: string | null;
  parentReceiptId?: string | null;
  dateIssued?: string | null;
  createdAt?: string | null;
  [key: string]: unknown;
}

export interface WmClientReceiptsParams {
  group?: WmReceiptGroup;
  search?: string;
  page?: string | number;
  limit?: string | number;
}

export interface WmClientReceiptsResponse {
  data: WmClientReceipt[];
  meta?: ManagerListMeta;
}

/** GET /manager/clients/stats — top-of-page client aggregates. */
export interface WmClientsStats {
  total?: number;
  active?: number;
  inactive?: number;
  [key: string]: unknown;
}

/**
 * Action items the WM owes against this client. Currently surfaces approved
 * withdrawals waiting on the WM's `/complete` dispatch. Loans go ACTIVE on
 * admin approval and don't need a separate physical-dispatch step.
 */
export interface WmClientActionNeeded {
  /** Count of APPROVED withdrawals awaiting this WM's dispatch. */
  withdrawalDispatches?: number;
  /** Sum for the page-level "Action needed" badge. */
  total?: number;
}

/** GET /manager/clients/{id} — client detail + receipt stats + action items. */
/**
 * Client-side security posture surfaced to the WM so on-behalf transaction
 * screens can branch on 2FA. `transactionPinSet` is informational only —
 * the WM never enters the client's PIN; it's exposed so the UI can
 * communicate that the client has set one and the OTP they're about to
 * read out is the second factor.
 */
export interface WmClientSecurity {
  twoFactorEnabled: boolean;
  transactionPinSet: boolean;
}

export interface WmClientDetail extends WmClient {
  /**
   * `nationalId`, `bank.accountNumber`, the representative's ID number and
   * each director's BVN, NIN and ID number come masked (`*******8901`;
   * mothers' maiden names wholly), B-12. `/kyc` has them in full, for the
   * edit form; everything else shows them masked.
   */
  kycMasked?: boolean;
  /** Primary key used by the backend detail endpoint. */
  receiptStats?: WmClientReceiptStats;
  stats?: WmClientReceiptStats;
  receipts?: WmClientReceipt[];
  /** Outstanding work the WM owes against this client. */
  actionNeeded?: WmClientActionNeeded;
  /** Client's 2FA / PIN state — drives the OTP gate on WM on-behalf flows. */
  security?: WmClientSecurity;
}

export interface WmClientListParams {
  search?: string;
  type?: string;
  status?: string;
  page?: string | number;
  limit?: string | number;
}

export interface WmClientListStats {
  total?: number;
  active?: number;
  inactive?: number;
  suspended?: number;
  newlyRegistered?: number;
  [key: string]: unknown;
}

export interface WmClientListResponse {
  data: WmClient[];
  meta?: ManagerListMeta;
  stats?: WmClientListStats;
}

/* ── Client creation mode (INDIVIDUAL vs ORGANIZATION) ───────────────────
 *
 * Backend gates the corporate-onboarding fields behind `mode=ORGANIZATION`.
 * Omitting `mode` defaults to `INDIVIDUAL`, preserving the existing flow.
 *
 * For ORGANIZATION clients:
 *   - firstName / lastName at the top level are the Authorised
 *     Representative — the User row & system login email derive from these.
 *   - `companyName` becomes the client's display name in the UI.
 *   - directors[] use FE-assigned `ref` keys so director-scoped documents
 *     can reference them before the rows have ids.
 */
export type WmClientMode = "INDIVIDUAL" | "ORGANIZATION";

export type WmOrgCompanyCategory =
  | "PARTNERSHIP"
  | "PLC"
  | "LLC"
  | "COOPERATIVE"
  | "OTHER";

export type WmOrgMaritalStatus =
  | "SINGLE"
  | "MARRIED"
  | "DIVORCED"
  | "WIDOWED"
  | string;

export type WmOrgIdType =
  | "NIN"
  | "INTERNATIONAL_PASSPORT"
  | "DRIVERS_LICENSE"
  | "VOTERS_CARD"
  | string;

export type WmOrgGender = "MALE" | "FEMALE" | string;

export type WmOrgDocumentType =
  | "CERTIFICATE_OF_INCORPORATION"
  | "MEMORANDUM_AND_ARTICLES"
  | "CAC_FORM_2_OR_7"
  | "TIN_CERTIFICATE"
  | "BOARD_RESOLUTION"
  | "COMPANY_UTILITY_BILL"
  | "PASSPORT_PHOTO"
  | "MEANS_OF_ID"
  | "UTILITY_BILL";

export type WmOrgDocumentScope = "COMPANY" | "REPRESENTATIVE" | "DIRECTOR";

export interface WmOrgDirectorPayload {
  /** FE-assigned key so DIRECTOR-scoped documents can link before ids exist. */
  ref: string;
  firstName: string;
  lastName: string;
  otherNames?: string;
  designation?: string;
  residentialAddress?: string;
  phoneNumber?: string;
  email?: string;
  mothersMaidenName?: string;
  gender?: WmOrgGender;
  dateOfBirth?: string;
  nationality?: string;
  stateOfOrigin?: string;
  maritalStatus?: WmOrgMaritalStatus;
  bvn?: string;
  nin?: string;
  idType?: WmOrgIdType;
  idNumber?: string;
  idIssueDate?: string;
  idExpiryDate?: string;
}

export interface WmOrgDocumentPayload {
  type: WmOrgDocumentType;
  scope: WmOrgDocumentScope;
  /** Required when scope === "DIRECTOR" — matches a director's `ref`. */
  directorRef?: string;
  url: string;
}

/**
 * Create payload — mirrors POST /manager/clients. Optional fields are omitted
 * by sanitize before send, so empty form inputs don't overwrite with "".
 *
 * Omitting `mode` defaults to INDIVIDUAL on the backend. ORGANIZATION
 * requires the corporate block (company info + representative KYC +
 * directors[] + documents[]).
 */
export interface CreateWmClientPayload {
  mode?: WmClientMode;
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber?: string;
  gender?: string;
  dateOfBirth?: string;
  type?: WmClientType;
  occupation?: string;
  description?: string;
  nationality?: string;
  stateOfOrigin?: string;
  lga?: string;
  nationalId?: string;
  /**
   * Nigerian financial-tier identifiers. The BE regex `/^\d{11}$/` rejects
   * anything else with a 400. Optional at the payload level — the create
   * form can save a draft without KYC — but if provided, uniqueness is
   * enforced per tenant. A duplicate surfaces as a structured 409:
   * `{ code: "NIN_ALREADY_IN_USE" | "BVN_ALREADY_IN_USE", field, existingClientCode }`.
   */
  nin?: string;
  bvn?: string;
  residentialAddress?: string;
  /** New multi-commodity payload field — array of commodity UUIDs. */
  focusCommodityIds?: string[];
  profilePhotoUrl?: string;
  idDocumentUrl?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankName?: string;
  nokFullName?: string;
  nokAddress?: string;
  nokPhone?: string;
  nokEmail?: string;
  nokRelationship?: string;

  /* ── ORGANIZATION-only ─────────────────────────────────────────────── */
  rcNumber?: string;
  companyName?: string;
  companyCategory?: WmOrgCompanyCategory;
  /** Required when companyCategory = OTHER (backend rejects with 400 if missing). */
  companyCategoryOther?: string;
  dateOfIncorporation?: string;
  natureOfBusiness?: string;
  sectorIndustry?: string;
  businessAddress?: string;
  tin?: string;

  representativeDesignation?: string;
  otherNames?: string;
  mothersMaidenName?: string;
  maritalStatus?: WmOrgMaritalStatus;
  idType?: WmOrgIdType;
  idNumber?: string;
  idIssueDate?: string;
  idExpiryDate?: string;

  directors?: WmOrgDirectorPayload[];
  documents?: WmOrgDocumentPayload[];
}

/**
 * `PATCH /manager/clients/{id}` payload.
 *
 * Immutable at the BE: `email` (the system-generated login alias),
 * `gender`, and `dateOfBirth`. Everything else the DTO accepts is
 * patchable — including `profilePhotoUrl` and `idDocumentUrl`, which
 * were re-added by the BE so the WM edit form can replace the photo /
 * ID scan on the client's behalf. The service mirrors an updated
 * `profilePhotoUrl` onto both the `User` row (where `/me` reads from)
 * and the `ClientProfile` row so both surfaces stay in sync.
 */
export type UpdateWmClientPayload = Partial<
  Omit<CreateWmClientPayload, "email" | "gender" | "dateOfBirth">
>;

/* ─────────────────── Multi-warehouse client attach ────────────────── */

/**
 * `POST /manager/clients/lookup { identifier, warehouseId? }`.
 *
 * The BE returns a uniform shape regardless of hit/miss/out-of-scope
 * plus a 200 ms wall-clock floor and 10-per-minute rate limit — anti-
 * probing hardening so an operator can't enumerate NIN/BVN existence
 * by response timing or error shape. Handle the four semantic states
 * on the FE by branching on the booleans and `identity`:
 *
 *   - existsInScope=true                → client is already in this WM's list.
 *                                         Offer "View client" instead of attach.
 *   - existsElsewhere=true, canAttach=true → client is in the tenant but not
 *                                            in this WM's scope. Show the
 *                                            preview card + Attach CTA.
 *   - identity=null                     → not found (or found but the BE
 *                                          chose not to reveal). Offer a
 *                                          fall-through to "register as new".
 *
 * `presentInOtherWarehouses` counts warehouses (attachments + receipt
 * presence) EXCLUDING the passed `warehouseId`, so the number reads as
 * "other warehouses" from the requesting WM's perspective.
 */
export interface WmClientLookupResponse {
  existsInScope: boolean;
  existsElsewhere: boolean;
  canAttach: boolean;
  identity: null | {
    id: string;
    clientCode: string;
    name: string;
    type: string;
  };
  presentInOtherWarehouses: number;
}

export interface WmAttachClientPayload {
  /** User id of the client — take from `WmClientLookupResponse.identity.id`. */
  clientId: string;
  /** Optional free-text note ("moved from Lagos to Ibadan branch"). */
  reason?: string;
}

/**
 * Rows from `POST /manager/warehouses/:warehouseId/clients/attach`. The
 * BE includes the joined client / warehouse / attachedBy sub-records to
 * save the FE a follow-up fetch; we type them liberally to tolerate future
 * projection changes.
 */
export interface WmClientAttachmentRecord {
  id: string;
  clientId: string;
  warehouseId: string;
  attachedById: string;
  reason?: string | null;
  detachedAt?: string | null;
  createdAt?: string;
  client?: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    clientProfile?: { clientCode?: string | null; type?: string | null };
  };
  warehouse?: { id: string; name: string; code?: string | null };
  attachedBy?: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    managerCode?: string | null;
  };
  [key: string]: unknown;
}

/**
 * Structured error codes the WM client mutations may return. Keep in sync
 * with the BE `ConflictException` payloads so `extractWmClientConflict`
 * can surface field-level errors on the create/edit form.
 */
export const WM_CLIENT_ERR = {
  NIN_ALREADY_IN_USE: "NIN_ALREADY_IN_USE",
  BVN_ALREADY_IN_USE: "BVN_ALREADY_IN_USE",
  CLIENT_ALREADY_ATTACHED: "CLIENT_ALREADY_ATTACHED",
} as const;

export type WmClientErrCode = (typeof WM_CLIENT_ERR)[keyof typeof WM_CLIENT_ERR];

export interface WmClientConflict {
  code: WmClientErrCode;
  field?: "nin" | "bvn";
  message?: string;
  existingClientCode?: string;
  attachmentId?: string;
}

/**
 * Pull the structured conflict payload out of an axios error. The BE
 * ships the code / field / message under either the flat body or a
 * nested `error`/`data` envelope — try both. Returns `null` when the
 * error isn't a recognised conflict so callers can fall through to a
 * generic toast.
 */
export const extractWmClientConflict = (err: unknown): WmClientConflict | null => {
  if (!err || typeof err !== "object") return null;
  const anyErr = err as {
    response?: { status?: number; data?: unknown };
    status?: number;
    data?: unknown;
  };
  const status = anyErr.response?.status ?? anyErr.status;
  if (status !== 409) return null;
  const raw = anyErr.response?.data ?? anyErr.data;
  const candidates: unknown[] = [
    raw,
    (raw as { error?: unknown } | null)?.error,
    (raw as { data?: unknown } | null)?.data,
    (raw as { responseData?: unknown } | null)?.responseData,
  ];
  for (const c of candidates) {
    if (!c || typeof c !== "object") continue;
    const obj = c as Record<string, unknown>;
    const code = obj.code;
    if (
      code === WM_CLIENT_ERR.NIN_ALREADY_IN_USE ||
      code === WM_CLIENT_ERR.BVN_ALREADY_IN_USE ||
      code === WM_CLIENT_ERR.CLIENT_ALREADY_ATTACHED
    ) {
      return {
        code,
        field:
          obj.field === "nin" || obj.field === "bvn"
            ? (obj.field as "nin" | "bvn")
            : undefined,
        message:
          typeof obj.message === "string"
            ? obj.message
            : typeof obj.message === "object" && obj.message
            ? String(
                (obj.message as { toString?: () => string }).toString?.() ?? ""
              )
            : undefined,
        existingClientCode:
          typeof obj.existingClientCode === "string"
            ? obj.existingClientCode
            : undefined,
        attachmentId:
          typeof obj.attachmentId === "string" ? obj.attachmentId : undefined,
      };
    }
  }
  return null;
};

/**
 * Sign-in details from POST /manager/clients: the login email, the client
 * code, and where the link to set a password went. No password: the client
 * sets their own (SEC-09). Loose because the backend may nest under
 * `credentials` or flatten onto the root.
 */
export interface WmClientCredentials {
  clientId?: string;
  loginEmail?: string;
  email?: string;
  clientCode?: string;
  /** From the response root: null when the email couldn't be sent. */
  invite?: SentLink | null;
  [key: string]: unknown;
}

export interface CreateWmClientResponse {
  client?: WmClient;
  credentials?: WmClientCredentials;
  /** Where the link to set a password went; null when the email couldn't
   *  be sent (send another with POST /manager/clients/:id/password-link). */
  invite?: SentLink | null;
  // Some backends flatten credentials onto the response root.
  loginEmail?: string;
  email?: string;
  clientId?: string;
  clientCode?: string;
  [key: string]: unknown;
}

/** POST /manager/clients/:id/password-link: another link to set a
 *  password, an invite or a reset. Audited. */
export interface WmClientPasswordLinkResponse {
  passwordLink: SentPasswordLink;
}

/**
 * GET /manager/clients/:id/kyc: the identifiers the detail masks, in full,
 * for the edit form (B-12). Same scope as the detail; every read is
 * audited. `idNumber` and `mothersMaidenName` are the representative's.
 */
export interface WmClientKyc {
  nationalId: string | null;
  bankAccountNumber: string | null;
  idNumber: string | null;
  mothersMaidenName: string | null;
  directors: {
    id: string;
    bvn: string | null;
    nin: string | null;
    idNumber: string | null;
    mothersMaidenName: string | null;
  }[];
}

/** Whether a value is one of the detail's masked placeholders: all but the
 *  last 4 characters starred (`*******8901`), or every one for a mother's
 *  maiden name. The backend ignores one sent back unchanged. */
export const isMaskedIdentifier = (value?: string | null): boolean =>
  typeof value === "string" && /^\*{4,}[^*]{0,4}$/.test(value);

/* ─────────────────── Warehouses + commodities ────────────────── */

export interface WmAcceptedCommodity {
  /** The id used everywhere downstream (deposits, grading params). */
  id: string;
  commodityId?: string;
  name?: string | null;
  commodity?: string | null;
  code?: string | null;
  unitOfMeasure?: string | null;
  gradingLogic?: string | null;
  numberOfGrades?: number | null;
  [key: string]: unknown;
}

/** GET /manager/warehouses — warehouses assigned to the current manager. */
export interface WmWarehouse {
  id: string;
  name: string;
  code?: string | null;
  location?: string | null;
  state?: string | null;
  address?: string | null;
  capacityMt?: number | null;
  utilizedMt?: number | null;
  status?: string | null;
  acceptedCommodities?: WmAcceptedCommodity[];
  commodities?: WmAcceptedCommodity[];
  [key: string]: unknown;
}

/* ─────────────────── Commodity grading params ────────────────── */

export interface WmGradingParameter {
  id: string;
  name: string;
  unit: string;
  isDefective: boolean;
  thresholds: Record<string, number>;
  [key: string]: unknown;
}

/** GET /manager/commodities/{id}/grading-parameters */
export interface WmCommodityGradingParameters {
  commodityId: string;
  commodity?: string;
  unitOfMeasure?: string;
  gradingLogic?: string;
  numberOfGrades?: number;
  parameters: WmGradingParameter[];
}

/* ───────────────────────── Deposits ──────────────────────────── */

/**
 * POST /manager/deposits/preview-grading — stateless scoring of a candidate
 * deposit. Same `measurements` shape as `CreateWmDepositPayload` so the FE
 * can pass the in-progress form values through verbatim. Backend writes
 * nothing — pure scoring against the commodity's configured parameters.
 */
export interface WmDepositPreviewGradingPayload {
  commodityId: string;
  measurements: Record<string, number>;
}

export interface WmDepositPreviewParameterResult {
  name: string;
  value: number;
  /** Resolved grade band for the value, or "REJECTED" when no band accepts it. */
  grade: string;
  withinThreshold: boolean;
}

export interface WmDepositPreviewGradingResponse {
  commodityId: string;
  commodity?: string;
  numberOfGrades?: number;
  /** "Grade N" when accepted, "REJECTED" when any parameter fails. */
  computedGrade: string;
  /** Convenience flag — `false` when any per-parameter result fails. */
  acceptable: boolean;
  totalDefectivePct?: number;
  standardDeductionPct?: number;
  perParameter: WmDepositPreviewParameterResult[];
  /** Present (and populated) only when `acceptable === false`. */
  failingParameters?: string[];
}

export interface CreateWmDepositPayload {
  clientId: string;
  commodityId: string;
  warehouseId: string;
  quantity: number;
  /** Keyed by grading-parameter id (from the grading-parameters endpoint). */
  measurements: Record<string, number>;
  /** Optional — backend computes grade from measurements; sent if known. */
  grade?: string;
  dateOfDeposit?: string;
}

/**
 * PATCH /manager/deposits/:receiptId  (WM-side)
 * PATCH /admin/receipts/:receiptId/deposit-edit  (TA-side, same body)
 *
 * Every field is optional — send only what's changing. `editReason` is the
 * audit row's free-text justification and should accompany any non-trivial
 * change so the ActivityLog row is searchable. State + role gate which
 * fields the server actually accepts (see `canEditDepositField`).
 */
export interface EditDepositPayload {
  quantity?: number;
  commodityId?: string;
  warehouseId?: string;
  /** Manual grade override — wins over recomputed measurements. */
  grade?: string;
  dateOfDeposit?: string;
  /** Keyed by grading-parameter id; re-scores when `grade` is omitted. */
  measurements?: Record<string, number>;
  editReason?: string;
}

/**
 * Response shape shared by both deposit-edit endpoints. `changedFields`
 * tells the FE which cells to repaint without refetching; a no-op edit
 * (caller sent identical values) returns the same shape minus
 * `changedFields` and with the "No changes to apply." message.
 */
export interface EditDepositResponse {
  receiptId: string;
  receiptNumber?: string;
  status: string;
  approvalStatus?: string;
  /** Present only on a real edit — omitted on no-op responses. */
  changedFields?: string[];
  message?: string;
}

/** Loose — the created (PENDING_APPROVAL) receipt. */
export interface WmDeposit {
  id: string;
  receiptCode?: string | null;
  status?: string | null;
  grade?: string | number | null;
  gradingScores?: Record<string, unknown> | null;
  measurementsById?: Record<string, number> | null;
  /** `POST /manager/deposits` answers with the new receipt's summary. */
  receiptId?: string;
  receiptNumber?: string;
  approvalStatus?: string | null;
  /** The scorer's label, e.g. "Grade 2". */
  computedGrade?: string;
  quantity?: number;
  [key: string]: unknown;
}

/* ───────────────────────── Helpers ───────────────────────────── */

/** For individuals; organisations pick from `WM_ORG_CLIENT_TYPE_OPTIONS`. */
export const WM_CLIENT_TYPE_OPTIONS: { value: WmClientType; label: string }[] =
  [
    { value: "FARMER", label: "Farmer" },
    { value: "TRADER", label: "Trader" },
    { value: "OTHER", label: "Other" },
  ];

export const WM_ORG_CLIENT_TYPE_OPTIONS: {
  value: WmClientType;
  label: string;
}[] = [
  { value: "COMPANY", label: "Company" },
  { value: "FARMER", label: "Farming business or cooperative" },
  { value: "TRADER", label: "Trading business" },
  { value: "OTHER", label: "Other" },
];

export const WM_CLIENT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
  PENDING: "Pending",
};

export const wmClientFullName = (c: WmClient): string => {
  if (c.name && c.name.trim()) return c.name.trim();
  return [c.firstName, c.lastName]
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(" ")
    .trim();
};

/** Human-readable code for display (e.g. "CLT-2026-0001"). Never falls
 *  back to the UUID — a missing code renders as a dash. */
export const wmClientCode = (c: WmClient): string =>
  (c.clientCode || "—") as string;

/**
 * Stable UUID identifier used for routing, query keys, detail fetch and
 * deposits. Backend may surface it as `id` or `clientId`.
 */
export const wmClientId = (c: WmClient): string =>
  (c.id || c.clientId || "") as string;

/** ISO timestamp of the client's most recent deposit, accepting both the
 *  current (`lastDeposit`) and legacy (`lastDepositAt`) field names. */
export const wmClientLastDeposit = (c: WmClient): string | null =>
  c.lastDeposit ?? c.lastDepositAt ?? null;

/** Currency-aware formatter for a client's outstanding-fee row cell. Falls
 *  back to a "—" string when the fee is null and to the ₦ symbol when the
 *  currency code isn't set. */
export const wmClientOutstandingFee = (c: WmClient): string => {
  if (typeof c.outstandingFee !== "number") return "—";
  const code = (c.currency ?? "NGN").toUpperCase();
  const symbol =
    code === "USD" ? "$" : code === "EUR" ? "€" : code === "GBP" ? "£" : "₦";
  return `${symbol}${c.outstandingFee.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Normalise whatever shape the create endpoint returns into a single
 * credentials object — nested under `credentials` or flattened on the root.
 * The human code / id and the `invite` live on the response root, so merge
 * them in.
 */
export const extractWmClientCredentials = (
  res: CreateWmClientResponse | undefined
): WmClientCredentials | null => {
  if (!res) return null;

  const root: Partial<WmClientCredentials> = { invite: res.invite ?? null };
  if (typeof res.clientCode === "string") root.clientCode = res.clientCode;
  if (typeof res.clientId === "string") root.clientId = res.clientId;

  if (res.credentials && typeof res.credentials === "object") {
    return { ...root, ...res.credentials };
  }

  const { loginEmail, email, clientCode } = res;
  if (loginEmail || email || clientCode) {
    return { ...root, loginEmail, email, clientCode };
  }
  return null;
};

/** Accepted commodities live under either key depending on backend. */
export const warehouseCommodities = (
  w?: WmWarehouse | null
): WmAcceptedCommodity[] => {
  if (!w) return [];
  if (Array.isArray(w.acceptedCommodities) && w.acceptedCommodities.length) {
    return w.acceptedCommodities;
  }
  if (Array.isArray(w.commodities)) return w.commodities;
  return [];
};

/* ───────────────── Receipt detail (node + lineage + ledger) ─────────────────
 * GET /manager/receipts/{id}
 * "Explicit receipt detail: node + provenance (path-to-root) + descendants
 *  + ledger timeline". Shapes kept loose pending the confirmed payload.
 */

export interface WmReceiptWarehouseRef {
  name?: string | null;
  location?: string | null;
}

export interface WmReceiptOwnerRef {
  id?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}

/**
 * A receipt node anywhere in the lineage tree. Declared standalone (not
 * `Omit<WmClientReceipt>`) because TS `Omit` over a type with a string
 * index signature collapses every named property to `unknown`.
 */
export interface WmReceiptNode {
  id?: string;
  receiptNumber?: string | null;
  receiptCode?: string | null;
  status?: string | null;
  approvalStatus?: string | null;
  group?: string | null;
  isParent?: boolean;
  supersededAt?: string | null;
  quantity?: number | string | null;
  commodity?: string | null;
  /** On the detail: the ids the deposit-edit form picks from. */
  commodityId?: string | null;
  commodityName?: string | null;
  unit?: string | null;
  grade?: string | number | null;
  /** Backend returns a nested object on detail; a string elsewhere. */
  warehouse?: string | WmReceiptWarehouseRef | null;
  warehouseId?: string | null;
  owner?: WmReceiptOwnerRef | null;
  clientName?: string | null;
  clientCode?: string | null;
  rootReceiptId?: string | null;
  parentReceiptId?: string | null;
  createdAt?: string | null;
  depth?: number | null;
  [key: string]: unknown;
}

export interface WmReceiptProvenance {
  rootReceiptId?: string | null;
  parentReceiptId?: string | null;
  pathToRoot?: WmReceiptNode[];
}

export interface WmReceiptOrigin {
  sourceTxnType?: string | null;
  sourceTxnId?: string | null;
  sourceEvent?: { id?: string | null; eventType?: string | null } | null;
}

/** A single ledger / timeline entry on a receipt. */
export interface WmLedgerEntry {
  id?: string;
  eventType?: string | null;
  txnType?: string | null;
  txnId?: string | null;
  action?: string | null;
  type?: string | null;
  status?: string | null;
  description?: string | null;
  message?: string | null;
  actor?: string | null;
  actorRole?: string | null;
  quantity?: number | string | null;
  occurredAt?: string | null;
  createdAt?: string | null;
  timestamp?: string | null;
  metadata?: unknown;
  [key: string]: unknown;
}

export interface WmReceiptDetail extends WmReceiptNode {
  /** Some backends wrap the focused receipt; most return it inline. */
  node?: WmReceiptNode;
  receipt?: WmReceiptNode;
  /** Object on this backend ({ rootReceiptId, parentReceiptId, pathToRoot }). */
  provenance?: WmReceiptProvenance | WmReceiptNode[];
  pathToRoot?: WmReceiptNode[];
  ancestors?: WmReceiptNode[];
  origin?: WmReceiptOrigin;
  /** Receipts derived from this one. */
  descendants?: WmReceiptNode[];
  children?: WmReceiptNode[];
  /** Ledger / state-transition timeline. */
  timeline?: WmLedgerEntry[];
  ledger?: WmLedgerEntry[];
  ledgerTimeline?: WmLedgerEntry[];
}

/* ───────────────────── Client unified transactions ─────────────────────
 * GET /manager/clients/{id}/transactions?type=DEPOSIT|WITHDRAWAL|LOAN|TRADE
 */

export type WmTransactionType =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "LOAN"
  | "TRADE"
  | string;

export interface WmClientTransaction {
  id: string;
  type?: WmTransactionType | null;
  reference?: string | null;
  receiptNumber?: string | null;
  receiptId?: string | null;
  commodity?: string | null;
  warehouse?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
  grade?: string | number | null;
  amount?: number | string | null;
  direction?: "IN" | "OUT" | string | null;
  status?: string | null;
  createdAt?: string | null;
  date?: string | null;
  [key: string]: unknown;
}

export interface WmClientTransactionsParams {
  type?: WmTransactionType;
  page?: string | number;
  limit?: string | number;
}

export interface WmClientTransactionsResponse {
  data: WmClientTransaction[];
  meta?: ManagerListMeta;
}

/* ─────────────────────────── Withdrawals ───────────────────────────
 * GET /manager/withdrawals (?tab, ?status, ?search, ?page, ?limit)
 * GET /manager/withdrawals/{id}   GET /manager/withdrawals/stats
 */

/**
 * FE-side tab key. "approved" is a UI-only tab that the page translates
 * to `status=APPROVED` on the wire (the backend's `tab` param only knows
 * the canonical three; `status` is the real filter).
 */
export type WmWithdrawalTab = "all" | "pending" | "approved" | "completed";

export interface WmWithdrawal {
  id: string;
  withdrawalNumber?: string | null;
  withdrawalCode?: string | null;
  reference?: string | null;
  receiptNumber?: string | null;
  receiptId?: string | null;
  clientName?: string | null;
  clientCode?: string | null;
  name?: string | null;
  commodity?: string | null;
  warehouse?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
  grade?: string | number | null;
  netWeightMt?: number | null;
  status?: string | null;
  requestedAt?: string | null;
  requestDate?: string | null;
  createdAt?: string | null;
  /** Storage fee components on the row — provisional at request, final at dispatch. */
  storageFee?: number;
  handlingFee?: number;
  totalFee?: number;
  currency?: string;
  /** Non-null once dispatch has billed the row. */
  feesBilledAt?: string | null;
  [key: string]: unknown;
}

/** Final fees the dispatch endpoint computes and returns on success. */
export interface WmWithdrawalFinalFees {
  storageFee?: number;
  handlingFee?: number;
  /** What the client paid; the fee no longer changes at dispatch. */
  totalFee?: number;
  paidAmount?: number | null;
  /** Owed on top when the goods left after `feeLockedThrough`. The
   *  warehouse collects it; it doesn't hold up the dispatch. */
  lateFee?: number | null;
  feeLockedThrough?: string | null;
  billedAt?: string | null;
  policy?: {
    id?: string;
    feeType?: string;
    rate?: number;
    billingFrequency?: string;
    gracePeriodDays?: number;
    latePenaltyPct?: number;
    currency?: string;
    scope?: string;
  } | null;
}

/** POST /manager/withdrawals/:id/dispatch */
export interface WmDispatchResponse {
  withdrawal?: { id: string; reference?: string; status?: string; quantity?: number };
  finalFees?: WmWithdrawalFinalFees;
}

export interface WmWithdrawalListParams {
  tab?: WmWithdrawalTab;
  status?: string;
  search?: string;
  page?: string | number;
  limit?: string | number;
}

export interface WmWithdrawalListResponse {
  data: WmWithdrawal[];
  meta?: ManagerListMeta;
}

/** GET /manager/withdrawals/stats — all / pending / approved / completed / rejected. */
export interface WmWithdrawalStats {
  all?: number;
  total?: number;
  pending?: number;
  approved?: number;
  completed?: number;
  rejected?: number;
  [key: string]: unknown;
}

/** `client` on the withdrawal detail. */
export interface WmWithdrawalClientRef {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  /** The generated login alias, not the client's own mailbox. */
  email?: string | null;
  [key: string]: unknown;
}

/** `receipt` on the withdrawal detail: the receipt it draws from, with the
 *  commodity and warehouse by name. It carries no quantity or unit. */
export interface WmWithdrawalReceiptRef {
  id: string;
  receiptNumber?: string | null;
  commodity?: string | null;
  grade?: string | null;
  warehouse?: string | null;
  status?: string | null;
  [key: string]: unknown;
}

/** `ledgerTrail` on the withdrawal detail: the withdrawal's own ledger
 *  events, oldest first. Null until payment places the hold. */
export interface WmWithdrawalLedgerTrail {
  txnType?: string | null;
  txnId?: string | null;
  rootReceiptId?: string | null;
  /** The receipt the first event acted on. */
  actedOn?: WmReceiptNode | null;
  /** What the events made: the held lot, the rest, and the lot once gone. */
  created?: {
    held?: WmReceiptNode | null;
    remainder?: WmReceiptNode | null;
    terminal?: WmReceiptNode | null;
  } | null;
  events?: WmLedgerEntry[];
}

/**
 * GET /manager/withdrawals/{id} as the backend sends it. Unlike the list
 * row, the receipt and client are nested, `receiptLineage` is the receipt's
 * own detail rather than a list, and the ledger events sit inside
 * `ledgerTrail`. The detail hook flattens it into `WmWithdrawalDetailView`.
 */
export interface WmWithdrawalDetail {
  id: string;
  reference?: string | null;
  status?: string | null;
  quantity?: number | string | null;
  reason?: string | null;
  plannedDate?: string | null;
  storageFee?: number;
  handlingFee?: number;
  totalFee?: number;
  currency?: string;
  /* The payment record, set when payment is confirmed (batch 2D). */
  paidAmount?: number | null;
  paidAt?: string | null;
  /** The fee covers storage to here; dispatching later adds a late fee. */
  feeLockedThrough?: string | null;
  /** Set at dispatch when the goods left after `feeLockedThrough`. */
  lateFee?: number | null;
  approvedAt?: string | null;
  dispatchedAt?: string | null;
  rejectionReason?: string | null;
  /** Who did what (AUD-01). */
  actors?: WithdrawalActors;
  client?: WmWithdrawalClientRef | null;
  receipt?: WmWithdrawalReceiptRef | null;
  /** The detail of the receipt it draws from (the held lot once paid), as
   *  GET /manager/receipts/{id} returns it. Null if that read fails. */
  receiptLineage?: WmReceiptDetail | null;
  ledgerTrail?: WmWithdrawalLedgerTrail | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  [key: string]: unknown;
}

/** The withdrawal detail with its nested fields flattened for display. */
export interface WmWithdrawalDetailView extends WmWithdrawalDetail {
  receiptNumber: string | null;
  clientName: string | null;
  commodity: string | null;
  /** The commodity's unit; only the receipt detail carries it. */
  unit: string | null;
  grade: string | null;
  /** Root → … → the receipt the withdrawal draws from. */
  lineage: WmReceiptNode[];
  ledger: WmLedgerEntry[];
}

/* ─────────────────── Transaction reports (manager-wide) ───────────────────
 * GET /manager/transactions (?type, ?search, ?page, ?limit)
 * GET /manager/transactions/{type}/{id}  — record + lineage + ledger trail
 * GET /manager/transactions/stats        — total / deposit / pledges / dispatches
 */

export interface WmTransactionReport {
  id: string;
  transactionId?: string | null;
  reference?: string | null;
  status?: string | null;
  clientId?: string | null;
  clientName?: string | null;
  name?: string | null;
  counterparty?: string | null;
  date?: string | null;
  createdAt?: string | null;
  type?: WmTransactionType | null;
  commodity?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
  receiptNumber?: string | null;
  receiptId?: string | null;
  [key: string]: unknown;
}

export interface WmTransactionReportParams {
  type?: WmTransactionType;
  search?: string;
  page?: string | number;
  limit?: string | number;
}

export interface WmTransactionReportListResponse {
  data: WmTransactionReport[];
  meta?: ManagerListMeta;
}

/** GET /manager/transactions/stats — top-of-page cards. */
export interface WmTransactionStats {
  totalTransaction?: number;
  totalDeposit?: number;
  totalPledges?: number;
  totalDispatches?: number;
  total?: number;
  deposit?: number;
  pledges?: number;
  dispatches?: number;
  withdrawal?: number;
  [key: string]: unknown;
}

/**
 * GET /manager/transactions/{type}/{id}
 * Returns a receipt-detail-shaped record (provenance + descendants +
 * timeline), so it carries the same lineage fields as WmReceiptDetail.
 */
export interface WmTransactionDetail extends WmTransactionReport {
  record?: Record<string, unknown>;
  approvalStatus?: string | null;
  group?: string | null;
  owner?: WmReceiptOwnerRef | null;
  warehouse?: string | WmReceiptWarehouseRef | null;
  origin?: WmReceiptOrigin;
  provenance?: WmReceiptProvenance | WmReceiptNode[];
  pathToRoot?: WmReceiptNode[];
  descendants?: WmReceiptNode[];
  receiptLineage?: WmReceiptNode[];
  lineage?: WmReceiptNode[];
  receipt?: WmReceiptNode;
  amount?: number | string | null;
  ledger?: WmLedgerEntry[];
  ledgerTrail?: WmLedgerEntry[];
  timeline?: WmLedgerEntry[];
}

/* ─────────────────────────── Commodities ───────────────────────────
 * GET /manager/commodities            — list (+ active volume), filters
 * GET /manager/commodities/{id}       — detail + summary
 */

export interface WmCommodity {
  id: string;
  name?: string | null;
  commodity?: string | null;
  unitOfMeasure?: string | null;
  unit?: string | null;
  activeVolume?: number | null;
  totalVolume?: number | null;
  [key: string]: unknown;
}

export interface WmCommodityListResponse {
  data: WmCommodity[];
  meta?: ManagerListMeta;
}

export interface WmCommodityDetail extends WmCommodity {
  summary?: {
    /** Everything in the warehouse, held or not (batch 2C). */
    total?: number;
    /** Free to withdraw, pledge or trade. */
    available?: number;
    /** Under a pending pledge or a lien. */
    pledged?: number;
    withdrawn?: number;
    loaned?: number;
    traded?: number;
    [key: string]: unknown;
  };
  total?: number;
  withdrawn?: number;
  loaned?: number;
  traded?: number;
}

/* ───────── Commodity Management — receipts table + overview ─────────
 * GET /manager/commodity-receipts  (registered-receipt table)
 * GET /manager/commodity-stats     (overview cards)
 * Shapes kept loose pending the confirmed payloads.
 */

export interface WmCommodityReceipt {
  id: string;
  receiptNumber?: string | null;
  receiptCode?: string | null;
  receiptId?: string | null;
  clientName?: string | null;
  name?: string | null;
  commodity?: string | null;
  commodityName?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
  netWeightMt?: number | null;
  grade?: string | number | null;
  status?: string | null;
  group?: string | null;
  dateIssued?: string | null;
  createdAt?: string | null;
  [key: string]: unknown;
}

export interface WmCommodityReceiptsParams {
  search?: string;
  status?: string;
  commodity?: string;
  commodityId?: string;
  page?: string | number;
  limit?: string | number;
}

export interface WmCommodityReceiptsResponse {
  data: WmCommodityReceipt[];
  meta?: ManagerListMeta;
}

/**
 * Per-unit / per-commodity quantity rows. The backend no longer conflates
 * mixed units into a single number — instead it returns the raw breakdown
 * and the frontend renders it honestly ("100 MT · 20 kg").
 */
export interface WmUnitQty {
  unit?: string;
  quantity?: number;
}

export interface WmCommodityQty extends WmUnitQty {
  commodityId?: string;
  name?: string;
}

export interface WmTotalVolume {
  byUnit?: WmUnitQty[];
  byCommodity?: WmCommodityQty[];
  deltaByUnit?: WmUnitQty[];
}

export interface WmValueDelta {
  value?: number;
  deltaLast2Months?: number;
}

/** GET /manager/commodity-stats — Total volume / deposit / withdrawal. */
export interface WmCommodityStats {
  totalVolume?: WmTotalVolume;
  totalDeposits?: WmValueDelta;
  totalWithdrawals?: WmValueDelta;
  // Legacy scalar fallbacks kept for tolerance during the rollout.
  totalVolumeMt?: number;
  totalDeposit?: number;
  totalWithdrawal?: number;
  unitOfMeasure?: string | null;
  [key: string]: unknown;
}

/* ─────────────────────── WM Dashboard ───────────────────────
 * GET /manager/dashboard — live, warehouse-scoped, DB-derived.
 */

export interface WmDashboardCard {
  value?: number;
  deltaLast2Months?: number;
}

export interface WmDashboard {
  cards?: {
    totalClients?: WmDashboardCard;
    /** Per-unit/per-commodity breakdown (replaces the old single MT number). */
    totalCommodity?: WmTotalVolume;
    /** Legacy single-MT field kept for tolerance during rollout. */
    totalCommodityMt?: WmDashboardCard;
    underLien?: WmDashboardCard;
    pendingWithdrawal?: WmDashboardCard;
  };
  receiptStatusOverview?: {
    active?: number;
    liened?: number;
    cancelled?: number;
  };
  storageDistribution?: {
    commodity?: string;
    unit?: string;
    quantity?: number;
    /** Legacy field kept for tolerance. */
    volumeMt?: number;
  }[];
  warehouseCapacityUtilization?: {
    id?: string;
    name?: string;
    capacityMt?: number;
    utilizedMt?: number;
  }[];
  /**
   * Time-series feed for the dashboard's movement chart.
   *
   * Two parallel pairs of measurements per bucket — pick whichever
   * dimension the FE actually wants to render:
   *
   * 1. `deposits` / `withdrawals` — **legacy mixed-unit quantity sums**.
   *    The BE adds raw quantities across commodities that don't share a
   *    unit (KG + MT + BAG), which is dimensionally meaningless. Kept
   *    only so the original chart doesn't break; new surfaces should
   *    NOT lead with these.
   *
   * 2. `depositCount` / `withdrawalCount` — **transaction counts**.
   *    Dimension-free, honestly comparable across buckets. This is what
   *    "activity" should read off.
   *
   * For honest volume comparisons, use the `byCommodity[]` breakdown
   * inside each bucket — every entry carries its own `unit` so the
   * eye can read "Maize KG" and "Rice MT" without conflation.
   */
  commodityMovement?: {
    month?: string;
    /** @deprecated Mixed-unit quantity sum. See doc above. */
    deposits?: number;
    /** @deprecated Mixed-unit quantity sum. See doc above. */
    withdrawals?: number;
    /** Honest activity tally — count of deposit transactions in the bucket. */
    depositCount?: number;
    /** Honest activity tally — count of withdrawal transactions in the bucket. */
    withdrawalCount?: number;
    /**
     * Per-commodity breakdown. Each entry preserves the commodity's unit,
     * so a FE rendering one series per commodity stays unit-honest.
     */
    byCommodity?: {
      commodityId?: string;
      name?: string;
      unit?: string;
      deposits?: number;
      withdrawals?: number;
      depositCount?: number;
      withdrawalCount?: number;
    }[];
  }[];
  recentActivities?: {
    id?: string;
    type?: string;
    reference?: string;
    clientName?: string;
    commodity?: string;
    quantity?: number | string;
    status?: string;
    date?: string;
  }[];
  [key: string]: unknown;
}

/* ─────────────────── Movement chart — GET /manager/dashboard/movement ────────
 * Filterable feed for the WM commodity-movement chart. All three filter axes
 * (period, granularity, commodityIds) are optional; defaults reproduce the
 * legacy dashboard's `commodityMovement` series (6m × monthly × all).
 *
 * Bucket keys are sortable lexically — the FE does not parse them, just
 * formats for display per granularity (e.g. "2026-05" → "May 2026",
 * "2026-W21" → "Wk 21", "2026-Q2" → "Q2 2026").
 */
export type WmMovementPeriod =
  | "7d"
  | "30d"
  | "90d"
  | "6m"
  | "1y"
  | "ytd"
  | "all"
  | "custom";

export type WmMovementGranularity =
  | "day"
  | "week"
  | "month"
  | "quarter"
  | "year";

export interface WmMovementParams {
  period?: WmMovementPeriod;
  /** ISO YYYY-MM-DD — only honoured when period=custom (or omitted). */
  from?: string;
  to?: string;
  granularity?: WmMovementGranularity;
  /** Empty / omitted = all commodities visible to the WM. */
  commodityIds?: string[];
}

export interface WmMovementByCommodity {
  commodityId: string;
  name?: string | null;
  unit?: string | null;
  deposits: number;
  withdrawals: number;
}

export interface WmMovementBucket {
  /** Bucket key per granularity: YYYY-MM-DD / YYYY-Www / YYYY-MM / YYYY-Qn / YYYY. */
  bucket: string;
  deposits: number;
  withdrawals: number;
  /** Per-commodity breakdown — only includes commodities that moved in this bucket. */
  byCommodity?: WmMovementByCommodity[];
}

export interface WmMovementMeta {
  period: WmMovementPeriod;
  /** Null when period=all. */
  from?: string | null;
  to?: string | null;
  granularity: WmMovementGranularity;
  /** Empty array = all (no commodity filter applied). */
  commodityIds: string[];
}

export interface WmMovementResponse {
  data: WmMovementBucket[];
  meta: WmMovementMeta;
}

/* ─────────────────── On-behalf-of: lookup + creation ───────────────────
 * Selection lookups (drive the create forms):
 *   GET  /manager/financiers
 *   GET  /manager/clients/:id/eligible-receipts
 *   GET  /manager/clients/:id/pledgeable-receipts?commodity=
 *
 * On-behalf creation (same DTOs as client-self):
 *   POST /manager/clients/:id/withdrawals  (CreateWithdrawalDto)
 *   POST /manager/clients/:id/loans        (CreateLoanDto)
 *   POST /manager/clients/:id/trades       (CreateTradeDto)
 *
 * The manager-facing receipt/financier shapes are subsets of the client-self
 * shapes — re-using the existing types keeps the consumer code unchanged.
 */

/** WM financier — backend uses shorter field names than client-self. */
export interface WmFinancierRaw {
  id: string;
  name: string;
  interestRate?: number;
  minTenure?: number;
  maxTenure?: number;
  approvalTime?: number;
  [key: string]: unknown;
}
