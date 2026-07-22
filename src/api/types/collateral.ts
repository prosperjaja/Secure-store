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
  };
  status: WarehouseLinkStatus;
  agreementDocUrl?: string | null;
  signedAt?: string | null;
  decisionReason?: string | null;
  /** Position stats are not implemented BE-side yet — currently always null. */
  totalStockValue?: string | null;
  lienedValue?: string | null;
  clientCount?: number | null;
}

/** Warehouse a financier can onboard (no link yet, or previous link ended). */
export interface AvailableWarehouse {
  id: string;
  name: string;
  location?: string | null;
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
  byCommodity: {
    commodity: string;
    quantity: string;
    unit: Unit | string;
    value: string;
  }[];
  byWarehouse: {
    warehouseId: string;
    name: string;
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
export interface CreateFinancierOrgPayload {
  name: string;
  licenseNumber: string;
  /** Uploaded license certificate (storage kind LICENSE_DOC). Optional. */
  licenseDocUrl?: string | null;
  logoUrl?: string | null;
  firstUser: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface FinancierOrgAdminItem {
  id: string;
  name: string;
  licenseNumber: string;
  /** null when no license document was uploaded (create-only for now — no
   *  PATCH endpoint exists to backfill). */
  licenseDocUrl?: string | null;
  logoUrl?: string | null;
  status: "ACTIVE" | "SUSPENDED";
  lienCount?: number;
  warehouseCount?: number;
  createdAt: string;
}

/** One-time credentials returned exactly once on user creation. */
export interface FinancierUserCredentials {
  email: string;
  temporaryPassword: string;
}

export interface CreateFinancierOrgResponse {
  financierOrg: FinancierOrgAdminItem;
  credentials: FinancierUserCredentials;
}

export interface FinancierUserAdminItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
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
  warehouse: WarehouseSummary & { location?: string | null };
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
}

export interface LienListParams {
  status?: LienStatus;
  clientId?: string;
  warehouseId?: string;
  commodity?: string;
  page?: number;
  limit?: number;
}

export interface ReleaseRequestListParams {
  status?: ReleaseRequestStatus;
  page?: number;
  limit?: number;
}
