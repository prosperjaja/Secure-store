import type { SentLink } from "./auth";
import { Unit } from "./common";

/**
 * Types for the collateral flow (pledges, liens, release requests) shared by
 * the client (/me/*) and financier (/financier/*) surfaces.
 * Contract: docs/backend-spec-financier.md
 */

export type PledgeStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "EXPIRED"
  | "CANCELLED";

export type LienStatus =
  | "ACTIVE"
  | "PARTIALLY_RELEASED"
  | "RELEASED"
  | "FORCE_RELEASED";

export type ReleaseRequestStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

/**
 * BE emits only these three. A TA "rejection" comes back as OFFBOARDED with a
 * non-null decisionReason (and signedAt null) — there is no REJECTED literal
 * on the wire.
 */
export type WarehouseLinkStatus = "PENDING" | "ACTIVE" | "OFFBOARDED";

export interface FinancierSummary {
  id: string;
  name: string;
  logoUrl?: string | null;
}

/** `GET /financier/me`: the signed-in bank user and their bank. It still
 *  answers for a suspended bank (so the app can say why), not for an
 *  offboarded one (403 ORG_OFFBOARDED). */
export interface FinancierMe {
  user: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email: string;
    status?: string;
  };
  financierOrg: {
    id: string;
    name: string;
    licenseNumber?: string | null;
    logoUrl?: string | null;
    status: "ACTIVE" | "SUSPENDED" | "OFFBOARDED";
    pledgeTtlDays?: number | null;
  };
}

export interface ReceiptSummary {
  id: string;
  receiptNumber: string;
  commodity: string;
  grade?: string | null;
  unit: Unit | string;
}

export interface ClientSummary {
  id: string;
  name: string;
}

export interface WarehouseSummary {
  id: string;
  name: string;
}

/** Volume accounting for a receipt. releasePending is a subset of liened. */
export interface ReceiptEncumbrance {
  receiptId: string;
  totalQuantity: string;
  unit: Unit | string;
  available: string;
  pledgePending: string;
  liened: string;
  releasePending: string;
}

export interface Lien {
  id: string;
  pledgeId: string;
  receipt: ReceiptSummary;
  client: ClientSummary;
  financier: FinancierSummary;
  warehouse: WarehouseSummary;
  quantity: string;
  remainingQuantity: string;
  currentValuation?: string | null;
  currency?: string;
  status: LienStatus;
  placedAt: string;
  releasedAt?: string | null;
}

export interface Pledge {
  id: string;
  receipt: ReceiptSummary;
  client: ClientSummary;
  financier: FinancierSummary;
  warehouse: WarehouseSummary;
  quantity: string;
  valuationAtPledge?: string | null;
  currency?: string;
  status: PledgeStatus;
  clientNote?: string | null;
  decisionReason?: string | null;
  decidedAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
}

/** Reduced lien shape inside the encumbrance response. `quantity` is the
 *  REMAINING liened amount, in the receipt's unit. */
export interface EncumbranceLien {
  id: string;
  financier: FinancierSummary;
  quantity: string;
  status: LienStatus;
  placedAt: string;
}

/** Reduced pending-pledge shape inside the encumbrance response. */
export interface EncumbrancePendingPledge {
  id: string;
  financierName: string;
  quantity: string;
  expiresAt: string;
}

export interface ReceiptEncumbranceDetail {
  encumbrance: ReceiptEncumbrance;
  liens: EncumbranceLien[];
  pendingPledges: EncumbrancePendingPledge[];
}

/**
 * Current market price for a receipt's commodity — resolved by the BE from
 * the same commodity_prices table that computes `valuationAtPledge`.
 * AS BUILT: "no price on file" arrives as a 404 (code NO_PRICE_ON_FILE),
 * not a null pricePerUnit — the FE's silent-error hook collapses the
 * market-worth UI either way. `unit` ships as the raw enum (METRIC_TON…);
 * render through formatUnit.
 */
export interface ReceiptValuation {
  receiptId: string;
  pricePerUnit: string | null;
  unit: Unit | string;
  currency: string;
  effectiveFrom?: string | null;
}

export interface CreatePledgePayload {
  receiptId: string;
  financierId: string;
  quantity: string;
  note?: string;
  /** Transaction-security gate (client-self, when 2FA is on): 4-digit PIN +
   *  6-digit OTP requested with purpose LOAN. Omitted when 2FA is off. */
  pin?: string;
  otp?: string;
}

