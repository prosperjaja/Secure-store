"use client";

import { useEffect, useState } from "react";
import { PinInput, Textarea } from "@mantine/core";
import {
  Bank,
  CloseCircle,
  ReceiptItem,
  ShieldTick,
  Wallet,
} from "iconsax-reactjs";

import { Pledge, PledgeStatus } from "@/src/api/types/collateral";
import {
  useAcceptPledge,
  useRejectPledge,
} from "@/src/hooks/financier/use-financier-pledges";
import { useRequestFinancierOtp } from "@/src/hooks/financier/use-financier-otp";
import { extractSecurityError } from "@/src/lib/security-error";
import { notifyError } from "@/src/lib/notifications";
import { formatUnit } from "../request-withdrawal/fee-utils";
import {
  ActionButton,
  DrawerShell,
  PILL,
  PillStyle,
  SectionCard,
  StatusPill,
  textareaClasses,
} from "../shared/collateral-ui";

const STATUS_PILLS: Record<PledgeStatus, PillStyle> = {
  PENDING: PILL.amber("Pending"),
  ACCEPTED: PILL.green("Accepted"),
  REJECTED: PILL.red("Rejected"),
  EXPIRED: PILL.gray("Expired"),
  CANCELLED: PILL.gray("Cancelled"),
};

const fmtDateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  return `₦${n.toLocaleString()}`;
};

type Mode = "view" | "accept" | "reject";

type PledgeReviewDrawerProps = {
  pledge: Pledge;
  onClose: () => void;
};

/**
 * Financier's pledge review drawer: the full breakdown of the pledge, and —
 * while it's pending — the accept (OTP-gated, places the lien) and reject
 * (reason) decisions inline.
 */
