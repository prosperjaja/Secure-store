"use client";

import { Pledge, PledgeStatus } from "@/src/api/types/collateral";
import { useCancelPledge } from "@/src/hooks/collateral/use-pledges";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { formatDateTime, formatQtyUnit } from "../../lib/format";
import { closeIfStale } from "@/src/lib/conflicts";
import { PLEDGE_STATUS_LABEL, formatNaira } from "./shared";
import { DrawerShell } from "../shared/collateral-ui";
import { useDrawerContext } from "../providers/drawer-provider";
import { useDetailDrawer } from "@/src/hooks/use-detail-drawer";

const STATUS_EXPLAINER: Record<PledgeStatus, string> = {
  PENDING:
    "Waiting for the financier's decision. You can cancel until they decide.",
  ACCEPTED:
    "The financier accepted. A lien is active on this volume until they release it.",
  REJECTED: "The financier declined this pledge. The volume is free again.",
  EXPIRED:
    "The financier didn't decide in time, so the volume was returned to you.",
  CANCELLED: "You cancelled this pledge before a decision was made.",
};

type PledgeDetailModalProps = {
  pledge: Pledge | null;
  onClose: () => void;
};

/** Full breakdown of one pledge, with cancel while it's still pending. */
const PledgeDetailPanel = ({ pledge }: { pledge: Pledge }) => {
  const { closeDrawer } = useDrawerContext();
  const cancelPledge = useCancelPledge();

  const rows: { label: string; value: string }[] = [
    { label: "Financier", value: pledge.financier.name },
    { label: "Receipt", value: pledge.receipt.receiptNumber },
    {
      label: "Commodity",
      value: `${pledge.receipt.commodity}${pledge.receipt.grade ? ` · ${pledge.receipt.grade}` : ""}`,
    },
    { label: "Warehouse", value: pledge.warehouse.name },
    {
      label: "Quantity",
      value: formatQtyUnit(pledge.quantity, pledge.receipt.unit),
    },
    {
      label: "Valuation at pledge",
      value: formatNaira(pledge.valuationAtPledge),
    },
    { label: "Submitted", value: formatDateTime(pledge.createdAt) },
    ...(pledge.status === "PENDING"
      ? [{ label: "Expires", value: formatDateTime(pledge.expiresAt) }]
      : [{ label: "Decided", value: formatDateTime(pledge.decidedAt) }]),
  ];

  const isPending = pledge.status === "PENDING";

  return (
    <DrawerShell
      eyebrow="Pledge"
      title="Pledge details"
      subtitle={`Receipt ${pledge.receipt.receiptNumber} · ${pledge.financier.name}`}
      icon={null}
      onClose={closeDrawer}
      closeDisabled={cancelPledge.isPending}
      footer={
        <>
          <Button
            variant="default"
            onClick={closeDrawer}
            disabled={cancelPledge.isPending}
          >
            Close
          </Button>
          {isPending && (
            <Button
              variant="danger"
              loading={cancelPledge.isPending}
              onClick={() =>
                cancelPledge.mutate(pledge.id, {
                  onSuccess: closeDrawer,
                  // Decided or expired first: nothing left to cancel.
                  onError: closeIfStale(closeDrawer),
                })
              }
            >
              Cancel pledge
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3.5">
          <p className="flex-1 text-sm text-gray-600">
            {STATUS_EXPLAINER[pledge.status]}
          </p>
          <StatusBadge
            status={pledge.status}
            label={PLEDGE_STATUS_LABEL[pledge.status]}
          />
        </div>

        <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 px-4 py-2.5"
            >
              <dt className="text-sm text-gray-500">{row.label}</dt>
              <dd className="text-right text-sm font-medium text-gray-900 tabular-nums">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        {pledge.clientNote && (
          <div className="rounded-lg border border-gray-200 px-4 py-3">
            <span className="mb-1 block text-xs text-gray-500">Your note</span>
            <p className="text-sm text-gray-700">{pledge.clientNote}</p>
          </div>
        )}

        {pledge.decisionReason && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3">
            <span className="mb-1 block text-xs text-danger-700">
              Financier&apos;s reason
            </span>
            <p className="text-sm text-gray-700">{pledge.decisionReason}</p>
          </div>
        )}

      </div>
    </DrawerShell>
  );
};

/** Shows a pledge's details in the shared drawer while `pledge` is set;
 *  closing it calls `onClose`. */
export const PledgeDetailDrawer = ({
  pledge,
  onClose,
}: PledgeDetailModalProps) => {
  useDetailDrawer(
    pledge?.id ?? null,
    () => ({
      title: "Pledge details",
      size: "md",
      component: pledge ? (
        <PledgeDetailPanel key={pledge.id} pledge={pledge} />
      ) : null,
    }),
    onClose,
  );
  return null;
};