export interface ReleaseRequestLine {
  id?: string;
  lienId: string;
  receipt?: ReceiptSummary;
  quantity: string;
}

export interface ReleaseRequest {
  id: string;
  client: ClientSummary;
  financier: FinancierSummary;
  requestedDate: string;
  note?: string | null;
  lines: ReleaseRequestLine[];
  status: ReleaseRequestStatus;
  decisionReason?: string | null;
  decidedAt?: string | null;
  createdAt: string;
}

export interface CreateReleaseRequestPayload {
  financierId: string;
  requestedDate: string;
  note?: string;
  lines: { lienId: string; quantity: string }[];
}

export interface WarehouseLink {
  id: string;
  warehouse: WarehouseSummary & {
    location?: string | null;
    /** The warehouse's organisation. Banks work with every organisation's
     *  warehouses, and the global admin sees every organisation's links. */
    tenantId?: string | null;
    tenantName?: string | null;
  };
  status: WarehouseLinkStatus;
  agreementDocUrl?: string | null;
  signedAt?: string | null;
  decisionReason?: string | null;
  /**
   * Live rollups on the list endpoint. The onboard/offboard mutations don't
   * compute them inline and return null — the FE refetches the list after
   * mutating.
   *  - totalStockValue: the whole warehouse's stock × current prices
   *  - lienedValue: THIS financier's remaining liens × current prices
   */
  totalStockValue?: string | null;
  lienedValue?: string | null;
  clientCount?: number | null;
  currency?: string | null;
}

/** Warehouse a financier can onboard (no link yet, or previous link ended). */
export interface AvailableWarehouse {
  id: string;
  name: string;
  location?: string | null;
  tenantId?: string | null;
  tenantName?: string | null;
}

export interface OnboardWarehousePayload {
  agreementDocUrl: string;
}

export interface FinancierDashboardSummary {
  exposure: {
    totalLienedValue: string;
    currency: string;
    lienCount: number;
    warehouseCount: number;
    clientCount: number;
  };
  pending: {
    pledges: number;
    releaseRequests: number;
  };
  /** One row per commodity per organisation: names can repeat across
   *  organisations, so tell rows apart by id. */
  byCommodity: {
    commodityId?: string;
    commodity: string;
    tenantId?: string;
    tenantName?: string;
    quantity: string;
    unit: Unit | string;
    value: string;
  }[];
  byWarehouse: {
    warehouseId: string;
    name: string;
    tenantId?: string;
    tenantName?: string;
    lienedValue: string;
  }[];
  recentActivity: {
    type: string;
    at: string;
    summary: string;
  }[];
}

/** Per-financier settings (decision Q1: per-bank pledge TTL, default 7d). */
export interface FinancierSettings {
  /** null ⇒ platform default (7 days) is in force. */
  pledgeTtlDays: number | null;
  /** true when no org override exists and the platform default applies. */
  isDefault: boolean;
}

export interface UpdateFinancierSettingsPayload {
  /** 1–90; null reverts to the platform default. */
  pledgeTtlDays: number | null;
}

/* ───── Tenant-admin surfaces (decisions Q3 + Q5) ───── */

/** POST /admin/financiers — org + first user created in one step. */
/**
 * Basic KYC only. Financial institutions are already heavily regulated, so
 * this mirrors the tenant-creation shape but keeps almost everything
 * optional — `name` and `firstUser` are the only required fields.
 */
