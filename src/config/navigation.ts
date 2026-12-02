import { UserRole } from "../types/auth";
import {
  Category2,
  Receipt1,
  Buildings2,
  Wallet,
  WalletRemove,
  ShoppingCart,
  MoneyTime,
  Setting2,
  People,
  Money,
  Shield,
  Activity,
  Bank,
  Building,
} from "iconsax-reactjs";

export interface NavItem {
  label: string;
  href: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon?: any;
  children?: NavItem[];
}

/**
 * Navigation items for Client role
 */
export const clientNavigation: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: Category2,
  },
  {
    label: "Receipt management",
    href: "/receipt-management",
    icon: Receipt1,
  },
  {
    label: "Commodity management",
    href: "/commodity-management",
    icon: Buildings2,
  },
  {
    label: "Financing",
    href: "/financing",
    icon: Wallet,
  },
  {
    label: "Request withdrawal",
    href: "/request-withdrawal",
    icon: WalletRemove,
  },
  {
    label: "Trade commodity",
    href: "/trade-commodity",
    icon: ShoppingCart,
  },
  {
    label: "Reports",
    href: null,
    children: [
      {
        label: "Transaction reports",
        href: "/transaction-reports",
        icon: MoneyTime,
      },
    ],
  },
  {
    label: "Account",
    href: null,
    children: [
      {
        label: "Settings",
        href: "/settings",
        icon: Setting2,
      },
    ],
  },
];

/**
 * Navigation items for Warehouse Manager role
 */
export const warehouseManagerNavigation: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: Category2,
  },
  {
    label: "Clients",
    href: "/clients",
    icon: People,
  },
  {
    label: "Commodity management",
    href: "/commodity-management",
    icon: Buildings2,
  },

  {
    label: "Withdrawal requests",
    href: "/withdrawal-management",
    icon: WalletRemove,
  },

  {
    label: "Reports",
    href: null,
    children: [
      {
        label: "Transaction reports",
        href: "/transaction-reports",
        icon: MoneyTime,
      },
    ],
  },
  {
    label: "Account",
    href: null,
    children: [
      {
        label: "Settings",
        href: "/settings",
        icon: Setting2,
      },
    ],
  },
];

/**
 * Navigation items for Tenant Admin role
 */
export const tenantAdminNavigation: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: Category2,
  },
  {
    label: "Managers",
    href: "/managers",
    icon: People,
  },
  {
    label: "Warehouse management",
    href: "/warehouse-management",
    icon: Buildings2,
  },
  {
    label: "Receipt management",
    href: "/receipt-management",
    icon: Receipt1,
  },
  {
    label: "Financiers",
    href: "/financiers",
    icon: Money,
  },

  {
    label: "Reports",
    href: null,
    children: [
      {
        label: "Transaction reports",
        href: "/transaction-reports",
        icon: MoneyTime,
      },
    ],
  },
  {
    label: "Account",
    href: null,
    children: [
      {
        label: "Settings",
        href: "/settings",
        icon: Setting2,
      },
    ],
  },
];

/**
 * Navigation items for Financier role
 */
export const financierNavigation: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: Category2,
  },
  {
    label: "Warehouses",
    href: "/warehouse-management",
    icon: Buildings2,
  },
  {
    label: "Pledge requests",
    href: "/pledge-requests",
    icon: Wallet,
  },
  {
    label: "Lien portfolio",
    href: "/lien-operations",
    icon: Money,
  },
  {
    label: "Account",
    href: null,
    children: [
      {
        label: "Settings",
        href: "/settings",
        icon: Setting2,
      },
    ],
  },
];

/**
 * Navigation items for Global Admin role
 */
export const globalAdminNavigation: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: Category2,
  },
  {
    label: "Institutions",
    href: "/institutions",
    icon: Buildings2,
  },
  {
    label: "Financiers",
    href: "/financiers",
    icon: Bank,
  },
  {
    label: "Warehouses",
    href: "/network-warehouses",
    icon: Building,
  },
  {
    label: "Lien enforcement",
    href: "/lien-enforcement",
    icon: Shield,
  },
  {
    label: "System",
    href: null,
    children: [
      {
        label: "System activity",
        href: "/system-activities",
        icon: Activity,
      },
      {
        label: "Settings",
        href: "/settings",
        icon: Setting2,
      },
    ],
  },
];

/**
 * Get navigation items based on user role
 */
export function getNavigationForRole(role: UserRole): NavItem[] {
  const navigationMap: Record<UserRole, NavItem[]> = {
    [UserRole.CLIENT]: clientNavigation,
    [UserRole.WAREHOUSE_MANAGER]: warehouseManagerNavigation,
    [UserRole.TENANT_ADMIN]: tenantAdminNavigation,
    [UserRole.FINANCIER]: financierNavigation,
    [UserRole.GLOBAL_ADMIN]: globalAdminNavigation,
  };

  return navigationMap[role] || clientNavigation;
}

/** Flattened, linkable nav entries for a role (section headers dropped). */
export function flatNavigation(role: UserRole): NavItem[] {
  return getNavigationForRole(role).flatMap((item) =>
    item.children ? item.children : item.href ? [item] : []
  );
}

/** Whether `pathname` is `href` or one of its sub-pages. */
export const isNavActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** The nav entry that owns `pathname` for this role, if any. */
export function findNavItem(pathname: string, role: UserRole) {
  return flatNavigation(role).find(
    (item) => item.href && isNavActive(pathname, item.href)
  );
}
