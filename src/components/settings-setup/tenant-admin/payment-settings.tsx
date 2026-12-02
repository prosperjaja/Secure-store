"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Skeleton } from "@mantine/core";
import { Edit2, Trash } from "iconsax-reactjs";

import { PanelHeader } from "./panel-parts";
import {
  AuditNote,
  BankAccountCard,
  CardAction,
  HandlingFeeCard,
  NoAccountCard,
  TileSkeleton,
} from "./payment-parts";
import { PaymentAccountModal } from "./payment-account-modal";
import { HandlingFeeModal } from "./payment-fee-modal";
import {
  RemoveAccountModal,
  ResetWarehouseModal,
} from "./payment-confirm-modals";
import {
  WarehouseAccountList,
  WarehouseAccountListSkeleton,
} from "./payment-warehouses";
import { Button } from "../../ui/mantine/button";
import { EmptyState } from "../../shared/empty-state";
import { WarehousePaymentAccount } from "../../../api/types/payment-settings";
import { usePaymentSettings } from "../../../hooks/payment-settings/use-payment-settings";

type Dialog =
  | { kind: "account" }
  | { kind: "remove-account" }
  | { kind: "fee" }
  | { kind: "warehouse-account"; warehouse: WarehousePaymentAccount }
  | { kind: "reset-warehouse"; warehouse: WarehousePaymentAccount };

/** Two tiles side by side once the panel is wide enough. */
const TOP_GRID =
  "grid grid-cols-1 gap-4 @2xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]";

/** How many warehouses fall back on the organisation's account. */
const usageLabel = (usingOrg: number, total: number) => {
  if (total === 0) return null;
  if (usingOrg === 0) return "Every warehouse has its own account";
  if (usingOrg === total) {
    return total === 1 ? "Used by your warehouse" : `Used by all ${total} warehouses`;
  }
  return `Used by ${usingOrg} of ${total} warehouses`;
};

/**
 * Tenant admin → Settings → Payments (batch 2D §2): where clients pay
 * withdrawal fees (the organisation's account, and any warehouse's own),
 * and the handling fee each withdrawal adds.
 */
export const PaymentSettings = () => {
  const router = useRouter();
  const settings = usePaymentSettings();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  const header = (
    <div className="flex flex-col gap-3">
      <PanelHeader
        title="Payments"
        description="Choose where clients pay withdrawal fees, and the handling fee each withdrawal adds."
      />
      <AuditNote />
    </div>
  );

  if (settings.isPending) {
    return (
      <div className="@container flex flex-col gap-6" aria-busy>
        {header}
        <div className={TOP_GRID}>
          <TileSkeleton />
          <TileSkeleton />
        </div>
        <div className="flex flex-col gap-3">
          <Skeleton height={14} width={180} radius="sm" />
          <WarehouseAccountListSkeleton />
        </div>
      </div>
    );
  }

  const data = settings.data;
  if (!data) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="rounded-2xl border border-gray-200/80 bg-white">
          <EmptyState
            tone="error"
            title="Couldn't load payment settings"
            description="Something went wrong talking to the server. Your settings haven't changed."
            action={
              <Button
                variant="default"
                size="sm"
                onClick={() => settings.refetch()}
                loading={settings.isFetching}
              >
                Try again
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const { warehouses } = data;
  const usingOrg = warehouses.filter((w) => !w.destination).length;
  const usage = usageLabel(usingOrg, warehouses.length);
  const dialogWarehouse =
    dialog && "warehouse" in dialog ? dialog.warehouse : null;

  return (
    <div className="@container flex flex-col gap-6">
      {header}

      <div className={TOP_GRID}>
        {data.destination ? (
          <BankAccountCard
            account={data.destination}
            eyebrow="Organisation account"
            footer={
              <>
                {usage && (
                  <span className="text-xs font-medium text-brand-200">
                    {usage}
                  </span>
                )}
                <div className="ml-auto flex items-center gap-2">
                  <CardAction
                    icon={<Edit2 size={14} color="currentColor" />}
                    onClick={() => setDialog({ kind: "account" })}
                  >
                    Edit
                  </CardAction>
                  <CardAction
                    tone="danger"
                    icon={<Trash size={14} color="currentColor" />}
                    onClick={() => setDialog({ kind: "remove-account" })}
                  >
                    Remove
                  </CardAction>
                </div>
              </>
            }
          />
        ) : (
          <NoAccountCard
            everyWarehouseHasOwn={warehouses.length > 0 && usingOrg === 0}
            onAdd={() => setDialog({ kind: "account" })}
          />
        )}
        <HandlingFeeCard
          amount={data.handlingFee}
          currency={data.currency}
          onEdit={() => setDialog({ kind: "fee" })}
        />
      </div>

      <section className="flex flex-col gap-3" aria-labelledby="warehouse-accounts">
        <div className="flex flex-col gap-0.5">
          <h3
            id="warehouse-accounts"
            className="flex items-center gap-2 text-sm font-semibold text-gray-900"
          >
            Warehouse accounts
            {warehouses.length > 0 && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium tabular-nums text-gray-600">
                {warehouses.length}
              </span>
            )}
          </h3>
          <p className="text-sm text-gray-500">
            Each warehouse uses the organisation&apos;s account unless you
            give it its own.
          </p>
        </div>
        <WarehouseAccountList
          warehouses={warehouses}
          onAddOwn={(warehouse) =>
            setDialog({ kind: "warehouse-account", warehouse })
          }
          onEdit={(warehouse) =>
            setDialog({ kind: "warehouse-account", warehouse })
          }
          onReset={(warehouse) =>
            setDialog({ kind: "reset-warehouse", warehouse })
          }
          emptyAction={
            <Button
              variant="default"
              size="sm"
              onClick={() => router.push("/warehouse-management")}
            >
              Go to warehouses
            </Button>
          }
        />
      </section>

      {/* Modals */}
      <PaymentAccountModal
        opened={dialog?.kind === "account"}
        onClose={close}
        current={data.destination}
      />
      <PaymentAccountModal
        opened={dialog?.kind === "warehouse-account"}
        onClose={close}
        warehouse={dialogWarehouse}
        current={dialogWarehouse?.destination ?? null}
      />
      <HandlingFeeModal
        opened={dialog?.kind === "fee"}
        onClose={close}
        current={data.handlingFee}
        currency={data.currency}
      />
      <RemoveAccountModal
        opened={dialog?.kind === "remove-account"}
        onClose={close}
        account={data.destination}
        warehouses={warehouses}
      />
      <ResetWarehouseModal
        opened={dialog?.kind === "reset-warehouse"}
        onClose={close}
        warehouse={dialogWarehouse}
        organisationAccount={data.destination}
      />
    </div>
  );
};
