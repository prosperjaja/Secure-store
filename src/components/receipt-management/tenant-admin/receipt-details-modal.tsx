"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CloseButton, Modal, Textarea } from "@mantine/core";
import {
  Edit2,
  InfoCircle,
  Lock1,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";
import clsx from "clsx";

import {
  AdminReceipt,
  AdminReceiptActiveRequest,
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
import { useAdminWarehouses } from "../../../hooks/admin-warehouses/use-admin-warehouses";
import { useGradingCommodities } from "../../../hooks/grading/use-grading-commodities";
import { useRejectReceipt } from "../../../hooks/admin-receipts/use-reject-receipt";
import { useApproveLoan } from "../../../hooks/loans/use-approve-loan";
import { useRejectLoan } from "../../../hooks/loans/use-reject-loan";
import { useApproveWithdrawal } from "../../../hooks/withdrawals/use-approve-withdrawal";
import { useRejectWithdrawal } from "../../../hooks/withdrawals/use-reject-withdrawal";
import { useWithdrawalDetail } from "../../../hooks/withdrawals/use-withdrawal-detail";
import { closeIfStale } from "../../../lib/conflicts";
import { messageForCode, titleForCode } from "../../../lib/error-copy";
import { errorCode } from "../../../lib/notifications";
import { API_ERR } from "../../../api/types/common";
import { evaluateDepositEdit } from "../../../lib/edit-permissions";
import {
  formatDate,
  formatEndDay,
  formatQty,
  formatQtyUnit,
} from "../../../lib/format";
import { EditDepositModal } from "../../shared/edit-deposit-modal";
import { PersonAvatar } from "../../shared/person-avatar";
import { Button } from "../../ui/mantine/button";
import { StatusBadge } from "../../ui/status-badge";
import { brand, gray, semantic } from "../../ui/tokens";

type Props = {
  opened: boolean;
  /** Receipt to view. Required to know which id to fetch. */
  receipt: AdminReceipt | null;
  onClose: () => void;
  /** The next request waiting, named beside the confirm button so the
   *  admin knows what opens after this one. */
  nextUp?: string | null;
  /** After an approve or reject: the page opens the next request. Without
   *  it, deciding closes the modal. */
  onDecided?: () => void;
};

const formatWeight = (r: AdminReceipt): string => {
  if (typeof r.weightMt === "number") return formatQtyUnit(r.weightMt, "MT");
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
  return formatQtyUnit(num, unit);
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

const formatPolicyRate = (p?: AdminReceiptStorageFeePolicy | null): string => {
  if (!p || typeof p.rate !== "number") return "—";
  const unit = p.feeType
    ? (STORAGE_FEE_TYPE_LABELS[p.feeType] ??
      p.feeType.toLowerCase().replace(/_/g, " "))
    : "";
  return `${currencySymbol(p.currency)}${p.rate.toLocaleString()}${
    unit ? ` ${unit}` : ""
  }`;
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

const formatRequestQuantity = (
  q: AdminReceiptActiveRequest["quantity"],
): string => {
  if (q === null || q === undefined || q === "") return "—";
  const num = typeof q === "number" ? q : Number(q);
  if (!Number.isFinite(num)) return "—";
  return formatQty(num);
};

const formatRequestAmount = (
  amount?: number | null,
  currency?: string | null,
): string => {
  if (typeof amount !== "number") return "—";
  return `${currencySymbol(currency)}${amount.toLocaleString()}`;
};

export const ReceiptDetailsModal = ({
  opened,
  receipt,
  onClose,
  nextUp,
  onDecided,
}: Props) => {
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
  // Maker-checker (SEC-05): this admin recorded the deposit or confirmed
  // the withdrawal's payment, so someone else has to approve it.
  const [selfApproval, setSelfApproval] = useState(false);
  const editDeposit = useEditAdminDeposit();
  // The organisation's commodities and warehouses, for the edit form's
  // pickers. Loaded with the receipt, so they're there when Edit opens.
  const gradingCommodities = useGradingCommodities({ enabled: opened });
  const adminWarehouses = useAdminWarehouses(
    { limit: 100 },
    { enabled: opened },
  );
  const commodityOptions = useMemo(
    () =>
      (gradingCommodities.data ?? []).map((c) => ({
        value: c.id,
        label: c.name,
      })),
    [gradingCommodities.data],
  );
  const warehouseOptions = useMemo(
    () =>
      (adminWarehouses.data?.items ?? []).map((w) => ({
        value: w.id,
        label: w.name,
      })),
    [adminWarehouses.data],
  );
  const decisionRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Bring the approve/reject form into view — the body scrolls between a
  // fixed header and footer, so it can otherwise open below the fold.
  useEffect(() => {
    if (mode === "view") return;
    decisionRef.current?.scrollIntoView({ block: "nearest" });
  }, [mode]);

  // The self-approval notice sits at the top; the refused approve form was
  // at the bottom.
  useEffect(() => {
    if (selfApproval) bodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [selfApproval]);

  // Reset transient state when the modal opens / target changes.
  useEffect(() => {
    if (!opened) return;
    setMode("view");
    setNotes("");
    setRejectionReason("");
    setTouched(false);
    setSelfApproval(false);
  }, [opened, receipt?.id]);

  // Prefer fresh detail over the row data.
  const r = detail.data ?? receipt;
  // A withdrawal's payment record and who confirmed it (batch 2D): the
  // approver can see it, and why maker-checker may refuse them.
  const withdrawalId =
    String(r?.request?.kind ?? "").toUpperCase() === "WITHDRAWAL"
      ? (r?.request?.id ?? null)
      : null;
  const withdrawal = useWithdrawalDetail(
    withdrawalId,
    opened && Boolean(withdrawalId)
  ).data;
  if (!r) return null;

  const statusKey = String(r.status ?? "").toUpperCase();
  const approvalKey = String(r.approvalStatus ?? "").toUpperCase();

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

  // Maker-checker, known up front from the row's `selfApprovalBlocked`
  // (for this admin), or learned from a refused approve.
  const selfBlocked =
    selfApproval ||
    (r.selfApprovalBlocked === true &&
      (approvalContext === "receipt" || approvalContext === "withdrawal"));
  const selfBlockedBody =
    approvalContext === "withdrawal"
      ? "You confirmed this withdrawal's payment, so another administrator must approve it. You can still reject it."
      : approvalContext === "receipt"
        ? "You recorded this deposit, so another administrator must approve it. You can still reject it."
        : (messageForCode(API_ERR.SELF_APPROVAL_NOT_ALLOWED) ?? "");

  // For withdrawals the TA can only approve once the client has confirmed
  // payment (status === PAID_PENDING_APPROVAL). Reject stays available
  // throughout the lifecycle.
  const canApprove =
    !selfBlocked &&
    (approvalContext === "receipt" ||
      approvalContext === "loan" ||
      (approvalContext === "withdrawal" &&
        paymentConfirmed &&
        requestStatus === "PAID_PENDING_APPROVAL"));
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

  // Someone else decided this request first (phase-1 409): the queued
  // snapshot is stale, so close; the queue refreshes behind the modal.
  const closeDecided = () => {
    setMode("view");
    onClose();
  };

  // Approve and next: the page moves on to the next request, if any.
  const decided = () => {
    setMode("view");
    (onDecided ?? onClose)();
  };

  const onApproveError = (err: unknown) => {
    // The toast says it too; retrying can't work, so it stays on screen.
    if (errorCode(err) === API_ERR.SELF_APPROVAL_NOT_ALLOWED) {
      setSelfApproval(true);
      setMode("view");
      return;
    }
    closeIfStale(closeDecided)(err);
  };

  const handleApprove = () => {
    if (!r.id) return;
    if (approvalContext === "receipt") {
      approveReceipt.mutate(
        { id: r.id, payload: notes.trim() ? { notes: notes.trim() } : {} },
        {
          onSuccess: decided,
          onError: onApproveError,
        },
      );
      return;
    }
    if (!request?.id) return;
    if (approvalContext === "withdrawal") {
      if (!canApprove) return;
      approveWithdrawal.mutate(request.id, {
        onSuccess: decided,
        onError: onApproveError,
      });
      return;
    }
    if (approvalContext === "loan") {
      approveLoan.mutate(request.id, {
        onSuccess: decided,
        onError: onApproveError,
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
          onSuccess: decided,
        },
      );
      return;
    }
    if (!request?.id) return;
    if (approvalContext === "withdrawal") {
      rejectWithdrawal.mutate(
        { id: request.id, reason },
        {
          onSuccess: decided,
          onError: closeIfStale(closeDecided),
        },
      );
      return;
    }
    if (approvalContext === "loan") {
      rejectLoan.mutate(
        { id: request.id, reason },
        {
          onSuccess: decided,
          onError: closeIfStale(closeDecided),
        },
      );
    }
  };

  const subject =
    approvalContext === "withdrawal"
      ? "withdrawal"
      : approvalContext === "loan"
        ? "loan"
        : "receipt";
  const approveLabel = `Approve ${subject}`;
  const rejectLabel = `Reject ${subject}`;

  const canEdit = evaluateDepositEdit({
    status: r.status,
    role: "ADMIN",
  }).canEdit;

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
      <div className="flex max-h-[88dvh] flex-col">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-5 py-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-base font-semibold text-gray-900 tabular-nums break-all">
              {r.receiptNumber ?? r.id}
            </h2>
            <p className="text-sm text-gray-500">
              Warehouse receipt · {receiptCommodityName(r)} for{" "}
              {receiptClientName(r)}
            </p>
            {(statusKey || approvalKey) && (
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {statusKey && <StatusBadge status={statusKey} />}
                {approvalKey && (
                  <StatusBadge
                    status={approvalKey}
                    label={`Approval: ${approvalKey.charAt(0)}${approvalKey
                      .slice(1)
                      .toLowerCase()}`}
                  />
                )}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {/* Edit affordance — visible only when the role × state matrix
                allows it; otherwise we don't tempt the TA with an
                action that would 409. */}
            {canEdit && (
              <Button
                variant="subtle"
                size="xs"
                onClick={() => setEditOpen(true)}
                disabled={isPending}
                leftSection={<Edit2 size={14} color={gray[600]} />}
              >
                Edit
              </Button>
            )}
            <CloseButton
              data-autofocus
              onClick={handleClose}
              disabled={isPending}
              aria-label="Close"
            />
          </div>
        </div>

        {/* Body */}
        <div
          ref={bodyRef}
          className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5"
        >
          {detail.isLoading ? (
            <p className="text-sm text-gray-500">Loading receipt details…</p>
          ) : detail.isError ? (
            <Notice
              tone="danger"
              title="Couldn't load full details"
              body="Showing the data we already have."
              action={
                <Button
                  variant="default"
                  size="xs"
                  onClick={() => detail.refetch()}
                  loading={detail.isFetching}
                >
                  Retry
                </Button>
              }
            />
          ) : null}

          {selfBlocked && mode === "view" && (
            <Notice
              tone="warning"
              title={titleForCode(API_ERR.SELF_APPROVAL_NOT_ALLOWED) ?? ""}
              body={selfBlockedBody}
            />
          )}

          {/* In-flight request (withdrawal / loan / trade) holding this receipt — shown first, it is what the TA decides on */}
          {request && (
            <div className="flex flex-col gap-3">
              <Section
                title={
                  approvalContext === "withdrawal"
                    ? "Withdrawal request"
                    : approvalContext === "loan"
                      ? "Loan request"
                      : approvalContext === "trade"
                        ? "Trade request"
                        : "In-flight request"
                }
                badge={
                  request.status ? (
                    <StatusBadge
                      status={request.status}
                      tone={
                        requestStatus === "REQUESTED" ? "warning" : undefined
                      }
                    />
                  ) : undefined
                }
              >
                <Field label="Reference">
                  <span className="tabular-nums">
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
              </Section>

              {/* Payment status — only meaningful for withdrawals */}
              {approvalContext === "withdrawal" && (
                <Notice
                  tone={paymentConfirmed ? "success" : "warning"}
                  title={
                    paymentConfirmed
                      ? "Client has confirmed payment"
                      : "Awaiting payment confirmation"
                  }
                  body={
                    !paymentConfirmed
                      ? "Approval is locked until the client confirms storage-fee payment."
                      : selfBlocked
                        ? "Once another administrator approves it, the commodity is released for dispatch."
                        : "You can approve this withdrawal to release the commodity for dispatch."
                  }
                />
              )}
              {approvalContext === "withdrawal" &&
                paymentConfirmed &&
                withdrawal?.paidAmount != null && (
                  <p className="text-sm text-gray-600">
                    Paid{" "}
                    <span className="font-medium text-gray-900 tabular-nums">
                      {formatRequestAmount(withdrawal.paidAmount, withdrawal.currency)}
                    </span>
                    {withdrawal.paidAt ? ` on ${formatDate(withdrawal.paidAt)}` : ""}
                    {withdrawal.actors?.paymentConfirmedBy?.name
                      ? `, confirmed by ${withdrawal.actors.paymentConfirmedBy.name}`
                      : ""}
                    .
                    {withdrawal.feeLockedThrough
                      ? ` The fee covers storage through ${formatEndDay(withdrawal.feeLockedThrough)}.`
                      : ""}
                  </p>
                )}

              {/* Trades don't get TA approval — surface that explicitly */}
              {approvalContext === "trade" && (
                <Notice
                  tone="neutral"
                  title="Trade in progress"
                  body="Trades settle through the exchange and don't require tenant-admin approval."
                />
              )}
            </div>
          )}

          <Section title="Client">
            <Field label="Manager">
              <span className="inline-flex min-w-0 items-center gap-2">
                <PersonAvatar
                  src={r.manager?.profilePhotoUrl}
                  name={receiptManagerName(r)}
                  size={24}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{receiptManagerName(r)}</span>
                  {r.manager?.managerCode && (
                    <span className="text-xs text-gray-500 tabular-nums">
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
              {r.storageFeePolicy
                ? formatPolicyRate(r.storageFeePolicy)
                : formatMoney(r)}
            </Field>
          </Section>

          {/* Storage fee policy — populated by the resolvePolicy fallback chain */}
          {r.storageFeePolicy && (
            <Section
              title="Storage fee policy"
              badge={
                r.storageFeePolicy.scope ? (
                  <StatusBadge
                    tone="neutral"
                    label={
                      STORAGE_FEE_SCOPE_LABELS[r.storageFeePolicy.scope] ??
                      r.storageFeePolicy.scope
                    }
                  />
                ) : undefined
              }
            >
              <Field label="Rate">{formatPolicyRate(r.storageFeePolicy)}</Field>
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
            </Section>
          )}

          {/* Approval / rejection metadata */}
          {(r.approvalNotes || r.rejectionReason) && (
            <div className="flex flex-col gap-3 rounded-lg border border-gray-200 p-4">
              {r.approvalNotes && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium text-gray-500">
                    Approval notes
                  </span>
                  <span className="text-sm text-gray-900">
                    {r.approvalNotes}
                  </span>
                </div>
              )}
              {r.rejectionReason && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium text-danger-700">
                    Rejection reason
                  </span>
                  <span className="text-sm text-gray-900">
                    {r.rejectionReason}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Collateral notice — explains why there's nothing to approve. */}
          {isCollateral && mode === "view" && (
            <Notice
              tone="neutral"
              icon={<Lock1 size={16} color={brand[700]} />}
              title="This receipt is pledged as collateral"
              body="The lien is between the client and their financier. The financier lifts it when the client requests a release. Nothing here needs your approval."
            />
          )}

          {/* Reject inputs */}
          {mode === "rejecting" && (
            <div ref={decisionRef} className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-gray-900">
                  Reject this {subject}
                </span>
                <span className="text-sm text-gray-500">
                  Give the client a clear reason. They&apos;ll see it on their
                  end.
                </span>
              </div>
              <Textarea
                aria-label="Rejection reason"
                placeholder="e.g. Sample failed quality check on moisture content."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                maxLength={500}
                error={
                  touched && !rejectionReason.trim()
                    ? "Rejection reason is required"
                    : undefined
                }
                autosize
                minRows={2}
                maxRows={4}
              />
            </div>
          )}

          {/* Approve inputs — notes textarea is only relevant for receipt
              approvals; withdrawal/loan approvals are confirm-only. */}
          {mode === "approving" && (
            <div ref={decisionRef} className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-gray-900">
                  Approve this {subject}
                </span>
                <span className="text-sm text-gray-500">
                  {approvalContext === "withdrawal"
                    ? "Releases the commodity so the warehouse manager can dispatch."
                    : approvalContext === "loan"
                      ? "Releases the lien and unlocks the loan for disbursement."
                      : "Optional notes, useful for the audit trail."}
                </span>
              </div>
              {approvalContext === "receipt" && (
                <Textarea
                  aria-label="Approval notes"
                  placeholder="Optional notes (visible to operators only)."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  autosize
                  minRows={2}
                  maxRows={4}
                />
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-gray-200 px-5 py-4 sm:flex-row sm:justify-end">
          {mode !== "view" && nextUp && (
            <span className="self-center text-xs text-gray-500 sm:mr-auto">
              Next up: <span className="font-medium text-gray-700">{nextUp}</span>
            </span>
          )}
          {mode === "view" ? (
            showActionButtons ? (
              <>
                {canReject && (
                  <Button
                    variant="default"
                    onClick={() => setMode("rejecting")}
                  >
                    {rejectLabel}
                  </Button>
                )}
                <Button
                  variant="primary"
                  onClick={() => canApprove && setMode("approving")}
                  disabled={!canApprove}
                  title={
                    selfBlocked
                      ? "Another administrator must approve this."
                      : !canApprove && approvalContext === "withdrawal"
                        ? "Locked until the client confirms payment."
                        : undefined
                  }
                >
                  {approveLabel}
                </Button>
              </>
            ) : (
              <Button variant="default" onClick={handleClose}>
                Close
              </Button>
            )
          ) : mode === "rejecting" ? (
            <>
              <Button
                variant="default"
                onClick={() => {
                  if (isPending) return;
                  setMode("view");
                  setTouched(false);
                }}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleReject}
                disabled={isPending && !isRejectPending}
                loading={isRejectPending}
              >
                Confirm reject
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="default"
                onClick={() => {
                  if (isPending) return;
                  setMode("view");
                }}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleApprove}
                disabled={(isPending && !isApprovePending) || !canApprove}
                loading={isApprovePending}
              >
                Confirm approve
              </Button>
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
        commodityOptions={commodityOptions}
        warehouseOptions={warehouseOptions}
        isSubmitting={editDeposit.isPending}
        error={editDeposit.error}
        onSubmit={(payload) => {
          if (!r.id) return;
          editDeposit.mutate(
            { receiptId: r.id, payload },
            {
              onSuccess: () => setEditOpen(false),
              onError: closeIfStale(() => setEditOpen(false)),
            },
          );
        }}
      />
    </Modal>
  );
};

const Section = ({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-2">
    <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
      {title}
      {badge}
    </h3>
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-gray-50 p-4 sm:grid-cols-4">
      {children}
    </dl>
  </section>
);

const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <dt className="text-xs text-gray-500">{label}</dt>
    <dd className="break-words text-sm font-medium text-gray-900">
      {children || "—"}
    </dd>
  </div>
);

const NOTICE_TONES = {
  success: {
    box: "border-success-200 bg-success-50",
    title: "text-success-700",
    color: semantic.success[700],
  },
  warning: {
    box: "border-warning-200 bg-warning-50",
    title: "text-warning-700",
    color: semantic.warning[700],
  },
  danger: {
    box: "border-danger-200 bg-danger-50",
    title: "text-danger-700",
    color: semantic.danger[700],
  },
  neutral: {
    box: "border-gray-200 bg-gray-50",
    title: "text-gray-900",
    color: gray[600],
  },
} as const;

/** Inline callout: icon, one-line title, short explanation, optional action. */
const Notice = ({
  tone,
  title,
  body,
  icon,
  action,
}: {
  tone: keyof typeof NOTICE_TONES;
  title: string;
  body: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) => {
  const t = NOTICE_TONES[tone];
  const defaultIcon =
    tone === "success" ? (
      <TickCircle size={16} color={t.color} />
    ) : tone === "neutral" ? (
      <InfoCircle size={16} color={t.color} />
    ) : (
      <Warning2 size={16} color={t.color} />
    );
  return (
    <div
      className={clsx(
        "flex items-start gap-3 rounded-lg border px-4 py-3",
        t.box,
      )}
    >
      <span className="mt-0.5 shrink-0">{icon ?? defaultIcon}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={clsx("text-sm font-medium", t.title)}>{title}</span>
        <span className="text-sm text-gray-600">{body}</span>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};
