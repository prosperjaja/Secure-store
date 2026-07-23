"use client";

import { useEffect, useState } from "react";
import { Modal, Textarea } from "@mantine/core";
import {
  CloseCircle,
  Edit2,
  Lock1,
  Receipt1,
  Refresh,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

import {
  ADMIN_APPROVAL_STATUS_LABELS,
  ADMIN_RECEIPT_STATUS_LABELS,
  AdminReceipt,
  AdminReceiptActiveRequest,
  AdminReceiptApprovalStatus,
  AdminReceiptStatus,
  AdminReceiptStorageFeePolicy,
  receiptClientName,
  receiptCommodityName,
  receiptManagerName,
  receiptWarehouseName,
  STORAGE_FEE_SCOPE_LABELS,
  STORAGE_FEE_TYPE_LABELS,
} from "../../../api/types/admin-receipts";
import { useAdminReceipt } from "../../../hooks/admin-receipts/use-admin-receipt";
import { useApproveReceipt } from "../../../hooks/admin-receipts/use-approve-receipt";
import { useEditAdminDeposit } from "../../../hooks/admin-receipts/use-edit-admin-deposit";
import { useRejectReceipt } from "../../../hooks/admin-receipts/use-reject-receipt";
import { useApproveLoan } from "../../../hooks/loans/use-approve-loan";
import { useRejectLoan } from "../../../hooks/loans/use-reject-loan";
import { useApproveWithdrawal } from "../../../hooks/withdrawals/use-approve-withdrawal";
import { useRejectWithdrawal } from "../../../hooks/withdrawals/use-reject-withdrawal";
import { evaluateDepositEdit } from "../../../lib/edit-permissions";
import { EditDepositModal } from "../../shared/edit-deposit-modal";
import { PersonAvatar } from "../../shared/person-avatar";

type Props = {
  opened: boolean;
  /** Receipt to view. Required to know which id to fetch. */
  receipt: AdminReceipt | null;
  onClose: () => void;
};

const STATUS_TONES: Record<
  string,
  { color: string; dot: string; bg: string; ring: string }
> = {
  ACTIVE: {
    color: "text-[#067647]",
    dot: "bg-[#12B76A]",
    bg: "bg-[#ECFDF3]",
    ring: "ring-[#ABEFC6]",
  },
  PLEDGED: {
    color: "text-[#175CD3]",
    dot: "bg-[#175CD3]",
    bg: "bg-[#EFF8FF]",
    ring: "ring-[#B2DDFF]",
  },
  LIEN: {
    color: "text-[#B54708]",
    dot: "bg-[#F79009]",
    bg: "bg-[#FFFAEB]",
    ring: "ring-[#FEDF89]",
  },
  WITHDRAWN: {
    color: "text-[#475467]",
    dot: "bg-[#98A2B3]",
    bg: "bg-[#F2F4F7]",
    ring: "ring-[#E4E7EC]",
  },
  PARTIALLY_WITHDRAWN: {
    color: "text-[#5925DC]",
    dot: "bg-[#5925DC]",
    bg: "bg-[#F4F3FF]",
    ring: "ring-[#E9D7FE]",
  },
  TRADED: {
    color: "text-[#5925DC]",
    dot: "bg-[#7a4cff]",
    bg: "bg-[#F4F3FF]",
    ring: "ring-[#E9D7FE]",
  },
  CANCELLED: {
    color: "text-[#475467]",
    dot: "bg-[#98A2B3]",
    bg: "bg-[#F2F4F7]",
    ring: "ring-[#E4E7EC]",
  },
  EXPIRED: {
    color: "text-[#B42318]",
    dot: "bg-[#F04438]",
    bg: "bg-[#FEF3F2]",
    ring: "ring-[#FECDCA]",
  },
};

const APPROVAL_TONES: Record<
  string,
  { bg: string; text: string; ring: string }
> = {
  PENDING: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
  },
  APPROVED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
  },
  REJECTED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#FECDCA]",
  },
};

