"use client";

import { Modal } from "@mantine/core";

import { Button } from "../ui/mantine/button";
import { PendingWithdrawalExisting } from "../../lib/withdrawal-error";
import { formatDate, formatDateTime, formatQty } from "../../lib/format";

interface Props {
  existing: PendingWithdrawalExisting | null;
  onResume: (existing: PendingWithdrawalExisting) => void;
  onCancelAndRetry: (existing: PendingWithdrawalExisting) => void;
  onAbandon: () => void;
  /** Disables both action buttons while the create-or-cancel chain runs. */
  busy?: boolean;
  /** Unit suffix for the quantity row — usually the receipt's unit. */
  unit?: string | null;
}

const Row = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-2.5 last:border-0">
    <dt className="text-sm text-gray-500">{label}</dt>
    <dd className="text-sm font-medium text-gray-900 tabular-nums">{value}</dd>
  </div>
);

export const PendingWithdrawalResumeModal = ({
  existing,
  onResume,
  onCancelAndRetry,
  onAbandon,
  busy,
  unit,
}: Props) => {
  return (
    <Modal
      opened={Boolean(existing)}
      onClose={() => {
        if (busy) return;
        onAbandon();
      }}
      centered
      size="md"
      radius="lg"
      title={
        <div className="flex flex-col">
          <span className="text-base font-semibold text-gray-900">
            A withdrawal is already in progress
          </span>
          <span className="text-sm font-normal text-gray-500">
            This receipt has an open request awaiting payment. Resume it, or
            cancel it and start a new one.
          </span>
        </div>
      }
      closeButtonProps={{ disabled: busy, "aria-label": "Leave this for later" }}
    >
      {existing && (
        <div className="flex flex-col gap-5">
          <dl className="rounded-lg border border-gray-200">
            {existing.reference && (
              <Row label="Reference" value={existing.reference} />
            )}
            {typeof existing.quantity === "number" && (
              <Row
                label="Quantity"
                value={`${formatQty(existing.quantity)}${unit ? ` ${unit}` : ""}`}
              />
            )}
            {typeof existing.fee === "number" && (
              <Row
                label="Estimated fee"
                value={`₦${existing.fee.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
              />
            )}
            {existing.plannedDate && (
              <Row label="Planned date" value={formatDate(existing.plannedDate)} />
            )}
            {existing.createdAt && (
              <Row label="Started" value={formatDateTime(existing.createdAt)} />
            )}
          </dl>

          <div className="flex flex-col gap-2">
            <Button
              variant="primary"
              onClick={() => onResume(existing)}
              disabled={busy}
            >
              Resume this withdrawal
            </Button>
            <Button
              variant="default"
              onClick={() => onCancelAndRetry(existing)}
              loading={busy}
            >
              Cancel it and start over with the new details
            </Button>
            <Button variant="subtle" onClick={onAbandon} disabled={busy}>
              Leave this for later
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};
