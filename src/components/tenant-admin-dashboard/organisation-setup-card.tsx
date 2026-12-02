"use client";

import { Setting4 } from "iconsax-reactjs";

import { SetupStatusItem } from "../../api/types/dashboard";
import { useAuth } from "../../contexts/auth-context";
import { useSetupStatus } from "../../hooks/dashboard/use-setup-status";
import { ChecklistCard, ChecklistItem } from "../shared/checklist-card";

/** Names while there are one or two ("Kano", "Kano and Jos"), else a
 *  count ("3 warehouses"). */
const named = (names: string[], plural: string) =>
  names.length === 1
    ? names[0]
    : names.length === 2
      ? `${names[0]} and ${names[1]}`
      : `${names.length} ${plural}`;

const has = (count: number) => (count === 1 ? "has" : "have");

/** Each name once. */
const distinct = (names: string[]) => [...new Set(names)];

/**
 * A step's words and where it's done. The hint names what's missing when
 * that helps. A step this card doesn't know is left out.
 */
const toChecklistItem = (item: SetupStatusItem): ChecklistItem | null => {
  switch (item.key) {
    case "warehouses":
      return {
        key: item.key,
        done: item.done,
        label: "Add your warehouses",
        hint: "Managers, deposits and fees all belong to a warehouse.",
        href: "/warehouse-management",
        cta: "Add a warehouse",
      };
    case "commodities": {
      const names = item.withoutGrading.map((c) => c.name);
      return {
        key: item.key,
        done: item.done,
        label: "Set up commodities and grading",
        hint: names.length
          ? `${named(names, "commodities")} ${has(names.length)} no grading parameters yet, and every deposit is graded against them.`
          : "Every deposit is graded against a commodity's parameters.",
        href: "/settings?tab=grading",
        cta: "Set up grading",
      };
    }
    case "feePolicies": {
      const commodities = distinct(item.unpriced.map((u) => u.commodity));
      const warehouses = distinct(item.unpriced.map((u) => u.warehouse));
      const where =
        warehouses.length === 1
          ? warehouses[0]
          : `${warehouses.length} warehouses`;
      return {
        key: item.key,
        done: item.done,
        label: "Add a storage fee policy",
        hint: commodities.length
          ? `${named(commodities, "commodities")} at ${where} ${has(commodities.length)} no fee policy, so ${commodities.length === 1 ? "it" : "they"} can't be deposited there.`
          : "Deposits can't be recorded where no fee policy applies.",
        href: "/settings?tab=storage-fee",
        cta: "Add a policy",
      };
    }
    case "paymentAccount": {
      const names = item.warehousesWithout.map((w) => w.name);
      return {
        key: item.key,
        done: item.done,
        label: "Add a payment account",
        hint: names.length
          ? `${named(names, "warehouses")} ${has(names.length)} no payment account yet, so clients there can't see where to pay withdrawal fees.`
          : "Clients need to know where to pay withdrawal fees.",
        href: "/settings?tab=payments",
        cta: "Add an account",
      };
    }
    case "referencePrices":
      return {
        key: item.key,
        done: item.done,
        label: "Set reference prices",
        hint:
          item.unpriced === 1
            ? "One commodity has no reference price yet, so its receipts show no value."
            : item.unpriced > 1
              ? `${item.unpriced} commodities have no reference price yet, so their receipts show no value.`
              : "Receipts show their value, and banks can lend against them.",
        href: "/settings?tab=prices",
        cta: "Set prices",
      };
    case "managers": {
      const names = item.warehousesWithoutManagerWithPin.map((w) => w.name);
      return {
        key: item.key,
        done: item.done,
        label: "Give each warehouse a manager",
        hint: names.length
          ? `${named(names, "warehouses")} ${has(names.length)} no manager with a PIN, so nobody there can sign in at the desk.`
          : "Managers record deposits and hand over goods at the desk.",
        href: "/managers",
        cta: "Assign managers",
      };
    }
    case "deskCredentials": {
      // Set on each warehouse's own page, reached from the list.
      const names = item.warehousesWithout.map((w) => w.name);
      return {
        key: item.key,
        done: item.done,
        label: "Set up desk sign-in",
        hint: names.length
          ? `${named(names, "warehouses")} ${has(names.length)} no desk sign-in yet. Set one up on ${names.length === 1 ? "its" : "each warehouse's"} page.`
          : "Each warehouse's desk signs in with its own account, set on the warehouse's page.",
        href: "/warehouse-management",
        cta: "Open warehouses",
      };
    }
    default:
      return null;
  }
};

/**
 * "Set up your organisation" for a new tenant admin: what deposits,
 * payments, valuations and the desk need before the first client walks
 * in, as `GET /admin/setup-status` reports it (R-38). Nothing shows while
 * it loads, if it fails, or once the organisation is set up.
 */
export const OrganisationSetupCard = () => {
  const { user } = useAuth();
  const setup = useSetupStatus();

  if (!setup.data || setup.data.complete) return null;

  return (
    <ChecklistCard
      icon={<Setting4 size={20} color="#fff" variant="Bold" />}
      title="Set up your organisation"
      description="A few things deposits, payments and valuations need. Each one takes a minute."
      items={setup.data.items
        .map(toChecklistItem)
        .filter((i): i is ChecklistItem => i !== null)}
      storageKey={`ss:setup-checklist-dismissed:${user?.id ?? "anon"}`}
    />
  );
};
