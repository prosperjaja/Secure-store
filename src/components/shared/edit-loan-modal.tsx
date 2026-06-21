"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Modal,
  NumberInput,
  Select,
  Skeleton,
  Textarea,
} from "@mantine/core";
import { Bank, Edit2, InfoCircle, Lock } from "iconsax-reactjs";

import {
  EditLoanPayload,
  Financier,
} from "../../api/types/loans";
import {
  EditorRole,
  evaluateLoanEdit,
  isFieldAllowed,
} from "../../lib/edit-permissions";

interface LoanLike {
  id?: string;
  reference?: string | null;
  status?: string | null;
  amount?: number | null;
  financierId?: string | null;
  financier?: { id?: string; name?: string } | null;
  notes?: string | null;
  monthlyPayment?: number | null;
  totalInterest?: number | null;
  tenureMonths?: number | null;
  interestRate?: number | null;
  [key: string]: unknown;
}

interface Props {
  opened: boolean;
  onClose: () => void;
  loan: LoanLike | null;
  role: EditorRole;
  financiers?: Financier[];
  isFinanciersLoading?: boolean;
  isSubmitting?: boolean;
  onSubmit: (payload: EditLoanPayload) => void;
}

const formatMoney = (n?: number | null): string => {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—";
  return `₦${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
};

/**
 * Loan edit modal. The PENDING branch surfaces the full amount /
 * financier / notes form with live recompute of the derived schedule.
 * APPROVED + ACTIVE strips down to a notes-only form (admin only) —
 * editing structural fields on a loan the client has already seen would
 * desync their payment schedule, so the server rejects and the modal
 * reflects that.
 */
export const EditLoanModal = ({
  opened,
  onClose,
  loan,
  role,
  financiers,
  isFinanciersLoading,
  isSubmitting,
  onSubmit,
}: Props) => {
  const decision = useMemo(
    () => evaluateLoanEdit({ status: loan?.status, role }),
    [loan?.status, role]
  );

  const initial = useMemo(
    () => ({
      amount: typeof loan?.amount === "number" ? loan.amount : "",
      financierId: loan?.financierId ?? loan?.financier?.id ?? "",
      notes: loan?.notes ?? "",
    }),
    [loan]
  );

  const [amount, setAmount] = useState<number | string>(initial.amount);
  const [financierId, setFinancierId] = useState<string>(initial.financierId);
  const [notes, setNotes] = useState<string>(initial.notes);
  const [editReason, setEditReason] = useState<string>("");

  useEffect(() => {
    if (!opened) return;
    setAmount(initial.amount);
    setFinancierId(initial.financierId);
    setNotes(initial.notes);
    setEditReason("");
  }, [opened, initial]);

  const financierOptions = (financiers ?? []).map((f) => ({
    value: f.id,
    label: f.name,
  }));

  const selectedFinancier = (financiers ?? []).find(
    (f) => f.id === financierId
  );

  // Local recompute mirroring the server's createLoan formula
  // (amount * rate / 100, divided across tenure). This is a preview —
  // the canonical values come back on the PATCH response.
  const preview = useMemo(() => {
    const a = typeof amount === "number" ? amount : Number(amount);
    if (
      !Number.isFinite(a) ||
      !selectedFinancier ||
      typeof selectedFinancier.interestRate !== "number"
    ) {
      return null;
    }
    const tenure =
      typeof loan?.tenureMonths === "number" && loan.tenureMonths > 0
        ? loan.tenureMonths
        : selectedFinancier.tenureMinMonths ?? 1;
    const totalInterest = (a * selectedFinancier.interestRate) / 100;
    const monthly = tenure > 0 ? (a + totalInterest) / tenure : a + totalInterest;
    return { totalInterest, monthly, tenure };
  }, [amount, selectedFinancier, loan?.tenureMonths]);

  const diff: EditLoanPayload = useMemo(() => {
    const out: EditLoanPayload = {};
    const a = typeof amount === "number" ? amount : Number(amount);
    if (
      Number.isFinite(a) &&
      a !==
        (typeof initial.amount === "number" ? initial.amount : Number(initial.amount)) &&
      isFieldAllowed(decision, "amount")
    ) {
      out.amount = a;
    }
    if (
      financierId &&
      financierId !== initial.financierId &&
      isFieldAllowed(decision, "financierId")
    ) {
      out.financierId = financierId;
    }
    if (
      notes !== initial.notes &&
      isFieldAllowed(decision, "notes")
    ) {
      out.notes = notes.trim();
    }
    if (editReason.trim()) {
      out.editReason = editReason.trim();
    }
    return out;
  }, [amount, financierId, notes, editReason, initial, decision]);

  const hasContent =
    "amount" in diff || "financierId" in diff || "notes" in diff;
  const hasNothing = Object.keys(diff).length === 0;
  const missingReason = hasContent && !editReason.trim();

  const handleSubmit = () => {
    if (hasNothing || missingReason) return;
    onSubmit(diff);
  };

  if (!loan) return null;
  const statusLabel = String(loan.status ?? "").toUpperCase();
  const showAmountFields = isFieldAllowed(decision, "amount");

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title=""
      size="lg"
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
              "radial-gradient(at 18% 22%, rgba(245,158,11,0.45) 0%, transparent 55%), radial-gradient(at 82% 78%, rgba(56,80,217,0.6) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#f59e0b]/25 blur-3xl" />
          <div className="relative flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              <Edit2 size={20} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                Edit loan
              </span>
              <h2 className="text-lg font-bold tracking-tight">
                {loan.reference ?? "Edit loan"}
              </h2>
              <p className="text-xs text-white/80">
                Status: <span className="font-mono">{statusLabel || "—"}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {!decision.canEdit ? (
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
          ) : !showAmountFields ? (
            <div className="flex items-start gap-3 rounded-xl border border-[#B2DDFF] bg-[#EFF8FF] px-4 py-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#175CD3] flex-shrink-0">
                <InfoCircle size={14} color="currentColor" variant="Bold" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#175CD3]">
                  Notes-only edit
                </span>
                <p className="text-xs text-[#1849A9] leading-relaxed">
                  Amount and financier are locked once the client has seen
                  their payment schedule. Material changes need a cancel +
                  refile.
                </p>
              </div>
            </div>
          ) : null}

          {showAmountFields && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <NumberInput
                label="Loan amount"
                placeholder="0"
                value={amount}
                onChange={(v) => setAmount(v as number | string)}
                disabled={!isFieldAllowed(decision, "amount")}
                min={0}
                thousandSeparator=","
                prefix="₦"
                decimalScale={2}
                classNames={{
                  label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                  input: "!h-10 !text-sm !text-[#101828] !border-[#D0D5DD]",
                }}
              />
              {isFinanciersLoading ? (
                <Skeleton height={64} radius="md" />
              ) : (
                <Select
                  label="Financier"
                  placeholder="Pick financier"
                  data={financierOptions}
                  value={financierId || null}
                  onChange={(v) => setFinancierId(v ?? "")}
                  disabled={!isFieldAllowed(decision, "financierId")}
                  leftSection={<Bank size={14} color="#667085" />}
                  searchable
                  classNames={{
                    label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                    input: "!h-10 !text-sm !text-[#101828] !border-[#D0D5DD]",
                  }}
                />
              )}
            </div>
          )}

          {/* Live preview — only meaningful on PENDING with both fields filled */}
          {showAmountFields && preview && (
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#FBFAFF] border border-[#E0DDFF]/60 p-3">
              <Stat label="Total interest" value={formatMoney(preview.totalInterest)} />
              <Stat label="Monthly payment" value={formatMoney(preview.monthly)} />
              <Stat label="Tenure" value={`${preview.tenure} mo`} />
            </div>
          )}

          <Textarea
            label="Notes"
            placeholder="Free-form notes on this loan"
            value={notes}
            onChange={(e) => setNotes(e.currentTarget.value)}
            disabled={!isFieldAllowed(decision, "notes")}
            autosize
            minRows={2}
            maxRows={4}
            classNames={{
              label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
              input: "!text-sm !text-[#101828] !border-[#D0D5DD] !rounded-lg",
            }}
          />

          <Textarea
            label="Reason for edit"
            placeholder="e.g. Client increased borrowing amount"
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

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col">
    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#475467]">
      {label}
    </span>
    <span className="text-sm font-bold text-[#101828] tabular-nums">
      {value}
    </span>
  </div>
);
