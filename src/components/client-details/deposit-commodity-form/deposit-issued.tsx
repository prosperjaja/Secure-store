"use client";

import { TickCircle } from "iconsax-reactjs";

import { formatQtyUnit } from "../../../lib/format";
import { StatusBadge } from "../../ui/status-badge";
import { semantic } from "../../ui/tokens";

export interface IssuedReceipt {
  receiptNumber?: string;
  /** The scorer's label, e.g. "Grade 2". */
  grade?: string;
  quantity?: number | string;
  unit?: string;
  commodity?: string;
  clientId: string;
  clientName: string;
}

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-4 py-2.5">
    <dt className="text-sm text-gray-500">{label}</dt>
    <dd className="min-w-0 text-right text-sm font-medium text-gray-900">
      {children}
    </dd>
  </div>
);

/**
 * What a recorded deposit produced: the receipt, waiting for the tenant
 * admin. The footer (in the form) offers the next step.
 */
export const DepositIssued = ({ receipt }: { receipt: IssuedReceipt }) => (
  <div className="flex flex-col items-center gap-6 py-4">
    <div className="animate-fade-up flex flex-col items-center gap-3 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-success-50 ring-8 ring-success-50/60">
        <TickCircle size={30} color={semantic.success[700]} variant="Bold" />
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold tracking-tight text-gray-900">
          Receipt issued
        </h3>
        <p className="mx-auto max-w-sm text-sm text-gray-500">
          It&apos;s with the tenant admin for approval, and{" "}
          {receipt.clientName || "the client"} has been told. Once it&apos;s
          approved, the goods can be withdrawn, traded or pledged.
        </p>
      </div>
    </div>

    {/* A receipt stub: perforated top edge, the number first. */}
    <div
      className="animate-fade-up w-full max-w-md rounded-xl border border-gray-200 bg-white px-5 pb-2 pt-4 shadow-xs [border-top-style:dashed]"
      style={{ animationDelay: "80ms" }}
    >
      <p className="text-xs font-medium uppercase tracking-[0.08em] text-gray-400">
        Warehouse receipt
      </p>
      <p className="mt-1 break-all font-mono text-xl font-semibold tracking-tight text-gray-900">
        {receipt.receiptNumber ?? "—"}
      </p>
      <dl className="mt-3 divide-y divide-gray-100 border-t border-gray-100">
        <Row label="Client">{receipt.clientName || "—"}</Row>
        {receipt.commodity && <Row label="Commodity">{receipt.commodity}</Row>}
        {receipt.quantity != null && (
          <Row label="Quantity">
            <span className="tabular-nums">
              {formatQtyUnit(receipt.quantity, receipt.unit)}
            </span>
          </Row>
        )}
        {receipt.grade && (
          <Row label="Grade">
            <StatusBadge tone="success" label={receipt.grade} />
          </Row>
        )}
        <Row label="Status">
          <StatusBadge status="PENDING_APPROVAL" />
        </Row>
      </dl>
    </div>
  </div>
);
