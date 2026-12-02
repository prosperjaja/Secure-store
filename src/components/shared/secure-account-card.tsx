"use client";

import { ShieldTick } from "iconsax-reactjs";

import { useAuth } from "../../contexts/auth-context";
import { UserRole } from "../../types/auth";
import { ChecklistCard, ChecklistItem } from "./checklist-card";

/**
 * "Secure your account" for clients and warehouse managers who haven't set
 * a PIN (or, for clients, turned on two-factor). A manager's PIN is what
 * signs them in at the warehouse desk; a client's PIN and a one-time code
 * confirm withdrawals, trades and pledges (R-38).
 */
export const SecureAccountCard = () => {
  const { user } = useAuth();
  if (!user) return null;
  const isClient = user.role === UserRole.CLIENT;
  const isManager = user.role === UserRole.WAREHOUSE_MANAGER;
  // Unknown until /users/me reports it: say nothing rather than nag.
  if ((!isClient && !isManager) || user.transactionPinSet === undefined) {
    return null;
  }

  const items: ChecklistItem[] = [
    {
      key: "pin",
      label: "Set your transaction PIN",
      hint: isManager
        ? "You need it to sign in at the warehouse desk."
        : "With two-factor on, it confirms withdrawals, trades and pledges.",
      done: Boolean(user.transactionPinSet),
      href: "/settings?tab=security",
      cta: "Set a PIN",
    },
    ...(isClient
      ? [
          {
            key: "2fa",
            label: "Turn on two-factor",
            hint: "Each withdrawal, trade and pledge then needs your PIN and a code from your email.",
            done: Boolean(user.twoFactorEnabled),
            href: "/settings?tab=security",
            cta: "Turn it on",
          },
        ]
      : []),
  ];

  return (
    <ChecklistCard
      icon={<ShieldTick size={20} color="#fff" variant="Bold" />}
      title="Secure your account"
      description="A minute now keeps your goods and your account safe."
      items={items}
      storageKey={`ss:secure-account-dismissed:${user.id}`}
    />
  );
};
