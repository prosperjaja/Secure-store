import { LienStatus } from "./collateral";

/**
 * Global admin lien search (backend phase 2D, SCOPE-03). The global admin
 * reads liens in every organisation and can force-release any of them
 * under a court order.
 * Contract: secure-store-BE src/admin-liens (GET /admin/liens, /:id).
 */

/** `{ id, name }` reference to a party on a lien. */
export interface AdminLienRef {
  id: string;
  name: string;
}

/**
 * One row of `GET /admin/liens`. Quantities are decimal strings in `unit`,
 * the commodity's own unit (e.g. `METRIC_TON`).
 */
export interface AdminLienItem {
  id: string;
  status: LienStatus;
  /** What was liened when the bank accepted the pledge. Never changes. */
  quantity: string;
  /** Still under lien; goes down with each approved release. */
  remainingQuantity: string;
  unit: string;
  receiptNumber: string;
  /** Commodity name, e.g. "Maize". */
  commodity: string;
  warehouse: AdminLienRef;
  client: AdminLienRef;
  /** The bank holding the lien. */
  financierOrg: AdminLienRef;
  /** The organisation that runs the warehouse. */
  tenant: AdminLienRef;
  placedAt: string;
  releasedAt: string | null;
  createdAt: string;
}

/** The immutable audit row written when a lien is force-released. */
export interface AdminLienForceRelease {
  id: string;
  /** The ruling the admin recorded. */
  reason: string;
  courtOrderDocUrl: string;
  createdAt: string;
  admin: { id: string; name: string; email: string };
}

/**
 * `GET /admin/liens/:id`: one lien in any organisation, with its parties
 * and its force-release (null when it wasn't force-released).
 */
export interface AdminLienDetail {
  id: string;
  tenant: AdminLienRef;
  status: LienStatus;
  quantity: string;
  remainingQuantity: string;
  placedAt: string;
  releasedAt: string | null;
  financier: AdminLienRef & { logoUrl: string | null };
  client: AdminLienRef;
  receipt: {
    id: string;
    receiptNumber: string;
    commodity: string;
    unit: string;
  };
  warehouse: AdminLienRef;
  forceRelease: AdminLienForceRelease | null;
}

export interface AdminLienListParams {
  /** Matches a receipt number, the client's name, the bank's name or a
   *  lien id; every word must match. */
  search?: string;
  status?: LienStatus;
  /** The bank. */
  financierOrgId?: string;
  /** The organisation. */
  tenantId?: string;
  page?: number;
  /** 1–100; the backend defaults to 20. */
  limit?: number;
}
