"use client";

import { ReactNode } from "react";
import { Skeleton } from "@mantine/core";
import {
  Danger,
  Key,
  ShieldTick,
  Sms,
  UserAdd,
} from "iconsax-reactjs";

import { TenantManagerItem } from "@/src/api/types/admin-global";
import { Notice, SectionCard } from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { brand, semantic } from "../ui/tokens";
import { PersonActionKind, PersonRow, isDisabledPerson } from "./person-actions";

const Remedy = ({
  icon,
  when,
  then,
}: {
  icon: ReactNode;
  when: string;
  then: string;
}) => (
  <li className="flex items-start gap-2.5">
    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white ring-1 ring-inset ring-gray-200">
      {icon}
    </span>
    <span className="min-w-0 pt-1 text-sm text-gray-600">
      <span className="font-medium text-gray-900">{when}</span> {then}
    </span>
  </li>
);

/**
 * The organisation's tenant admins, and the global admin's ways to get the
 * organisation back in when it's locked out: add an admin, send a reset
 * link, fix a contact email. Every action is audited.
 */
export const AdminAccess = ({
  tenantName,
  admins,
  loading,
  error,
  onRetry,
  busy,
  onAdd,
  onAction,
  onEnable,
}: {
  tenantName: string;
  admins: TenantManagerItem[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  busy: boolean;
  onAdd: () => void;
  onAction: (kind: PersonActionKind, person: TenantManagerItem) => void;
  onEnable: (person: TenantManagerItem) => void;
}) => {
  const active = admins.filter((a) => !isDisabledPerson(a)).length;
  const lockedOut = !loading && !error && active === 0;

  return (
    <SectionCard
      icon={<ShieldTick size={16} color={brand[700]} />}
      iconColor={brand[700]}
      iconBg="bg-brand-50"
      tint="bg-white"
      ring="ring-gray-200"
      title="Admin access"
      subtitle={`Who runs ${tenantName} on SecureStore, and how to get them back in.`}
    >
      {lockedOut && (
        <Notice
          tone="warning"
          icon={<Danger size={16} color={semantic.warning[700]} />}
          title={
            admins.length === 0 ? "No admin yet" : "No active admin"
          }
        >
          {tenantName} can&apos;t manage its warehouses, staff or clients
          until it has one. Add an admin to get them going again.
        </Notice>
      )}

      <ul className="flex flex-col gap-2.5 rounded-xl bg-gray-50 p-3.5">
        <Remedy
          icon={<UserAdd size={15} color={brand[700]} />}
          when="Their only admin left?"
          then="Add a new admin."
        />
        <Remedy
          icon={<Key size={15} color={brand[700]} />}
          when="An admin can't sign in?"
          then="Send a reset link from the menu next to their name."
        />
        <Remedy
          icon={<Sms size={15} color={brand[700]} />}
          when="Their email was wrong?"
          then="Change their contact email from the same menu, and send the link there."
        />
      </ul>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-gray-500">
            {loading
              ? "Admins"
              : `${admins.length} admin${admins.length === 1 ? "" : "s"}`}
          </span>
          <Button
            variant={lockedOut ? "primary" : "default"}
            size="xs"
            onClick={onAdd}
            leftSection={
              <UserAdd size={14} color={lockedOut ? "#fff" : brand[700]} />
            }
          >
            Add admin
          </Button>
        </div>

        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} height={62} radius="md" />
          ))
        ) : error ? (
          <p className="rounded-lg border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-500">
            Couldn&apos;t load the admins.{" "}
            <button
              type="button"
              onClick={onRetry}
              className="font-medium text-brand-700 hover:underline"
            >
              Try again
            </button>
          </p>
        ) : admins.length === 0 ? null : (
          admins.map((a) => (
            <PersonRow
              key={a.id}
              person={a}
              busy={busy}
              onAction={onAction}
              onEnable={onEnable}
            />
          ))
        )}
      </div>

      <p className="text-xs text-gray-500">
        Each of these goes in the activity log with your name.
      </p>
    </SectionCard>
  );
};