const formatDate = (d?: string | null) => {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatWeight = (r: AdminReceipt): string => {
  if (typeof r.weightMt === "number") return `${r.weightMt} MT`;
  // Backend ships `quantity` as a string (e.g. "300"); older fixtures sent it
  // as a number. Accept both, parse defensively, and pretty-print the unit
  // from the nested commodity ref when the legacy `quantityUnit` is absent.
  const rawQty = r.quantity as unknown;
  const num =
    typeof rawQty === "number"
      ? rawQty
      : typeof rawQty === "string" && rawQty.trim() !== ""
      ? Number(rawQty)
      : NaN;
  if (!Number.isFinite(num)) return "—";
  const unit =
    r.quantityUnit ??
    (r.commodity as { unitOfMeasure?: string | null } | undefined)
      ?.unitOfMeasure ??
    "";
  const prettyUnit = unit
    ? unit === "METRIC_TON"
      ? "MT"
      : unit === "KILOGRAM"
      ? "kg"
      : unit.toLowerCase().replace(/_/g, " ")
    : "";
  return `${num.toLocaleString()}${prettyUnit ? ` ${prettyUnit}` : ""}`;
};

const currencySymbol = (code?: string | null): string => {
  switch ((code ?? "NGN").toUpperCase()) {
    case "USD":
      return "$";
    case "EUR":
      return "€";
    case "GBP":
      return "£";
    default:
      return "₦";
  }
};

const formatMoney = (r: AdminReceipt): string => {
  if (typeof r.storageFee !== "number") return "—";
  return `${currencySymbol(r.currency)}${r.storageFee.toLocaleString()}`;
};

const formatPolicyRate = (
  p?: AdminReceiptStorageFeePolicy | null
): string => {
  if (!p || typeof p.rate !== "number") return "—";
  const unit = p.feeType
    ? STORAGE_FEE_TYPE_LABELS[p.feeType] ?? p.feeType.toLowerCase().replace(/_/g, " ")
    : "";
  return `${currencySymbol(p.currency)}${p.rate.toLocaleString()}${
    unit ? ` ${unit}` : ""
  }`;
};

const SCOPE_TONES: Record<
  string,
  { bg: string; text: string; ring: string }
> = {
  "warehouse+commodity": {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
  },
  warehouse: {
    bg: "bg-[#EFF8FF]",
    text: "text-[#175CD3]",
    ring: "ring-[#B2DDFF]",
  },
  commodity: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#E9D7FE]",
  },
  "tenant-default": {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
  },
};

type ActionMode = "view" | "approving" | "rejecting";

/**
 * What the TA can do from this modal:
 *  - `receipt`      — fresh deposit awaiting approval (PENDING_APPROVAL receipt)
 *  - `withdrawal`   — HELD_WITHDRAWAL row; approve hits /withdrawals/:id/approve
 *  - `loan`         — HELD_LOAN row; approve hits /loans/:id/approve
 *  - `trade`        — HELD_TRADE row; info-only (trades don't get TA approval)
 *  - `none`         — terminal / non-actionable state, just show details + Close
 */
type ApprovalContext = "receipt" | "withdrawal" | "loan" | "trade" | "none";

const PAYMENT_CONFIRMED_STATUSES = new Set([
  "PAID_PENDING_APPROVAL",
  "APPROVED",
]);

const WITHDRAWAL_STATUS_TONES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  REQUESTED: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
    dot: "bg-[#F79009]",
  },
  PENDING_PAYMENT: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
    dot: "bg-[#F79009]",
  },
  PAID_PENDING_APPROVAL: {
    bg: "bg-[#EFF8FF]",
    text: "text-[#175CD3]",
    ring: "ring-[#B2DDFF]",
    dot: "bg-[#175CD3]",
  },
  APPROVED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
    dot: "bg-[#12B76A]",
  },
  COMPLETED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
    dot: "bg-[#12B76A]",
  },
  REJECTED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#FECDCA]",
    dot: "bg-[#F04438]",
  },
};

