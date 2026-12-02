import {
  Bank,
  BoxAdd,
  Buildings,
  Card,
  Chart,
  Link2,
  Notification,
  Ranking,
  ShieldTick,
  Tag2,
  TruckFast,
  UserAdd,
  UserEdit,
  WalletAdd,
} from "iconsax-reactjs";

import { UserRole } from "../types/auth";
import { flatNavigation } from "./navigation";

export type CommandGroup = "Actions" | "Go to" | "Settings";

export interface Command {
  id: string;
  group: CommandGroup;
  label: string;
  /** One line under the label. */
  hint?: string;
  href: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon?: any;
  /** Other words people might type for it. */
  keywords?: string;
}

const { CLIENT, WAREHOUSE_MANAGER, TENANT_ADMIN, FINANCIER, GLOBAL_ADMIN } =
  UserRole;

/**
 * Tasks each role starts often. Actions open their form through the page's
 * `?action=` parameter (`useUrlAction`); the rest are links to a tab.
 */
const ACTIONS: Record<UserRole, Omit<Command, "group">[]> = {
  [CLIENT]: [
    {
      id: "new-pledge",
      label: "New pledge",
      hint: "Pledge a receipt to a financier",
      href: "/financing?action=new-pledge",
      icon: WalletAdd,
      keywords: "loan collateral finance",
    },
    {
      id: "release-requests",
      label: "Your release requests",
      hint: "Follow requests to lift a lien",
      href: "/financing?tab=releases",
      icon: Link2,
      keywords: "lien release",
    },
  ],
  [WAREHOUSE_MANAGER]: [
    {
      id: "register-client",
      label: "Register a client",
      hint: "A depositor or an organisation",
      href: "/clients?action=register",
      icon: UserAdd,
      keywords: "new client depositor onboard kyc",
    },
    {
      id: "record-deposit",
      label: "Record a deposit",
      hint: "Grade it and issue a receipt",
      href: "/commodity-management?action=deposit",
      icon: BoxAdd,
      keywords: "new deposit receipt intake",
    },
    {
      id: "awaiting-dispatch",
      label: "Withdrawals to dispatch",
      hint: "Approved and waiting for you",
      href: "/withdrawal-management?tab=approved",
      icon: TruckFast,
      keywords: "dispatch release goods",
    },
  ],
  [TENANT_ADMIN]: [
    {
      id: "add-manager",
      label: "Add a manager",
      hint: "Give someone desk access",
      href: "/managers?action=add",
      icon: UserAdd,
      keywords: "new manager staff",
    },
    {
      id: "add-warehouse",
      label: "Add a warehouse",
      hint: "A new facility, its managers and commodities",
      href: "/warehouse-management?action=add",
      icon: Buildings,
      keywords: "new warehouse facility",
    },
    {
      id: "link-requests",
      label: "Warehouse-link requests",
      hint: "Banks asking to lend at your warehouses",
      href: "/financiers?tab=onboarding",
      icon: Link2,
      keywords: "financier bank onboarding approve",
    },
  ],
  [FINANCIER]: [
    {
      id: "release-requests",
      label: "Release requests",
      hint: "Clients asking to lift a lien",
      href: "/pledge-requests?tab=release-request",
      icon: Link2,
      keywords: "lien release approve",
    },
    {
      id: "onboard-warehouse",
      label: "Request a warehouse link",
      hint: "Start lending at another warehouse",
      href: "/warehouse-management?action=onboard",
      icon: Buildings,
      keywords: "onboard warehouse link",
    },
  ],
  [GLOBAL_ADMIN]: [
    {
      id: "add-institution",
      label: "Add an institution",
      hint: "Onboard a collateral manager",
      href: "/institutions?action=add",
      icon: Buildings,
      keywords: "new tenant institution organisation",
    },
    {
      id: "add-financier",
      label: "Add a financier",
      hint: "Onboard a bank",
      href: "/financiers?action=add",
      icon: Bank,
      keywords: "new bank financier",
    },
  ],
};

const ACCOUNT_SETTINGS: Omit<Command, "group">[] = [
  {
    id: "profile",
    label: "Profile",
    hint: "Name, photo and contact details",
    href: "/settings?tab=profile",
    icon: UserEdit,
  },
  {
    id: "security",
    label: "Security",
    hint: "Password, PIN and two-factor",
    href: "/settings?tab=security",
    icon: ShieldTick,
    keywords: "password pin 2fa two-factor otp",
  },
  {
    id: "notifications",
    label: "Notification settings",
    hint: "Choose what you hear about",
    href: "/settings?tab=notifications",
    icon: Notification,
  },
];

/** The organisation's setup, which only the tenant admin changes. */
const ORGANISATION_SETTINGS: Omit<Command, "group">[] = [
  {
    id: "grading",
    label: "Grading",
    hint: "Commodities and their grading parameters",
    href: "/settings?tab=grading",
    icon: Ranking,
    keywords: "commodity parameters quality",
  },
  {
    id: "storage-fees",
    label: "Storage fees",
    hint: "Fee policies by warehouse and commodity",
    href: "/settings?tab=storage-fee",
    icon: Chart,
    keywords: "fee policy rate pricing",
  },
  {
    id: "prices",
    label: "Reference prices",
    hint: "What receipts are valued at",
    href: "/settings?tab=prices",
    icon: Tag2,
    keywords: "valuation price market",
  },
  {
    id: "payments",
    label: "Payments",
    hint: "Handling fee and payment accounts",
    href: "/settings?tab=payments",
    icon: Card,
    keywords: "bank account handling fee",
  },
];

/** Everything the command palette offers this role. */
export const commandsForRole = (role: UserRole): Command[] => [
  ...ACTIONS[role].map((c) => ({ ...c, group: "Actions" as const })),
  ...flatNavigation(role)
    // Settings has its own entries.
    .filter((item) => item.href && item.href !== "/settings")
    .map((item) => ({
      id: `go:${item.href}`,
      group: "Go to" as const,
      label: item.label,
      href: item.href as string,
      icon: item.icon,
    })),
  ...[
    ...(role === TENANT_ADMIN ? ORGANISATION_SETTINGS : []),
    ...ACCOUNT_SETTINGS,
  ].map((c) => ({ ...c, group: "Settings" as const })),
];
