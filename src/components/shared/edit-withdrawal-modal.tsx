"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, TextInput, Textarea } from "@mantine/core";
import { Calendar, Edit2, Lock } from "iconsax-reactjs";

import { EditWithdrawalPayload } from "../../api/types/withdrawals";
import {
  EditorRole,
  evaluateWithdrawalEdit,
} from "../../lib/edit-permissions";

interface WithdrawalLike {
  id?: string;
  reference?: string | null;
  status?: string | null;
  reason?: string | null;
  plannedDate?: string | null;
  [key: string]: unknown;
}

interface Props {
  opened: boolean;
  onClose: () => void;
  withdrawal: WithdrawalLike | null;
  role: EditorRole;
  isSubmitting?: boolean;
  onSubmit: (payload: EditWithdrawalPayload) => void;
}

/**
 * Withdrawal edit modal. State machine is narrow — reason + plannedDate +
 * editReason are the only editable fields, and the role × state matrix
 * decides whether to surface the form at all.
 */
export const EditWithdrawalModal = ({
  opened,
  onClose,
  withdrawal,
  role,
  isSubmitting,
  onSubmit,
}: Props) => {
  const decision = useMemo(
    () => evaluateWithdrawalEdit({ status: withdrawal?.status, role }),
    [withdrawal?.status, role]
  );

  const initial = useMemo(
    () => ({
      reason: withdrawal?.reason ?? "",
      plannedDate: withdrawal?.plannedDate?.slice(0, 10) ?? "",
    }),
    [withdrawal]
  );

  const [reason, setReason] = useState(initial.reason);
  const [plannedDate, setPlannedDate] = useState(initial.plannedDate);
  const [editReason, setEditReason] = useState("");

  useEffect(() => {
    if (!opened) return;
    setReason(initial.reason);
    setPlannedDate(initial.plannedDate);
    setEditReason("");
  }, [opened, initial]);

  const diff: EditWithdrawalPayload = useMemo(() => {
    const out: EditWithdrawalPayload = {};
    if (reason.trim() !== (initial.reason ?? "").trim())
      out.reason = reason.trim();
    if (plannedDate && plannedDate !== initial.plannedDate)
      out.plannedDate = plannedDate;
    if (editReason.trim()) out.editReason = editReason.trim();
    return out;
  }, [reason, plannedDate, editReason, initial]);

  const hasContent = "reason" in diff || "plannedDate" in diff;
  const hasNothing = Object.keys(diff).length === 0;
  const missingReason = hasContent && !editReason.trim();

  const handleSubmit = () => {
    if (hasNothing || missingReason) return;
    onSubmit(diff);
  };

  if (!withdrawal) return null;
  const statusLabel = String(withdrawal.status ?? "").toUpperCase();

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title=""
      size="md"
      radius="lg"
      padding={0}
      withCloseButton={false}
      centered
    >
      <div className="flex flex-col">
        <div
          className="relative px-6 py-5 text-white overflow-hidden rounded-t-[12px]"
          style={{
            backgroundImage:
              "radial-gradient(at 18% 22%, rgba(168,85,247,0.45) 0%, transparent 55%), radial-gradient(at 82% 78%, rgba(56,80,217,0.6) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#a855f7]/25 blur-3xl" />
          <div className="relative flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              <Edit2 size={20} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                Edit withdrawal
              </span>
              <h2 className="text-lg font-bold tracking-tight">
                {withdrawal.reference ?? "Edit withdrawal"}
              </h2>
              <p className="text-xs text-white/80">
                Status: <span className="font-mono">{statusLabel || "—"}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {!decision.canEdit && (
            <div className="flex items-start gap-3 rounded-xl border border-[#FEDF89] bg-[#FFFAEB] px-4 py-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#B54708] flex-shrink-0">
                <Lock size={14} color="currentColor" variant="Bold" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#93370D]">
                  Edit not available
                </span>
                <p className="text-xs text-[#7A2E0E] leading-relaxed">
                  {decision.reason}
                </p>
              </div>
            </div>
          )}

          <Textarea
            label="Reason"
            placeholder="Why is this commodity being withdrawn?"
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
            disabled={!decision.canEdit}
            autosize
            minRows={2}
            maxRows={4}
            classNames={{
              label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
              input: "!text-sm !text-[#101828] !border-[#D0D5DD] !rounded-lg",
            }}
          />

          <TextInput
            label="Planned withdrawal date"
            type="date"
            value={plannedDate}
            onChange={(e) => setPlannedDate(e.currentTarget.value)}
            disabled={!decision.canEdit}
            leftSection={<Calendar size={14} color="#667085" />}
            classNames={{
              label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
              input: "!h-10 !text-sm !text-[#101828] !border-[#D0D5DD]",
            }}
          />

          <Textarea
            label="Reason for edit"
            placeholder="e.g. Client requested later pickup date"
            value={editReason}
            onChange={(e) => setEditReason(e.currentTarget.value)}
            disabled={!decision.canEdit}
            error={
              missingReason
                ? "Add a short rationale — it's stamped on the audit row."
                : undefined
            }
            autosize
            minRows={2}
            maxRows={4}
            classNames={{
              label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
              input: "!text-sm !text-[#101828] !border-[#D0D5DD] !rounded-lg",
            }}
          />
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-gray-100 bg-[#FAFAFC]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 h-10 rounded-lg text-sm font-semibold text-[#344054] border border-[#D0D5DD] hover:bg-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={
              isSubmitting ||
              !decision.canEdit ||
              hasNothing ||
              missingReason
            }
            className="inline-flex items-center gap-2 px-5 h-10 rounded-lg text-sm font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] hover:opacity-95 cursor-pointer shadow-[0_6px_16px_-6px_rgba(74,58,255,0.5)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting && (
              <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
            )}
            Save changes
          </button>
        </div>
      </div>
    </Modal>
  );
};
