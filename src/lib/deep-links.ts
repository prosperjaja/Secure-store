import { AppNotification } from "../api/types/notifications";
import { UserRole } from "../types/auth";

const { CLIENT, WAREHOUSE_MANAGER, TENANT_ADMIN, FINANCIER, GLOBAL_ADMIN } =
  UserRole;

/** Notices about the reader's own sign-in, PIN or two-factor. */
export const SECURITY_NOTICES: ReadonlySet<string> = new Set([
  "PASSWORD_CHANGED",
  "TRANSACTION_PIN_CHANGED",
  "TRANSACTION_PIN_LOCKED",
  "TWO_FACTOR_CHANGED",
]);

/**
 * Where a notification takes its reader: a page that role can open, with
 * the item named in the URL so the page opens it. The same event reaches
 * several roles, so the target depends on who is reading. `null` means
 * the notification has nowhere to go; clicking it only marks it read.
 *
 * The pages read these parameters:
 * - `receipt`: receipt management (client, tenant admin) and commodity
 *   management (manager);
 * - `withdrawal`: tenant admin's receipt management (finds the receipt the
 *   withdrawal holds);
 * - `id`: the manager's withdrawals and the client's marketplace;
 * - `open`: the client's transaction reports (`TYPE:id`);
 * - `pledge`: the bank's pledge requests, and the client's financing page;
 * - `release`: the bank's pledge requests (pinned above the list);
 * - `lien`: the bank's lien portfolio and the global admin's enforcement;
 * - `tenant`: the global admin's institutions;
 * - `tab`: settings, the bank's pledge requests, the client's financing
 *   page, `/financiers`.
 *
 * A tenant admin opens a client read-only (`/clients/:id`, R-22).
 */
export const notificationLink = (
  n: AppNotification,
  role: UserRole | undefined
): string | null => {
  // A client's own bank details live on their profile.
  if (n.type === "BANK_DETAILS_CHANGED") {
    return role === CLIENT ? "/settings?tab=profile" : null;
  }
  // The organisation's or a warehouse's payment account.
  if (n.type === "PAYMENT_ACCOUNT_CHANGED") {
    return role === TENANT_ADMIN ? "/settings?tab=payments" : null;
  }
  // Security notices about the reader's own account (batch 3B).
  if (SECURITY_NOTICES.has(n.type ?? "")) return "/settings?tab=security";
  if (n.type === "CONTACT_EMAIL_CHANGED") return "/settings?tab=profile";
  // Another warehouse can now see a client's details: their profile shows
  // what's on file.
  if (n.type === "CLIENT_ATTACHED") {
    return role === CLIENT ? "/settings?tab=profile" : null;
  }

  const id = n.relatedEntityId;
  if (!id) return null;
  const q = encodeURIComponent(id);

  switch (n.relatedEntityType) {
    case "receipt":
      if (role === CLIENT || role === TENANT_ADMIN)
        return `/receipt-management?receipt=${q}`;
      if (role === WAREHOUSE_MANAGER) return `/commodity-management?receipt=${q}`;
      // A deposit into a warehouse the bank works with.
      if (role === FINANCIER) return "/warehouse-management";
      return null;

    case "withdrawal":
      if (role === WAREHOUSE_MANAGER) return `/withdrawal-management?id=${q}`;
      if (role === TENANT_ADMIN) return `/receipt-management?withdrawal=${q}`;
      if (role === CLIENT) return `/transaction-reports?open=WITHDRAWAL:${q}`;
      // A withdrawal stopped by a lien this bank holds.
      if (role === FINANCIER) return "/lien-operations";
      return null;

    case "loan":
      if (role === TENANT_ADMIN) return "/receipt-management";
      if (role === CLIENT) return `/transaction-reports?open=LOAN:${q}`;
      return null;

    case "trade":
      if (role === CLIENT) return `/trade-commodity?id=${q}`;
      if (role === WAREHOUSE_MANAGER || role === TENANT_ADMIN)
        return "/transaction-reports";
      return null;

    case "client":
      if (role === WAREHOUSE_MANAGER || role === TENANT_ADMIN)
        return `/clients/${q}`;
      return null;

    case "pledge":
      if (role === FINANCIER) return `/pledge-requests?pledge=${q}`;
      if (role === CLIENT) return `/financing?pledge=${q}`;
      return null;

    case "release_request":
      if (role === FINANCIER)
        return `/pledge-requests?tab=release-request&release=${q}`;
      if (role === CLIENT) return "/financing?tab=releases";
      return null;

    case "lien":
      if (role === FINANCIER) return `/lien-operations?lien=${q}`;
      if (role === GLOBAL_ADMIN) return `/lien-enforcement?lien=${q}`;
      if (role === CLIENT) return "/financing";
      return null;

    case "warehouse_link":
      if (role === TENANT_ADMIN || role === GLOBAL_ADMIN)
        return "/financiers?tab=onboarding";
      if (role === FINANCIER) return "/warehouse-management";
      return null;

    case "warehouse":
      if (role === TENANT_ADMIN) return `/warehouse-management/${q}`;
      if (role === GLOBAL_ADMIN) return "/network-warehouses";
      if (role === FINANCIER) return "/warehouse-management";
      return null;

    case "tenant":
      return role === GLOBAL_ADMIN ? `/institutions?tenant=${q}` : null;

    // The backend writes both spellings.
    case "financier_org":
    case "financierOrg":
      if (role === TENANT_ADMIN || role === GLOBAL_ADMIN) return "/financiers";
      if (role === FINANCIER) return "/settings";
      return null;

    default:
      return null;
  }
};
