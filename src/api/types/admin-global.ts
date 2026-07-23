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

/** One-time credentials, returned exactly once at creation. */
export interface AdminUserCredentials {
  email: string;
  temporaryPassword: string;
}

export interface CreateTenantResponse {
  tenant: TenantAdminItem;
  credentials: AdminUserCredentials;
}

export interface TenantManagerItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  managerCode?: string | null;
  /** ACTIVE | INACTIVE — INACTIVE means the person is disabled platform-side. */
  status: string;
  /**
   * Role name (WAREHOUSE_MANAGER / TENANT_ADMIN). Optional until the BE
   * widens this listing beyond warehouse managers; the UI badges it when
   * present so tenant admins slot in without another change.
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