export interface CreateFinancierOrgPayload {
  name: string;
  licenseNumber?: string;
  /** Uploaded license certificate (storage kind LICENSE_DOC). */
  licenseDocUrl?: string | null;
  contactEmail?: string;
  phoneNumber?: string;
  address?: string;
  logoUrl?: string | null;
  firstUser: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

/**
 * PATCH /admin/financiers/:id (GLOBAL_ADMIN). Every field optional — used
 * to complete KYC after onboarding (e.g. attaching a licence document to an
 * institution that was created without one).
 */
export interface UpdateFinancierOrgPayload {
  name?: string;
  licenseNumber?: string;
  licenseDocUrl?: string;
  logoUrl?: string;
  contactEmail?: string;
  phoneNumber?: string;
  address?: string;
  tin?: string;
  regulator?: string;
  website?: string;
}

/** OFFBOARDED is terminal — the relationship is closed, not paused. */
export type FinancierOrgStatus = "ACTIVE" | "SUSPENDED" | "OFFBOARDED";

export interface FinancierOrgAdminItem {
  id: string;
  name: string;
  /** Empty string when the institution was onboarded without one. */
  licenseNumber: string;
  contactEmail?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  tin?: string | null;
  regulator?: string | null;
  website?: string | null;
  /** null when no license document was uploaded (create-only for now — no
   *  PATCH endpoint exists to backfill). */
  licenseDocUrl?: string | null;
  logoUrl?: string | null;
  status: FinancierOrgStatus;
  lienCount?: number;
  warehouseCount?: number;
  createdAt: string;
}

/** A new bank user's sign-in email. No password: they set their own from
 *  an emailed link (SEC-09). */
export interface FinancierUserCredentials {
  /** The new person, for "Send link again". */
  userId?: string;
  email: string;
}

export interface CreateFinancierOrgResponse {
  financierOrg: FinancierOrgAdminItem;
  credentials: FinancierUserCredentials;
  /** Where the first user's link to set a password went; null when the
   *  email couldn't be sent. */
  invite: SentLink | null;
}

export interface FinancierUserAdminItem {
  id: string;
  firstName: string;
  lastName: string;
  /** Global admins only: tenant admins get name, photo and status, without
   *  email, contact email or phone (batch 2B, decision D-7). */
  email?: string;
  contactEmail?: string | null;
  phoneNumber?: string | null;
  profilePhotoUrl?: string | null;
  status: string;
  createdAt: string;
}

export interface CreateFinancierUserPayload {
  firstName: string;
  lastName: string;
  email: string;
}

export interface CreateFinancierUserResponse {
  user: Pick<FinancierUserAdminItem, "id" | "firstName" | "lastName"> & {
    contactEmail?: string | null;
  };
  credentials: FinancierUserCredentials;
  /** Where their link to set a password went; null when the email
   *  couldn't be sent. */
  invite: SentLink | null;
}

/* ───── Force release (GLOBAL_ADMIN, court-order path) ───── */

export interface ForceReleasePayload {
  reason: string;
  courtOrderDocUrl: string;
}

export interface ForceReleaseRecord {
  id: string;
  lienId: string;
  adminId: string;
  reason: string;
  courtOrderDocUrl: string;
  createdAt: string;
}

/** Warehouse-onboarding approval queue item (TA view). */
export interface AdminWarehouseLink {
  id: string;
  financier: FinancierSummary & { licenseNumber?: string | null };
  warehouse: WarehouseSummary & {
    location?: string | null;
    /** The warehouse's organisation: the global admin sees every
     *  organisation's requests (batch 2D). */
    tenantId?: string | null;
    tenantName?: string | null;
  };
  status: WarehouseLinkStatus;
  agreementDocUrl?: string | null;
  decisionReason?: string | null;
  createdAt: string;
}

export type FinancierOtpContext = "PLEDGE_ACCEPT" | "RELEASE_APPROVE";

export interface RequestFinancierOtpPayload {
  context: FinancierOtpContext;
  /** UUID of the pledge / release request (required; used for audit). */
  resourceId: string;
}

/** BE returns only the TTL — no deliveredTo/channel on this route. */
export interface FinancierOtpResponse {
  expiresIn: number;
}

export interface AcceptPledgePayload {
  otp: string;
  note?: string;
}

export interface RejectPledgePayload {
  reason: string;
}

export interface ApproveReleasePayload {
  otp: string;
}

export interface RejectReleasePayload {
  reason: string;
}

export interface PledgeListParams {
  status?: PledgeStatus;
  page?: number;
  limit?: number;
  /** Words that must each match the client, the receipt number or the
   *  warehouse (R-17). */
  search?: string;
}

export interface LienListParams {
  status?: LienStatus;
  clientId?: string;
  warehouseId?: string;
  commodity?: string;
  page?: number;
  limit?: number;
  /** Words that must each match the client, the receipt number or the
   *  warehouse (R-17). */
  search?: string;
}

export interface ReleaseRequestListParams {
  status?: ReleaseRequestStatus;
  page?: number;
  limit?: number;
  /** Words that must each match the client or a receipt number on the
   *  request (R-17). */
  search?: string;
}