export const PledgeReviewDrawer = ({
  pledge,
  onClose,
}: PledgeReviewDrawerProps) => {
  const acceptPledge = useAcceptPledge();
  const rejectPledge = useRejectPledge();
  const requestOtp = useRequestFinancierOtp();

  const [mode, setMode] = useState<Mode>("view");
  const [otp, setOtp] = useState("");
  const [reason, setReason] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  const pending = acceptPledge.isPending || rejectPledge.isPending;
  const isPending = pledge.status === "PENDING";

  const sendOtp = () => {
    requestOtp.mutate(
      { context: "PLEDGE_ACCEPT", resourceId: pledge.id },
      {
        onSuccess: (res) => setCountdown(res.expiresIn > 0 ? res.expiresIn : 0),
      },
    );
  };

  // Entering accept mode requests the OTP.
  useEffect(() => {
    if (mode === "accept") {
      setOtp("");
      setAuthError(null);
      sendOtp();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const counting = countdown > 0;
  useEffect(() => {
    if (!counting) return;
    const t = setInterval(() => setCountdown((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [counting]);

  const confirmAccept = () => {
    if (otp.length !== 6) return;
    setAuthError(null);
    acceptPledge.mutate(
      { id: pledge.id, otp },
      {
        onSuccess: onClose,
        onError: (err) => {
          const sec = extractSecurityError(err);
          if (sec) setAuthError(sec.message ?? "Verification failed.");
          else notifyError(err, "Could not accept pledge");
        },
      },
    );
  };

  const confirmReject = () => {
    if (!reason.trim()) return;
    rejectPledge.mutate(
      { id: pledge.id, reason: reason.trim() },
      { onSuccess: onClose },
    );
  };

  const mins = Math.floor(countdown / 60);
  const secs = String(countdown % 60).padStart(2, "0");

  const rows: { label: string; value: string; mono?: boolean }[] = [
    { label: "Client", value: pledge.client.name },
    { label: "Receipt", value: pledge.receipt.receiptNumber, mono: true },
    {
      label: "Commodity",
      value: `${pledge.receipt.commodity}${pledge.receipt.grade ? ` · ${pledge.receipt.grade}` : ""}`,
    },
    { label: "Warehouse", value: pledge.warehouse.name },
    {
      label: "Quantity",
      value: `${pledge.quantity} ${formatUnit(pledge.receipt.unit)}`,
    },
    { label: "Valuation", value: formatNaira(pledge.valuationAtPledge) },
    { label: "Submitted", value: fmtDateTime(pledge.createdAt) },
    ...(isPending
      ? [{ label: "Expires", value: fmtDateTime(pledge.expiresAt) }]
      : [{ label: "Decided", value: fmtDateTime(pledge.decidedAt) }]),
  ];

  return (
    <DrawerShell
      eyebrow="Pledge review"
      title={pledge.client.name}
      subtitle={`${pledge.quantity} ${formatUnit(pledge.receipt.unit)} of ${pledge.receipt.commodity} on ${pledge.receipt.receiptNumber} — accepting places a lien on this volume.`}
      icon={<Wallet size={20} color="#fff" variant="Bold" />}
      onClose={onClose}
      closeDisabled={pending}
      footer={
        isPending ? (
          mode === "view" ? (
            <>
              <ActionButton
                variant="danger"
                onClick={() => setMode("reject")}
              >
                Reject
              </ActionButton>
              <ActionButton variant="primary" onClick={() => setMode("accept")}>
                Accept Pledge
              </ActionButton>
            </>
          ) : mode === "accept" ? (
            <>
              <ActionButton
                variant="subtle"
                onClick={() => setMode("view")}
                disabled={pending}
              >
                Back
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={confirmAccept}
                disabled={otp.length !== 6 || pending}
              >
                {pending ? "Placing lien…" : "Accept & Place Lien"}
              </ActionButton>
            </>
          ) : (
            <>
              <ActionButton
                variant="subtle"
                onClick={() => setMode("view")}
                disabled={pending}
              >
                Back
              </ActionButton>
              <ActionButton
                variant="dangerSolid"
                onClick={confirmReject}
                disabled={!reason.trim() || pending}
              >
                {pending ? "Rejecting…" : "Reject Pledge"}
              </ActionButton>
            </>
          )
        ) : (
          <ActionButton variant="subtle" onClick={onClose}>
            Close
          </ActionButton>
        )
      }
    >
      {/* Status */}
      <div className="rounded-2xl ring-1 ring-gray-100 bg-[radial-gradient(120%_120%_at_100%_0%,#FBFAFF_0%,#FFFFFF_60%)] p-3.5 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs text-[#667085]">
          <Bank size={14} color="#667085" variant="Bold" />
          {isPending
            ? "Awaiting your decision — the pledged volume is on hold."
            : "This pledge has been decided."}
        </span>
        <StatusPill style={STATUS_PILLS[pledge.status] ?? STATUS_PILLS.PENDING} />
      </div>

      {/* Breakdown */}
      <SectionCard
        icon={<ReceiptItem size={16} color="currentColor" variant="Bold" />}
        iconColor="#5925DC"
        iconBg="bg-[#F4F3FF]"
        tint="bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]"
        ring="ring-[#E0DDFF]/60"
        title="Collateral details"
      >
        <div className="rounded-xl border border-gray-100 bg-white divide-y divide-gray-100 overflow-hidden">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 px-3.5 py-2.5"
            >
              <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                {row.label}
              </span>
              <span
                className={`text-sm font-semibold text-[#101828] text-right ${row.mono ? "font-mono tracking-wide" : ""}`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>

        {pledge.clientNote && (
          <div className="rounded-xl border border-gray-100 bg-[#F9FAFB] px-3.5 py-2.5">
            <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider block mb-0.5">
              Client&apos;s note
            </span>
            <p className="text-sm text-[#344054]">{pledge.clientNote}</p>
          </div>
        )}

        {pledge.decisionReason && (
          <div className="rounded-xl ring-1 ring-[#FECDCA]/70 bg-[#FEF3F2] px-3.5 py-2.5">
            <span className="text-[10px] font-bold text-[#B42318] uppercase tracking-wider block mb-0.5">
              Decision reason
            </span>
            <p className="text-sm text-[#344054]">{pledge.decisionReason}</p>
          </div>
        )}
      </SectionCard>

      {/* Accept — OTP verification */}
      {mode === "accept" && (
        <SectionCard
          icon={<ShieldTick size={16} color="currentColor" variant="Bold" />}
          iconColor="#5925DC"
          iconBg="bg-[#F4F3FF]"
          tint="bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]"
          ring="ring-[#E0DDFF]/60"
          title="Verify to place the lien"
          subtitle="Enter the 6-digit code sent to your email."
        >
          <PinInput
            length={6}
            type="number"
            oneTimeCode
            value={otp}
            onChange={(v) => {
              setOtp(v);
              if (authError) setAuthError(null);
            }}
            disabled={pending}
            error={Boolean(authError)}
            size="sm"
            gap={6}
            classNames={{
              input:
                "!border-[#E4E7EC] !text-[#101828] focus:!border-[#7a4cff]",
            }}
          />
          {authError && (
            <p className="text-sm text-[#D92D20] font-medium">{authError}</p>
          )}
          <div className="flex items-center gap-2 text-sm">
            {countdown > 0 ? (
              <span className="text-[#667085]">
                Code expires in{" "}
                <span className="font-semibold tabular-nums text-[#344054]">
                  {mins}:{secs}
                </span>
              </span>
            ) : (
              <button
                type="button"
                onClick={sendOtp}
                disabled={requestOtp.isPending}
                className="text-[#5925DC] font-semibold hover:underline disabled:opacity-50 cursor-pointer"
              >
                {requestOtp.isPending ? "Sending…" : "Resend code"}
              </button>
            )}
          </div>
        </SectionCard>
      )}

      {/* Reject — reason */}
      {mode === "reject" && (
        <SectionCard
          icon={<CloseCircle size={16} color="currentColor" variant="Bold" />}
          iconColor="#B42318"
          iconBg="bg-[#FEF3F2]"
          tint="bg-[radial-gradient(120%_120%_at_100%_0%,#FEE4E2_0%,#FFFFFF_55%)]"
          ring="ring-[#FECDCA]/50"
          title="Reject this pledge"
          subtitle="The client is notified with your reason and the volume is freed."
        >
          <Textarea
            label="Reason"
            withAsterisk
            placeholder="Why this pledge is being declined…"
            minRows={3}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
            disabled={pending}
            classNames={textareaClasses}
          />
        </SectionCard>
      )}
    </DrawerShell>
  );
};
