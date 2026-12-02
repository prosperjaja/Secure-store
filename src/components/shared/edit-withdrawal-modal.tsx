"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, TextInput, Textarea } from "@mantine/core";
import { Calendar, Lock } from "iconsax-reactjs";

import { EditWithdrawalPayload } from "../../api/types/withdrawals";
import {
  EditorRole,
  evaluateWithdrawalEdit,
} from "../../lib/edit-permissions";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { gray } from "../ui/tokens";
import { ModalFooter, ModalHeader, Notice } from "./collateral-ui";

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

/** Today as YYYY-MM-DD, in the user's time zone. */
const localIsoDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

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
  // The backend refuses a planned date in the past (batch 2D).
  const pastDate =
    "plannedDate" in diff && (diff.plannedDate ?? "") < localIsoDate();

  const handleSubmit = () => {
    if (hasNothing || missingReason || pastDate) return;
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
        <ModalHeader
          eyebrow="Edit withdrawal"
          title={withdrawal.reference ?? "Edit withdrawal"}
          description={
            <span className="inline-flex items-center gap-2">
              Status
              {statusLabel ? (
                <StatusBadge status={statusLabel} />
              ) : (
                <span>—</span>
              )}
            </span>
          }
          onClose={onClose}
          closeDisabled={isSubmitting}
        />

        <div className="flex flex-col gap-4 p-5">
          {!decision.canEdit && (
            <Notice
              tone="warning"
              icon={<Lock size={16} color="currentColor" variant="Bold" />}
              title="Edit not available"
            >
              {decision.reason}
            </Notice>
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
          />

          <TextInput
            label="Planned withdrawal date"
            type="date"
            min={localIsoDate()}
            value={plannedDate}
            onChange={(e) => setPlannedDate(e.currentTarget.value)}
            disabled={!decision.canEdit}
            leftSection={<Calendar size={16} color={gray[500]} />}
            description={
              String(withdrawal.status ?? "").toUpperCase() === "PENDING_PAYMENT"
                ? "Changing it re-prices the storage fee."
                : "The fee stays as paid. Collecting after the paid-for date adds a late fee."
            }
            inputWrapperOrder={["label", "input", "description", "error"]}
            error={pastDate ? "Pick today or a later date." : undefined}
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
          />
        </div>

        <ModalFooter>
          <Button variant="default" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            loading={isSubmitting}
            disabled={
              isSubmitting ||
              !decision.canEdit ||
              hasNothing ||
              missingReason ||
              pastDate
            }
          >
            Save changes
          </Button>
        </ModalFooter>
      </div>
    </Modal>
  );
};
