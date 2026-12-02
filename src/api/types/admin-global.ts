/**
 * Global Admin (platform-operator) contract.
 *
 * The GA presides over the whole platform: it onboards tenants (collateral
 * managers) and financiers — the two commercial relationships that carry
 * SecureStore's licensing revenue — and has read visibility down to the
 * warehouse-manager level. Tenant-internal operations (approving a
 * financier's warehouse link, hiring WMs, configuring fees) stay with the
 * Tenant Admin: a warehouse is a subset of its tenant.
 *
 * Contract: docs/backend-spec-global-admin.md
 */

import type { SentLink, SentPasswordLink } from "./auth";

export type TenantStatus = "ACTIVE" | "SUSPENDED";

/**
 * INTERNAL = SecureStore's own warehouse operation; EXTERNAL = a customer
 * business licensing the platform. Only EXTERNAL tenants can be suspended —
 * suspension is the commercial lever against a delinquent licensee, and
 * pointing it at ourselves would take our own operation offline.
 */
export type TenantType = "INTERNAL" | "EXTERNAL";

export interface TenantAdminItem {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  status: TenantStatus;
  type: TenantType;
  /** Rollups the GA list renders per row. */
  warehouseCount: number;
  managerCount: number;
  clientCount: number;
  createdAt: string;
}

export interface TenantDetail extends TenantAdminItem {
  contactEmail?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  receiptCount?: number;
  activeLienCount?: number;
  /** Current market value of everything stored across the tenant. */
  storedValue?: string | null;
  lienedValue?: string | null;
  currency?: string;
}

export interface CreateTenantPayload {
  name: string;
  /** Defaults to EXTERNAL server-side — most tenants are customers. */
  type?: TenantType;
  /** URL-safe identifier. Server derives one from `name` when omitted. */
  slug?: string;
  contactEmail?: string;
  phoneNumber?: string;
  address?: string;
  logoUrl?: string | null;
  /** Seed Tenant Admin — created with the org so someone can sign in. */
  firstAdmin: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

/** A new admin's sign-in email. No password: they set their own from an
 *  emailed link (SEC-09). */
export interface AdminUserCredentials {
  /** The new person, for "Send link again". */
  userId?: string;
  email: string;
}

export interface CreateTenantResponse {
  tenant: TenantAdminItem;
  credentials: AdminUserCredentials;
  /** Where the first admin's link to set a password went; null when the
   *  email couldn't be sent. */
  invite: SentLink | null;
}

/* ───────────── Organisation recovery (GLOBAL_ADMIN, audited) ───────────── */

/**
 * `POST /admin/tenants/:id/admins`: another tenant admin, for an
 * organisation whose only admin left or whose first admin's email was
 * wrong. `email` is the person's real inbox: the link to set their
 * password goes there. They sign in with a system-issued login email,
 * returned in `credentials`.
 */
export interface AddTenantAdminPayload {
  firstName: string;
  lastName: string;
  email: string;
}

export interface AddTenantAdminResponse {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    /** The sign-in email. */
    email: string;
    contactEmail?: string | null;
  };
  credentials: AdminUserCredentials;
  /** Where their link to set a password went; null when the email
   *  couldn't be sent. */
  invite: SentLink | null;
}

/** `POST /admin/users/:id/password-reset`: an invite for someone who has
 *  never signed in, else a reset. `sentTo` is already masked
 *  (`a***@example.com`). */
export type PasswordResetSent = SentPasswordLink;

/** `PATCH /admin/users/:id/contact-email`: where reset links, codes and
 *  notices go. The sign-in email doesn't change. */
export interface UpdateContactEmailPayload {
  contactEmail: string;
}

export interface TenantManagerItem {
  id: string;
  firstName: string;
  lastName: string;
  /** The sign-in email. */
  email: string;
  /** Where reset links, codes and notices go (global admins only). */
  contactEmail?: string | null;
  managerCode?: string | null;
  /** ACTIVE | INACTIVE — INACTIVE means the person is disabled platform-side. */
  status: string;
  /**
   * Primary role: TENANT_ADMIN (wins when someone has both) or
   * WAREHOUSE_MANAGER. The institution drawer lists admins, with the
   * recovery tools, apart from managers.
   */
  role?: string;
  warehouseCount?: number;
  createdAt: string;
}

/* ───────────── Person-level enable/disable (GLOBAL_ADMIN) ───────────── */

/**
 * Person-level suspension — orthogonal to tenant suspension. Use this when
 * an individual leaves or is under investigation; use tenant suspend when
 * the *organisation* is delinquent.
 */
export interface AdminUserRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  contactEmail?: string | null;
  status: string;
  tenantId?: string | null;
  financierOrgId?: string | null;
  updatedAt?: string;
}

export interface TenantWarehouseItem {
  id: string;
  name: string;
  code?: string | null;
  location?: string | null;
  status: string;
  capacityMt?: string | null;
  /** 0–100. Server-computed from current stock vs capacity. */
  utilisationPct?: number | null;
  managerCount?: number;
  clientCount?: number;
  activeReceipts?: number;
}

/* ───────────────────────── Platform overview ───────────────────────── */

export interface GlobalOverview {
  tenants: { total: number; active: number; suspended: number };
  financiers: { total: number; active: number; suspended: number };
  warehouses: { total: number; active: number };
  people: { managers: number; clients: number };
  collateral: {
    totalLienedValue: string;
    currency: string;
    activeLiens: number;
    /**
     * Active liens the value leaves out because their commodity has no
     * reference price in its organisation (phase 2D). Optional until every
     * backend sends it.
     */
    unpricedLiens?: number;
  };
  receipts: { active: number; liened: number; issuedThisMonth: number };
}

/** One point per day for the platform activity trend. */
export interface NetworkTrendPoint {
  date: string;
  receiptsIssued: number;
  pledgesCreated: number;
  liensPlaced: number;
}

/** Per-tenant slice used by the distribution chart + network table. */
export interface TenantDistributionItem {
  tenantId: string;
  name: string;
  warehouses: number;
  clients: number;
  storedValue: string;
  lienedValue: string;
}

/** Cross-tenant warehouse row — the GA's network view. */
export interface NetworkWarehouseItem extends TenantWarehouseItem {
  tenantId: string;
  tenantName: string;
  storedValue?: string | null;
  lienedValue?: string | null;
}

export type SystemActivitySeverity = "INFO" | "WARNING" | "CRITICAL";

export interface SystemActivityItem {
  id: string;
  /** Dotted event key, e.g. "tenant.created", "lien.force_released". */
  type: string;
  summary: string;
  actorName?: string | null;
  tenantName?: string | null;
  severity?: SystemActivitySeverity;
  at: string;
}

/* ─────────────────────────── List params ─────────────────────────── */

export interface TenantListParams {
  search?: string;
  status?: TenantStatus;
  page?: number;
  limit?: number;
}

export interface NetworkWarehouseListParams {
  search?: string;
  tenantId?: string;
  page?: number;
  limit?: number;
}

export interface SystemActivityParams {
  severity?: SystemActivitySeverity;
  limit?: number;
  page?: number;
}
