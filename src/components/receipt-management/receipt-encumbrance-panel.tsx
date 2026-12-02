"use client";

import { useState } from "react";
import { Skeleton } from "@mantine/core";

import { ReceiptEncumbranceDetail } from "@/src/api/types/collateral";
import { useCancelPledge } from "@/src/hooks/collateral/use-pledges";
import { Button } from "../ui/mantine/button";
import { GlossaryTerm, Term } from "../shared/term";
import { StatusBadge } from "../ui/status-badge";
import { formatDate, formatQty, formatUnit } from "../../lib/format";

type ReceiptEncumbrancePanelProps = {
  detail?: ReceiptEncumbranceDetail;
  loading: boolean;
};

/**
 * Client view of a receipt's collateral position: how much is free vs pledged
 * vs under lien, who holds the liens, and pending pledges (cancellable while
 * the financier hasn't decided).
 */
export const ReceiptEncumbrancePanel = ({
  detail,
  loading,
}: ReceiptEncumbrancePanelProps) => {
  const cancelPledge = useCancelPledge();
  // Cancelling asks first, in the row (R-34).
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton height={14} width={140} radius="xl" />
        <Skeleton height={68} radius="md" />
      </div>
    );
  }
  if (!detail) return null;

  const { encumbrance, liens, pendingPledges } = detail;
  const unit = formatUnit(encumbrance.unit);
  const hasAny =
    Number(encumbrance.pledgePending) > 0 || Number(encumbrance.liened) > 0;

  const strip: {
    label: string;
    term: GlossaryTerm;
    value: string | number | null | undefined;
    note?: string;
  }[] = [
    { label: "Free", term: "free", value: encumbrance.available },
    { label: "Pledge pending", term: "pledge", value: encumbrance.pledgePending },
    {
      label: "Under lien",
      term: "lien",
      value: encumbrance.liened,
      note:
        Number(encumbrance.releasePending) > 0
          ? `${formatQty(encumbrance.releasePending)} release pending`
          : undefined,
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      <h4 className="text-sm font-semibold text-gray-900">
        Collateral position
      </h4>

      <div className="grid grid-cols-3 divide-x divide-gray-100 rounded-lg border border-gray-200">
        {strip.map((c) => (
          <div key={c.label} className="flex min-w-0 flex-col gap-0.5 p-3">
            <span className="text-xs text-gray-500">
              <Term name={c.term}>{c.label}</Term>
            </span>
            <span className="text-sm font-semibold text-gray-900 tabular-nums sm:text-base">
              {formatQty(c.value)}{" "}
              <span className="text-xs font-medium text-gray-500">{unit}</span>
            </span>
            {c.note && <span className="text-xs text-gray-500">{c.note}</span>}
          </div>
        ))}
      </div>

      {hasAny && (
        <ul className="flex flex-col divide-y divide-gray-100 rounded-lg border border-gray-200">
          {liens.map((lien) => (
            <li
              key={lien.id}
              className="flex items-center justify-between gap-3 px-3.5 py-3"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-medium text-gray-900">
                  {lien.financier.name}
                </span>
                <span className="text-xs text-gray-500 tabular-nums">
                  {formatQty(lien.quantity)} {unit} under lien since{" "}
                  {formatDate(lien.placedAt)}
                </span>
              </div>
              <StatusBadge
                status={lien.status === "PARTIALLY_RELEASED" ? lien.status : "LIEN"}
              />
            </li>
          ))}

          {pendingPledges.map((pledge) => (
            <li
              key={pledge.id}
              className="flex items-center justify-between gap-3 px-3.5 py-3"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-gray-900">
                    {pledge.financierName}
                  </span>
                  <StatusBadge status="HELD_PLEDGE_PENDING" />
                </span>
                <span className="text-xs text-gray-500 tabular-nums">
                  {formatQty(pledge.quantity)} {unit} · expires{" "}
                  {formatDate(pledge.expiresAt)}
                </span>
                {confirmingId === pledge.id && (
                  <span className="text-xs text-gray-600">
                    Cancel this pledge? The financier can no longer accept it,
                    and the volume is free again.
                  </span>
                )}
              </div>
              {confirmingId === pledge.id ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant="subtle"
                    size="xs"
                    disabled={cancelPledge.isPending}
                    onClick={() => setConfirmingId(null)}
                  >
                    Keep
                  </Button>
                  <Button
                    variant="danger"
                    size="xs"
                    loading={cancelPledge.isPending}
                    onClick={() =>
                      cancelPledge.mutate(pledge.id, {
                        onSuccess: () => setConfirmingId(null),
                      })
                    }
                  >
                    Cancel pledge
                  </Button>
                </div>
              ) : (
                <Button
                  variant="subtle"
                  size="sm"
                  className="shrink-0"
                  disabled={cancelPledge.isPending}
                  onClick={() => setConfirmingId(pledge.id)}
                >
                  Cancel
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
