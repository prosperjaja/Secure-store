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
  DocumentText,
  Shield,
  Activity,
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
    label: "Receipt Management",
    href: "/receipt-management",
    icon: Receipt1,
  },
  {
    label: "Commodity Management",
    href: "/commodity-management",
    icon: Buildings2,
  },
  {
    label: "Financing",
    href: "/financing",
    icon: Wallet,
  },
  {
    label: "Request Withdrawal",
    href: "/request-withdrawal",
    icon: WalletRemove,
  },
  {
    label: "Trade Commodity",
    href: "/trade-commodity",
    icon: ShoppingCart,
  },
  {
    label: "Reports",
    href: null,
    children: [
      {
        label: "Transaction Reports",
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
    label: "Commodity Management",
    href: "/commodity-management",
    icon: Buildings2,
  },

  {
    label: "Withdrawal Requests",
    href: "/withdrawal-management",
    icon: WalletRemove,
  },

  {
    label: "Reports",
    href: null,
    children: [
      {
        label: "Transaction Reports",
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
    label: "Warehouse Management",
    href: "/warehouse-management",
    icon: Buildings2,
  },
  {
    label: "Receipt Management",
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
        label: "Transaction Reports",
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
    label: "Pledge Requests",
    href: "/pledge-requests",
    icon: Wallet,
  },
  {
    label: "Lien Portfolio",
    href: "/lien-operations",
    icon: Money,
  },
  {
    label: "Reports",
    href: null,
    children: [
      {
        label: "Transaction Reports",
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
    label: "Users",
    href: "/users",
    icon: People,
  },
  {
    label: "Lien Enforcement",
    href: "/lien-enforcement",
    icon: Shield,
  },
  {
    label: "Audit Logs",
    href: "/audit-logs",
    icon: DocumentText,
  },
  {
    label: "System",
    href: null,
    children: [
      {
        label: "Permissions",
        href: "/permissions",
        icon: Shield,
      },
      {
        label: "System Activities",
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
