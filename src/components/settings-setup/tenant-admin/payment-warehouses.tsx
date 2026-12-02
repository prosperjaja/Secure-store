"use client";

import { ReactNode } from "react";
import { Skeleton, Tooltip } from "@mantine/core";
import clsx from "clsx";
import { Add, ArrowRotateLeft, Edit2 } from "iconsax-reactjs";

import { AccountLine, AccountSourceBadge } from "./payment-parts";
import { Button } from "../../ui/mantine/button";
import { gray } from "../../ui/tokens";
import { EmptyState } from "../../shared/empty-state";
import { WarehousePaymentAccount } from "../../../api/types/payment-settings";

/*
 * The list reads as a table once the settings panel is wide enough (a
 * container query: the panel's width depends on the sidebar and the
 * settings nav, not just the viewport). Narrower, each warehouse stacks,
 * so nothing ever scrolls sideways and the actions stay in reach.
 */
const TABLE =
  "@2xl:grid @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_10rem] @2xl:items-center @2xl:gap-4";

const Shell = ({ children }: { children: ReactNode }) => (
  <div className="min-w-0 overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
    {children}
  </div>
);

export const WarehouseAccountList = ({
  warehouses,
  onAddOwn,
  onEdit,
  onReset,
  emptyAction,
}: {
  warehouses: WarehousePaymentAccount[];
  onAddOwn: (warehouse: WarehousePaymentAccount) => void;
  onEdit: (warehouse: WarehousePaymentAccount) => void;
  onReset: (warehouse: WarehousePaymentAccount) => void;
  emptyAction?: ReactNode;
}) => {
  if (warehouses.length === 0) {
    return (
      <Shell>
        <EmptyState
          title="No warehouses yet"
          description="Once you add a warehouse, you can give it its own account here."
          action={emptyAction}
        />
      </Shell>
    );
  }

  return (
    <Shell>
      <div
        aria-hidden
        className={clsx(
          "hidden border-b border-gray-200 bg-gray-50 px-4 py-2.5 text-xs font-medium text-gray-500",
          TABLE
        )}
      >
        <span>Warehouse</span>
        <span>Clients pay into</span>
        <span />
      </div>
      <ul className="divide-y divide-gray-100">
        {warehouses.map((w, i) => (
          <li
            key={w.id}
            className={clsx(
              "animate-fade-up flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-brand-25",
              TABLE
            )}
            style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}
          >
            <div className="flex min-w-0 flex-col items-start gap-1.5">
              <span
                className="max-w-full truncate text-sm font-medium text-gray-900"
                title={w.name}
              >
                {w.name}
              </span>
              <div className="flex max-w-full flex-wrap items-center gap-1.5">
                {w.code && (
                  <span className="max-w-full truncate rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-gray-600">
                    {w.code}
                  </span>
                )}
                <AccountSourceBadge warehouse={w} />
              </div>
            </div>

            <AccountLine account={w.effective} />

            <div className="flex items-center justify-end gap-1">
              {w.destination ? (
                <>
                  <Tooltip label="Edit account" withArrow>
                    <button
                      type="button"
                      onClick={() => onEdit(w)}
                      aria-label={`Edit the account for ${w.name}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
                    >
                      <Edit2 size={16} color={gray[600]} />
                    </button>
                  </Tooltip>
                  <Tooltip label="Use the organisation's account" withArrow>
                    <Button
                      variant="subtle"
                      size="xs"
                      onClick={() => onReset(w)}
                      aria-label={`Reset ${w.name} to the organisation's account`}
                      leftSection={
                        <ArrowRotateLeft size={14} color="currentColor" />
                      }
                    >
                      Reset
                    </Button>
                  </Tooltip>
                </>
              ) : (
                <Button
                  variant="default"
                  size="xs"
                  onClick={() => onAddOwn(w)}
                  aria-label={`Add own account for ${w.name}`}
                  leftSection={<Add size={14} color="currentColor" />}
                >
                  Add own account
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Shell>
  );
};

export const WarehouseAccountListSkeleton = ({ rows = 3 }: { rows?: number }) => (
  <Shell>
    <div className="hidden border-b border-gray-200 bg-gray-50 px-4 py-3 @2xl:block">
      <Skeleton height={10} width={240} radius="xl" />
    </div>
    <ul className="divide-y divide-gray-100">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex items-center gap-4 px-4 py-4">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton height={12} width="55%" radius="sm" />
            <Skeleton height={10} width="30%" radius="sm" />
          </div>
          <Skeleton height={36} width={36} radius="md" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton height={12} width="45%" radius="sm" />
            <Skeleton height={10} width="75%" radius="sm" />
          </div>
          <Skeleton
            height={28}
            width={112}
            radius="md"
            className="hidden @2xl:block"
          />
        </li>
      ))}
    </ul>
  </Shell>
);