const formatRequestStatus = (s?: string | null): string => {
  if (!s) return "—";
  return s
    .split("_")
    .map((p) => p.charAt(0) + p.slice(1).toLowerCase())
    .join(" ");
};

const formatRequestQuantity = (
  q: AdminReceiptActiveRequest["quantity"]
): string => {
  if (q === null || q === undefined || q === "") return "—";
  const num = typeof q === "number" ? q : Number(q);
  if (!Number.isFinite(num)) return "—";
  return num.toLocaleString();
};

const formatRequestAmount = (
  amount?: number | null,
  currency?: string | null
): string => {
  if (typeof amount !== "number") return "—";
  return `${currencySymbol(currency)}${amount.toLocaleString()}`;
};

export const ReceiptDetailsModal = ({ opened, receipt, onClose }: Props) => {
  const id = receipt?.id ?? null;

  // Fetch fresh detail so we get the latest fields (approval notes, rejection
  // reason, manager, request enrichment etc.) — even if the row passed in is
  // sparse.
  const detail = useAdminReceipt(id);
  const approveReceipt = useApproveReceipt();
  const rejectReceipt = useRejectReceipt();
  const approveWithdrawal = useApproveWithdrawal();
  const rejectWithdrawal = useRejectWithdrawal();
  const approveLoan = useApproveLoan();
  const rejectLoan = useRejectLoan();

  const isPending =
    approveReceipt.isPending ||
    rejectReceipt.isPending ||
    approveWithdrawal.isPending ||
    rejectWithdrawal.isPending ||
    approveLoan.isPending ||
    rejectLoan.isPending;
  const isApprovePending =
    approveReceipt.isPending ||
    approveWithdrawal.isPending ||
    approveLoan.isPending;
  const isRejectPending =
    rejectReceipt.isPending ||
    rejectWithdrawal.isPending ||
    rejectLoan.isPending;

  const [mode, setMode] = useState<ActionMode>("view");
  const [notes, setNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const editDeposit = useEditAdminDeposit();

  // Reset transient state when the modal opens / target changes.
  useEffect(() => {
    if (!opened) return;
    setMode("view");
    setNotes("");
    setRejectionReason("");
    setTouched(false);
  }, [opened, receipt?.id]);

  // Prefer fresh detail over the row data.
  const r = detail.data ?? receipt;
  if (!r) return null;

  const statusKey = String(r.status ?? "").toUpperCase();
  const statusTone = STATUS_TONES[statusKey] ?? STATUS_TONES.WITHDRAWN;
  const approvalKey = String(r.approvalStatus ?? "").toUpperCase();
  const approvalTone = APPROVAL_TONES[approvalKey] ?? null;

  // Branch the approve/reject action based on whether this receipt is a
  // fresh deposit awaiting approval, or a HELD_* row with an in-flight
  // request the TA actually needs to act on.
  //
  // We disambiguate off the *receipt status* (not approvalStatus): a held
  // node carries approvalStatus=PENDING while the request is in flight, so
  // approvalStatus alone routes HELD_WITHDRAWAL into the wrong endpoint
  // (/admin/receipts/:id/approve → 409 "is not PENDING_APPROVAL"). Only
  // `status === 'PENDING_APPROVAL'` means a fresh deposit.
  const request = r.request ?? null;
  const requestKind = (request?.kind ?? "").toUpperCase();
  const requestStatus = (request?.status ?? "").toUpperCase();
  // Trust backend-derived flag when present; otherwise infer from status.
  const paymentConfirmed =
    typeof request?.paymentConfirmed === "boolean"
      ? request.paymentConfirmed
      : PAYMENT_CONFIRMED_STATUSES.has(requestStatus);

  /*
   * Collateral is not the TA's to approve. There are three separate approval
   * flows in the system and the TA owns exactly one of them:
   *
   *   deposit  — receipt PENDING_APPROVAL → ACTIVE          → TENANT ADMIN
   *   pledge   — pledge PENDING → ACCEPTED (places a lien)   → FINANCIER
   *   release  — release request PENDING → APPROVED (lifts)  → FINANCIER
   *
   * Once a receipt carries a lien it belongs to the client↔financier
   * relationship; the TA has no decision to make on it. Rendering
   * Approve/Reject there is misleading and the BE would reject the call.
   */
  const isCollateral =
    statusKey === "HELD_LIEN" ||
    statusKey === "LIEN" ||
    statusKey === "PLEDGED";

  const approvalContext: ApprovalContext = isCollateral
    ? "none"
    : statusKey === "PENDING_APPROVAL"
      ? "receipt"
      : requestKind === "WITHDRAWAL"
        ? "withdrawal"
        : requestKind === "LOAN"
          ? "loan"
          : requestKind === "TRADE"
            ? "trade"
            : approvalKey === "PENDING"
              ? // Fallback for older payloads that don't ship the `request`
                // field yet but still have a PENDING approvalStatus on a
                // fresh deposit.
                "receipt"
              : "none";

  // For withdrawals the TA can only approve once the client has confirmed
  // payment (status === PAID_PENDING_APPROVAL). Reject stays available
  // throughout the lifecycle.
  const canApprove =
    approvalContext === "receipt" ||
    approvalContext === "loan" ||
    (approvalContext === "withdrawal" &&
      paymentConfirmed &&
      requestStatus === "PAID_PENDING_APPROVAL");
  const canReject =
    approvalContext === "receipt" ||
    approvalContext === "withdrawal" ||
    approvalContext === "loan";
  const showActionButtons =
    approvalContext === "receipt" ||
    approvalContext === "withdrawal" ||
    approvalContext === "loan";

  const handleClose = () => {
    if (isPending) return;
    onClose();
  };

  const handleApprove = () => {
    if (!r.id) return;
    if (approvalContext === "receipt") {
      approveReceipt.mutate(
        { id: r.id, payload: notes.trim() ? { notes: notes.trim() } : {} },
        {
          onSuccess: () => {
            setMode("view");
            onClose();
          },
        }
      );
      return;
    }
    if (!request?.id) return;
    if (approvalContext === "withdrawal") {
      if (!canApprove) return;
      approveWithdrawal.mutate(request.id, {
        onSuccess: () => {
          setMode("view");
          onClose();
        },
      });
      return;
    }
    if (approvalContext === "loan") {
      approveLoan.mutate(request.id, {
        onSuccess: () => {
          setMode("view");
          onClose();
        },
      });
    }
  };

  const handleReject = () => {
    setTouched(true);
    if (!r.id || !rejectionReason.trim()) return;
    const reason = rejectionReason.trim();
    if (approvalContext === "receipt") {
      rejectReceipt.mutate(
        { id: r.id, payload: { rejectionReason: reason } },
        {
          onSuccess: () => {
            setMode("view");
            onClose();
          },
        }
      );
      return;
    }
    if (!request?.id) return;
    if (approvalContext === "withdrawal") {
      rejectWithdrawal.mutate(
        { id: request.id, reason },
        {
          onSuccess: () => {
            setMode("view");
            onClose();
          },
        }
      );
      return;
    }
    if (approvalContext === "loan") {
      rejectLoan.mutate(
        { id: request.id, reason },
        {
          onSuccess: () => {
            setMode("view");
            onClose();
          },
        }
      );
    }
  };

  const requestTone = request
    ? WITHDRAWAL_STATUS_TONES[requestStatus] ?? WITHDRAWAL_STATUS_TONES.REQUESTED
    : null;

  const approveLabel =
    approvalContext === "withdrawal"
      ? "Approve withdrawal"
      : approvalContext === "loan"
      ? "Approve loan"
      : "Approve receipt";
  const rejectLabel =
    approvalContext === "withdrawal"
      ? "Reject withdrawal"
      : approvalContext === "loan"
      ? "Reject loan"
      : "Reject receipt";

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      withCloseButton={false}
      centered
      size="lg"
      radius="lg"
      padding={0}
      closeOnClickOutside={!isPending}
      closeOnEscape={!isPending}
    >
      <div className="flex flex-col">
        {/* Header band */}
        <div
          className="relative px-6 py-5 text-white overflow-hidden rounded-t-[12px]"
          style={{
            backgroundImage:
              "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
                <Receipt1 size={18} color="#fff" variant="Bold" />
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                  Warehouse receipt
                </span>
                <h2 className="text-lg font-bold tracking-tight font-mono">
                  {r.receiptNumber ?? r.id}
                </h2>
                <div className="flex items-center gap-2 flex-wrap">
                  {statusKey && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${statusTone.bg} ${statusTone.color} ${statusTone.ring}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${statusTone.dot}`}
                      />
                      {ADMIN_RECEIPT_STATUS_LABELS[
                        statusKey as AdminReceiptStatus
                      ] ?? statusKey}
                    </span>
                  )}
                  {approvalKey && approvalTone && (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${approvalTone.bg} ${approvalTone.text} ${approvalTone.ring}`}
                    >
                      {ADMIN_APPROVAL_STATUS_LABELS[
                        approvalKey as AdminReceiptApprovalStatus
                      ] ?? approvalKey}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {/* Edit affordance — visible only when the role × state matrix
                  allows it; otherwise we don't tempt the TA with an
                  action that would 409. */}
              {evaluateDepositEdit({ status: r.status, role: "ADMIN" })
                .canEdit && (
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  disabled={isPending}
                  aria-label="Edit deposit"
                  title="Edit deposit"
                  className="inline-flex items-center gap-1.5 pl-2 pr-2.5 h-8 rounded-lg text-[11px] font-semibold text-white bg-white/10 ring-1 ring-inset ring-white/20 hover:bg-white/20 cursor-pointer transition-colors disabled:opacity-60"
                >
                  <Edit2 size={12} color="#fff" variant="Bold" />
                  Edit
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                disabled={isPending}
                aria-label="Close"
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer transition-colors disabled:opacity-60"
              >
                <CloseCircle size={22} color="#fff" variant="Bold" />
              </button>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          {detail.isLoading ? (
            <div className="rounded-xl border border-[#E0DDFF] bg-[#F4F3FF] p-4 flex items-center gap-3">
              <span className="inline-block w-5 h-5 rounded-full border-2 border-[#5925DC]/30 border-t-[#5925DC] animate-spin" />
              <span className="text-sm font-semibold text-[#5925DC]">
                Loading receipt details…
              </span>
            </div>
          ) : detail.isError ? (
            <div className="flex items-center gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
                <Warning2 size={16} color="currentColor" variant="Bold" />
              </span>
              <div className="flex-1 flex flex-col">
                <span className="text-sm font-semibold text-[#B42318]">
                  Couldn&apos;t load full details
                </span>
                <span className="text-xs text-[#B42318]/80">
                  Showing the data we already have.
                </span>
              </div>
              <button
                type="button"
                onClick={() => detail.refetch()}
                disabled={detail.isFetching}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                <Refresh
                  size={12}
                  color="currentColor"
                  className={detail.isFetching ? "animate-spin" : undefined}
                />
                Retry
              </button>
            </div>
          ) : null}

          <Section title="Client">
            <Field label="Manager">
              <span className="inline-flex items-center gap-2 min-w-0">
                <PersonAvatar
                  src={r.manager?.profilePhotoUrl}
                  name={receiptManagerName(r)}
                  size={28}
                />
                <span className="flex flex-col gap-0.5 min-w-0">
                  <span className="truncate">{receiptManagerName(r)}</span>
                  {r.manager?.managerCode && (
                    <span className="text-[10px] font-mono tracking-wider text-[#5925DC] font-semibold">
                      {r.manager.managerCode}
                    </span>
                  )}
                </span>
              </span>
            </Field>
            <Field label="Client">{receiptClientName(r)}</Field>
            <Field label="Phone">{r.client?.phoneNumber ?? "—"}</Field>
            <Field label="Email">{r.client?.email ?? "—"}</Field>
          </Section>

          <Section title="Commodity">
            <Field label="Type">{receiptCommodityName(r)}</Field>
            <Field label="Weight">{formatWeight(r)}</Field>
            <Field label="Grade">{r.grade ?? r.qualityGrade ?? "—"}</Field>
            <Field label="Code">{r.commodity?.code ?? "—"}</Field>
          </Section>

          <Section title="Storage">
            <Field label="Warehouse">{receiptWarehouseName(r)}</Field>
            <Field label="Section">
              {r.warehouseSection ?? r.warehouse?.section ?? "—"}
            </Field>
            <Field label="Date issued">
              {formatDate(r.dateIssued ?? r.depositDate ?? r.createdAt)}
            </Field>
            <Field label="Storage fee">
              {r.storageFeePolicy ? formatPolicyRate(r.storageFeePolicy) : formatMoney(r)}
            </Field>
          </Section>

          {/* Storage fee policy — populated by the resolvePolicy fallback chain */}
          {r.storageFeePolicy && (
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#475467] mb-2 flex items-center gap-2">
                Storage fee policy
                {r.storageFeePolicy.scope && (
                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${
                      SCOPE_TONES[r.storageFeePolicy.scope]?.bg ??
                      "bg-[#F2F4F7]"
                    } ${
                      SCOPE_TONES[r.storageFeePolicy.scope]?.text ??
                      "text-[#475467]"
                    } ${
                      SCOPE_TONES[r.storageFeePolicy.scope]?.ring ??
                      "ring-[#E4E7EC]"
                    }`}
                  >
                    {STORAGE_FEE_SCOPE_LABELS[r.storageFeePolicy.scope] ??
                      r.storageFeePolicy.scope}
                  </span>
                )}
              </h4>
              <div className="bg-gradient-to-br from-[#FBFAFF] via-white to-[#F4F3FF]/40 rounded-xl p-4 border border-[#E0DDFF]/60 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Field label="Rate">
                  {formatPolicyRate(r.storageFeePolicy)}
                </Field>
                <Field label="Billing">
                  {r.storageFeePolicy.billingFrequency
                    ? r.storageFeePolicy.billingFrequency
                        .charAt(0)
                        .toUpperCase() +
                      r.storageFeePolicy.billingFrequency.slice(1).toLowerCase()
                    : "—"}
                </Field>
                <Field label="Grace period">
                  {typeof r.storageFeePolicy.gracePeriodDays === "number"
                    ? `${r.storageFeePolicy.gracePeriodDays} day${
                        r.storageFeePolicy.gracePeriodDays === 1 ? "" : "s"
                      }`
                    : "—"}
                </Field>
                <Field label="Late penalty">
                  {typeof r.storageFeePolicy.latePenaltyPct === "number"
                    ? `${r.storageFeePolicy.latePenaltyPct}%`
                    : "—"}
                </Field>
              </div>
            </div>
          )}

          {/* In-flight request (withdrawal / loan / trade) holding this receipt */}
          {request && (
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#475467] mb-2 flex items-center gap-2">
                {approvalContext === "withdrawal"
                  ? "Withdrawal request"
                  : approvalContext === "loan"
                  ? "Loan request"
                  : approvalContext === "trade"
                  ? "Trade request"
                  : "In-flight request"}
                {requestTone && request.status && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${requestTone.bg} ${requestTone.text} ${requestTone.ring}`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${requestTone.dot}`}
                    />
                    {formatRequestStatus(request.status)}
                  </span>
                )}
              </h4>
              <div className="bg-gradient-to-br from-[#FBFAFF] via-white to-[#F4F3FF]/40 rounded-xl p-4 border border-[#E0DDFF]/60 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Field label="Reference">
                  <span className="font-mono text-[#5925DC]">
                    {request.reference ?? request.id}
                  </span>
                </Field>
                <Field label="Quantity">
                  {formatRequestQuantity(request.quantity)}
                </Field>
                <Field label="Amount">
                  {formatRequestAmount(request.amount, request.currency)}
                </Field>
                <Field label="Requested">
                  {formatDate(request.requestedAt)}
                </Field>
              </div>

              {/* Payment status banner — only meaningful for withdrawals */}
              {approvalContext === "withdrawal" && (
                <div
                  className={`mt-3 rounded-xl px-4 py-3 flex items-start gap-3 ring-1 ring-inset ${
                    paymentConfirmed
                      ? "bg-[#ECFDF3] ring-[#ABEFC6]"
                      : "bg-[#FFFAEB] ring-[#FEDF89]"
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0 ${
                      paymentConfirmed
                        ? "bg-white text-[#067647]"
                        : "bg-white text-[#B54708]"
                    }`}
                  >
                    {paymentConfirmed ? (
                      <TickCircle size={16} color="currentColor" variant="Bold" />
                    ) : (
                      <Warning2 size={16} color="currentColor" variant="Bold" />
                    )}
                  </span>
                  <div className="flex flex-col">
                    <span
                      className={`text-sm font-semibold ${
                        paymentConfirmed
                          ? "text-[#067647]"
                          : "text-[#B54708]"
                      }`}
                    >
                      {paymentConfirmed
                        ? "Client has confirmed payment"
                        : "Awaiting payment confirmation"}
                    </span>
                    <span
                      className={`text-xs ${
                        paymentConfirmed
                          ? "text-[#067647]/80"
                          : "text-[#B54708]/80"
                      }`}
                    >
                      {paymentConfirmed
                        ? "You can approve this withdrawal to release the commodity for dispatch."
                        : "Approval is locked until the client confirms storage-fee payment."}
                    </span>
                  </div>
                </div>
              )}

              {/* Trades don't get TA approval — surface that explicitly */}
              {approvalContext === "trade" && (
                <div className="mt-3 rounded-xl px-4 py-3 flex items-start gap-3 ring-1 ring-inset bg-[#F4F3FF] ring-[#E9D7FE]">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0 bg-white text-[#5925DC]">
                    <Warning2 size={16} color="currentColor" variant="Bold" />
                  </span>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-[#5925DC]">
                      Trade in progress
                    </span>
                    <span className="text-xs text-[#5925DC]/80">
                      Trades settle through the exchange and don&apos;t require
                      tenant-admin approval.
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Approval / rejection metadata */}
          {(r.approvalNotes || r.rejectionReason) && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 flex flex-col gap-2">
              {r.approvalNotes && (
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#067647]">
                    Approval notes
                  </span>
                  <span className="text-sm text-[#101828]">
                    {r.approvalNotes}
                  </span>
                </div>
              )}
              {r.rejectionReason && (
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#B42318]">
                    Rejection reason
                  </span>
                  <span className="text-sm text-[#101828]">
                    {r.rejectionReason}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Reject inputs */}
          {mode === "rejecting" && (
            <div className="rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-4 flex flex-col gap-2">
              <div className="flex items-start gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#B42318] flex-shrink-0">
                  <Warning2 size={14} color="currentColor" variant="Bold" />
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-[#B42318]">
                    {approvalContext === "withdrawal"
                      ? "Reject this withdrawal"
                      : approvalContext === "loan"
                      ? "Reject this loan"
                      : "Reject this receipt"}
                  </span>
                  <span className="text-xs text-[#B42318]/80">
                    Give the client a clear reason — they&apos;ll see it on
                    their end.
                  </span>
                </div>
              </div>
              <Textarea
                placeholder="e.g. Sample failed quality check on moisture content."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                error={
                  touched && !rejectionReason.trim()
                    ? "Rejection reason is required"
                    : undefined
                }
                autosize
                minRows={2}
                maxRows={4}
                classNames={{
                  input: "!rounded-lg border-[#D0D5DD] bg-white",
                }}
              />
            </div>
          )}

          {/* Approve inputs — notes textarea is only relevant for receipt
              approvals; withdrawal/loan approvals are confirm-only. */}
          {mode === "approving" && (
            <div className="rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] p-4 flex flex-col gap-2">
              <div className="flex items-start gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#067647] flex-shrink-0">
                  <TickCircle size={14} color="currentColor" variant="Bold" />
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-[#067647]">
                    {approvalContext === "withdrawal"
                      ? "Approve this withdrawal"
                      : approvalContext === "loan"
                      ? "Approve this loan"
                      : "Approve this receipt"}
                  </span>
                  <span className="text-xs text-[#067647]/80">
                    {approvalContext === "withdrawal"
                      ? "Releases the commodity so the warehouse manager can dispatch."
                      : approvalContext === "loan"
                      ? "Releases the lien and unlocks the loan for disbursement."
                      : "Optional notes — useful for the audit trail."}
                  </span>
                </div>
              </div>
              {approvalContext === "receipt" && (
                <Textarea
                  placeholder="Optional notes (visible to operators only)."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  autosize
                  minRows={2}
                  maxRows={4}
                  classNames={{
                    input: "!rounded-lg border-[#D0D5DD] bg-white",
                  }}
                />
              )}
            </div>
          )}
        </div>

        {/* Collateral notice — explains why there's nothing to approve. */}
        {isCollateral && mode === "view" && (
          <div className="mx-5 mb-4 flex items-start gap-3 rounded-xl ring-1 ring-[#E0DDFF]/70 bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)] p-3.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#E0DDFF] flex-shrink-0">
              <Lock1 size={15} color="#5925DC" variant="Bold" />
            </span>
            <p className="text-xs text-[#475467] leading-relaxed">
              <span className="font-semibold text-[#101828]">
                This receipt is pledged as collateral.
              </span>{" "}
              The lien is between the client and their financier — the
              financier lifts it when the client requests a release. Nothing
              here needs your approval.
            </p>
          </div>
        )}

        {/* Footer actions */}
        <div className="border-t border-[#E5E7EB] bg-[#FAFAFC] px-5 py-4 flex items-center gap-3">
          {mode === "view" ? (
            showActionButtons ? (
              <>
                {canReject && (
                  <button
                    type="button"
                    onClick={() => setMode("rejecting")}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] rounded-lg cursor-pointer transition-colors"
                  >
                    {rejectLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => canApprove && setMode("approving")}
                  disabled={!canApprove}
                  title={
                    !canApprove && approvalContext === "withdrawal"
                      ? "Locked until the client confirms payment."
                      : undefined
                  }
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#16A34A] rounded-lg hover:bg-[#15803D] cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#16A34A]"
                >
                  {approveLabel}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="w-full px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                Close
              </button>
            )
          ) : mode === "rejecting" ? (
            <>
              <button
                type="button"
                onClick={() => {
                  if (isPending) return;
                  setMode("view");
                  setTouched(false);
                }}
                disabled={isPending}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={isPending}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#B42318] rounded-lg hover:bg-[#912018] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {isRejectPending && (
                  <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                )}
                {isRejectPending ? "Rejecting…" : "Confirm reject"}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  if (isPending) return;
                  setMode("view");
                }}
                disabled={isPending}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApprove}
                disabled={isPending || !canApprove}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#16A34A] rounded-lg hover:bg-[#15803D] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {isApprovePending && (
                  <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                )}
                {isApprovePending ? "Approving…" : "Confirm approve"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Deposit-edit modal. Layered above the details modal so the TA can
          drill in without losing the rest of the receipt context. */}
      <EditDepositModal
        opened={editOpen}
        onClose={() => setEditOpen(false)}
        receipt={r}
        role="ADMIN"
        isSubmitting={editDeposit.isPending}
        onSubmit={(payload) => {
          if (!r.id) return;
          editDeposit.mutate(
            { receiptId: r.id, payload },
            { onSuccess: () => setEditOpen(false) }
          );
        }}
      />
    </Modal>
  );
};

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <div>
    <h4 className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#475467] mb-2">
      {title}
    </h4>
    <div className="bg-[#F9FAFB] rounded-xl p-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
      {children}
    </div>
  </div>
);

const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col leading-tight">
    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085] mb-0.5">
      {label}
    </span>
    <span className="text-sm font-medium text-[#101828] break-all">
      {children || "—"}
    </span>
  </div>
);
