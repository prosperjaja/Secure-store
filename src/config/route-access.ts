import { UserRole } from "../types/auth";

const { CLIENT, WAREHOUSE_MANAGER, TENANT_ADMIN, FINANCIER, GLOBAL_ADMIN } =
  UserRole;

const ALL_ROLES = Object.values(UserRole);

/**
 * Which personas may open each authenticated route. Matched by path
 * prefix, so `/clients` also covers `/clients/:id`. Keep in sync with
 * `navigation.ts` — a route a role can see in the sidebar must be listed
 * here for that role, and the backend's `@Roles` guards are the real
 * boundary; this map only keeps users out of screens that would 403.
 */
const ROUTE_ACCESS: { prefix: string; roles: UserRole[] }[] = [
  { prefix: "/dashboard", roles: ALL_ROLES },
  { prefix: "/settings", roles: ALL_ROLES },

  // Client
  { prefix: "/financing", roles: [CLIENT] },
  { prefix: "/request-withdrawal", roles: [CLIENT] },
  { prefix: "/trade-commodity", roles: [CLIENT] },
  { prefix: "/commodity-management", roles: [CLIENT, WAREHOUSE_MANAGER] },
  { prefix: "/receipt-management", roles: [CLIENT, TENANT_ADMIN] },
  {
    prefix: "/transaction-reports",
    roles: [CLIENT, WAREHOUSE_MANAGER, TENANT_ADMIN],
  },

  // Warehouse manager. A tenant admin may open one client, read-only,
  // from a manager's page or a notification (R-22); the list stays the
  // manager's.
  { prefix: "/clients/", roles: [WAREHOUSE_MANAGER, TENANT_ADMIN] },
  { prefix: "/clients", roles: [WAREHOUSE_MANAGER] },
  { prefix: "/withdrawal-management", roles: [WAREHOUSE_MANAGER] },

  // Tenant admin (the financier reuses the warehouse list, not the detail page)
  { prefix: "/managers", roles: [TENANT_ADMIN] },
  { prefix: "/warehouse-management/", roles: [TENANT_ADMIN] },
  { prefix: "/warehouse-management", roles: [TENANT_ADMIN, FINANCIER] },
  { prefix: "/financiers", roles: [TENANT_ADMIN, GLOBAL_ADMIN] },

  // Financier
  { prefix: "/pledge-requests", roles: [FINANCIER] },
  { prefix: "/lien-operations", roles: [FINANCIER] },

  // Global admin
  { prefix: "/institutions", roles: [GLOBAL_ADMIN] },
  { prefix: "/network-warehouses", roles: [GLOBAL_ADMIN] },
  { prefix: "/lien-enforcement", roles: [GLOBAL_ADMIN] },
  { prefix: "/system-activities", roles: [GLOBAL_ADMIN] },
];

const matches = (pathname: string, prefix: string) =>
  prefix.endsWith("/")
    ? pathname.startsWith(prefix)
    : pathname === prefix || pathname.startsWith(`${prefix}/`);

/**
 * Whether `role` may open `pathname`. Unlisted routes are denied, so a new
 * page stays hidden until someone decides who it's for.
 */
export const canAccessRoute = (pathname: string, role: UserRole): boolean => {
  const rule = ROUTE_ACCESS.find((r) => matches(pathname, r.prefix));
  return rule ? rule.roles.includes(role) : false;
};
