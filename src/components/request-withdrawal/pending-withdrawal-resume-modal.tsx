"use client";

import { Modal } from "@mantine/core";
import {
  ArrowRight2,
  CloseCircle,
  InfoCircle,
  Refresh,
  Timer1,
} from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { PendingWithdrawalExisting } from "../../lib/withdrawal-error";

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

const fmtDate = (v?: string | null) => {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

const fmtTime = (v?: string | null) => {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const Row = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between gap-3 py-2 border-b border-dashed border-gray-100 last:border-0">
    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
      {label}
    </span>
    <span className="text-sm font-semibold text-[#101828] tabular-nums">
      {value}
    </span>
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
      withCloseButton={false}
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      classNames={{ content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]" }}
    >
      {existing && (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#FFFAEB] text-[#B54708] flex-shrink-0">
              <InfoCircle size={20} color="currentColor" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <h3 className="text-base font-bold tracking-tight text-[#101828]">
                A withdrawal is already in progress
              </h3>
              <p className="text-sm text-[#475467] leading-relaxed">
                This receipt has an open request awaiting payment. Resume
                that one, or cancel it before starting a new one.
              </p>
            </div>
          </div>

          {/* Existing-row summary */}
          <div className="rounded-xl border border-[#E0DDFF] bg-gradient-to-br from-[#FBFAFF] via-white to-[#F4F3FF]/40 p-4 flex flex-col">
            {existing.reference && (
              <Row
                label="Reference"
                value={
                  <span className="font-mono text-xs text-[#5925DC]">
                    {existing.reference}
                  </span>
                }
              />
            )}
            {typeof existing.quantity === "number" && (
              <Row
                label="Quantity"
                value={
                  <>
                    {existing.quantity.toLocaleString()}
                    {unit ? ` ${unit}` : ""}
                  </>
                }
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
            {fmtDate(existing.plannedDate) && (
              <Row label="Planned date" value={fmtDate(existing.plannedDate)} />
            )}
            {fmtTime(existing.createdAt) && (
              <Row
                label="Started"
                value={
                  <span className="inline-flex items-center gap-1 text-[#475467]">
                    <Timer1 size={12} color="currentColor" variant="Bold" />
                    {fmtTime(existing.createdAt)}
                  </span>
                }
              />
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2">
            <Button
              variant="primary"
              onClick={() => onResume(existing)}
              disabled={busy}
              leftSection={
                <ArrowRight2 size={16} color="#fff" variant="Bold" />
              }
              classNames={{
                root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50",
              }}
            >
              Resume this withdrawal
            </Button>
            <Button
              variant="outline"
              onClick={() => onCancelAndRetry(existing)}
              loading={busy}
              disabled={busy}
              leftSection={
                <Refresh size={16} color="#B42318" variant="Bold" />
              }
              classNames={{
                root: "!rounded-lg !border-[#FECDCA] !text-[#B42318] hover:!bg-[#FEF3F2] disabled:!opacity-60",
              }}
            >
              Cancel it &amp; start over with the new details
            </Button>
            <button
              type="button"
              onClick={onAbandon}
              disabled={busy}
              className="inline-flex items-center justify-center gap-1.5 h-9 text-xs font-semibold text-[#667085] hover:text-[#344054] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <CloseCircle size={14} color="currentColor" />
              Leave this for later
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};
