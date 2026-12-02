"use client";

import { CloseCircle } from "iconsax-reactjs";

import { useWmTransactionDetail } from "../../../hooks/wm/use-wm-transaction-detail";
import { EmptyState } from "../../shared/empty-state";
import {
  TransactionDetailBody,
  TransactionDetailSkeleton,
} from "../wm-transaction-detail-modal";
import { gray } from "../../ui/tokens";

const pretty = (raw?: string | null) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

/**
 * Full transaction breakdown for tenant admins, opened from a row on
 * Transaction reports. Reads the typed detail endpoint
 * (`/manager/transactions/:type/:id`, open to TA/GA) — the same payload
 * the warehouse-manager modal renders.
 */
export const TransactionDetailDrawer = ({
  type,
  id,
  onClose,
}: {
  type: string;
  id: string;
  onClose: () => void;
}) => {
  const { data, isLoading, isError, refetch } = useWmTransactionDetail(
    type,
    id
  );

  return (
    <div className="flex h-full flex-col bg-gray-50">
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-200 bg-white px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-brand-700">
            {pretty(type)} transaction
          </p>
          <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-gray-900">
            Transaction details
          </h2>
          <p className="text-sm text-gray-500">
            Everything recorded against this transaction, including the
            receipt lineage and ledger trail.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg outline-none hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-brand-600/30"
        >
          <CloseCircle size={20} color={gray[500]} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {isLoading ? (
          <TransactionDetailSkeleton />
        ) : isError ? (
          <EmptyState
            tone="error"
            title="Couldn't load this transaction"
            description="Something went wrong fetching the details."
            action={
              <button
                type="button"
                onClick={() => refetch()}
                className="text-sm font-medium text-brand-700 hover:underline"
              >
                Try again
              </button>
            }
          />
        ) : data && Object.keys(data).length > 0 ? (
          <TransactionDetailBody txn={data} />
        ) : (
          <EmptyState
            title="Transaction not found"
            description="It may have been removed, or it belongs to another institution."
          />
        )}
      </div>
    </div>
  );
};
