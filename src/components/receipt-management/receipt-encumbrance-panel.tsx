"use client";

import { Skeleton } from "@mantine/core";
import { Bank, Coin } from "iconsax-reactjs";

import { ReceiptEncumbranceDetail } from "@/src/api/types/collateral";
import { useCancelPledge } from "@/src/hooks/collateral/use-pledges";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { ActionButton } from "../shared/collateral-ui";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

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

  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold text-[#101828] flex items-center gap-2">
        <Coin size={14} color="#667085" variant="Bold" />
        Collateral position
      </h4>

      {/* Free / pledge-pending / liened strip */}
      <div className="rounded-xl border border-gray-100 bg-white grid grid-cols-3 divide-x divide-gray-100 overflow-hidden">
        <div className="p-3.5 flex flex-col gap-0.5 bg-[radial-gradient(120%_120%_at_0%_0%,#ECFDF3_0%,#FFFFFF_60%)]">
          <span className="text-[10px] font-semibold text-[#067647] uppercase tracking-wider">
            Free
          </span>
          <span className="text-base font-bold text-[#067647] tabular-nums">
            {encumbrance.available}{" "}
            <span className="text-xs font-semibold">{unit}</span>
          </span>
        </div>
        <div className="p-3.5 flex flex-col gap-0.5 bg-[radial-gradient(120%_120%_at_50%_0%,#FFFAEB_0%,#FFFFFF_60%)]">
          <span className="text-[10px] font-semibold text-[#B54708] uppercase tracking-wider">
            Pledge Pending
          </span>
          <span className="text-base font-bold text-[#B54708] tabular-nums">
            {encumbrance.pledgePending}{" "}
            <span className="text-xs font-semibold">{unit}</span>
          </span>
        </div>
        <div className="p-3.5 flex flex-col gap-0.5 bg-[radial-gradient(120%_120%_at_100%_0%,#FEF3F2_0%,#FFFFFF_60%)]">
          <span className="text-[10px] font-semibold text-[#B42318] uppercase tracking-wider">
            Under Lien
          </span>
          <span className="text-base font-bold text-[#B42318] tabular-nums">
            {encumbrance.liened}{" "}
            <span className="text-xs font-semibold">{unit}</span>
          </span>
          {Number(encumbrance.releasePending) > 0 && (
            <span className="text-[10px] text-[#667085]">
              {encumbrance.releasePending} release pending
            </span>
          )}
        </div>
      </div>

      {hasAny && (
        <div className="flex flex-col gap-2">
          {liens.map((lien) => (
            <div
              key={lien.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#FEF3F2] flex-shrink-0">
                  <Bank size={15} color="#B42318" variant="Bold" />
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm font-semibold text-[#101828] truncate">
                    {lien.financier.name}
                  </span>
                  <span className="text-xs text-[#667085]">
                    {lien.quantity} {unit} under lien · since{" "}
                    {fmtDate(lien.placedAt)}
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#B42318] bg-[#FEF3F2] ring-1 ring-inset ring-[#B42318]/15 px-2.5 py-1 rounded-full shrink-0">
                {lien.status === "PARTIALLY_RELEASED"
                  ? "Partially released"
                  : "Liened"}
              </span>
            </div>
          ))}

          {pendingPledges.map((pledge) => (
            <div
              key={pledge.id}
              className="flex items-center justify-between gap-3 rounded-xl ring-1 ring-[#FEDF89]/60 bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)] px-3.5 py-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#FEDF89] flex-shrink-0">
                  <Bank size={15} color="#B54708" variant="Bold" />
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm font-semibold text-[#101828] truncate">
                    {pledge.financierName}
                  </span>
                  <span className="text-xs text-[#667085]">
                    Pledge pending · {pledge.quantity} {unit} ·
                    expires {fmtDate(pledge.expiresAt)}
                  </span>
                </div>
              </div>
              <ActionButton
                variant="ghostDanger"
                size="sm"
                disabled={cancelPledge.isPending}
                onClick={() => cancelPledge.mutate(pledge.id)}
              >
                Cancel
              </ActionButton>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
