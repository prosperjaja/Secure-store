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

import { Pledge } from "@/src/api/types/collateral";
import {
  useAcceptPledge,
  useRejectPledge,
} from "@/src/hooks/financier/use-financier-pledges";
import { useRequestFinancierOtp } from "@/src/hooks/financier/use-financier-otp";
import { extractSecurityError } from "@/src/lib/security-error";
import { clearStaleAuth } from "../shared/transaction-auth-gate";
import { notifyError } from "@/src/lib/notifications";
import { closeIfStale, isStaleRecordError } from "@/src/lib/conflicts";
import { messageForCode } from "@/src/lib/error-copy";
import { formatDateTime, formatQtyUnit } from "@/src/lib/format";
import {
  DrawerShell,
  SectionCard,
  textareaClasses,
} from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { PausedWhileSuspended } from "../providers/org-suspended-gate";
import { useOrgSuspended } from "@/src/contexts/org-suspended-context";
import { StatusBadge } from "../ui/status-badge";
import { brand, gray, semantic } from "../ui/tokens";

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
  // A suspended bank can still reject, but not accept (batch 2C, D-3).
  const { suspended } = useOrgSuspended();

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
          if (sec) {
            setAuthError(
              messageForCode(sec.code, sec) ?? "Verification failed."
            );
            // Retype only a wrong, expired or used-up code (batch 2B §6).
            setOtp((o) => clearStaleAuth({ pin: "", otp: o }, sec.code).otp);
            return;
          }
          notifyError(err, "Could not accept pledge");
          // Decided or cancelled first, or the bank left the warehouse:
          // this pledge can't be acted on any more.
          if (isStaleRecordError(err)) onClose();
        },
      },
    );
  };

  const confirmReject = () => {
    if (!reason.trim()) return;
    rejectPledge.mutate(
      { id: pledge.id, reason: reason.trim() },
      { onSuccess: onClose, onError: closeIfStale(onClose) },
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
      value: formatQtyUnit(pledge.quantity, pledge.receipt.unit),
    },
    { label: "Valuation", value: formatNaira(pledge.valuationAtPledge) },
    { label: "Submitted", value: formatDateTime(pledge.createdAt) },
    ...(isPending
      ? [{ label: "Expires", value: formatDateTime(pledge.expiresAt) }]
      : [{ label: "Decided", value: formatDateTime(pledge.decidedAt) }]),
  ];

  return (
    <DrawerShell
      eyebrow="Pledge review"
      title={pledge.client.name}
      subtitle={`${formatQtyUnit(pledge.quantity, pledge.receipt.unit)} of ${pledge.receipt.commodity} on ${pledge.receipt.receiptNumber}. Accepting places a lien on this volume.`}
      icon={<Wallet size={20} color="#fff" />}
      onClose={onClose}
      closeDisabled={pending}
      footer={
        isPending ? (
          mode === "view" ? (
            <>
              <Button
                variant="default"
                className="!text-danger-700"
                onClick={() => setMode("reject")}
              >
                Reject
              </Button>
              <PausedWhileSuspended paused={suspended}>
                <Button
                  variant="primary"
                  onClick={() => setMode("accept")}
                  disabled={suspended}
                >
                  Accept pledge
                </Button>
              </PausedWhileSuspended>
            </>
          ) : mode === "accept" ? (
            <>
              <Button
                variant="default"
                onClick={() => setMode("view")}
                disabled={pending}
              >
                Back
              </Button>
              <Button
                variant="primary"
                onClick={confirmAccept}
                disabled={otp.length !== 6 || pending}
              >
                {pending ? "Placing lien…" : "Accept and place lien"}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="default"
                onClick={() => setMode("view")}
                disabled={pending}
              >
                Back
              </Button>
              <Button
                variant="danger"
                onClick={confirmReject}
                disabled={!reason.trim() || pending}
              >
                {pending ? "Rejecting…" : "Reject pledge"}
              </Button>
            </>
          )
        ) : (
          <Button variant="default" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      {/* Status */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-3.5">
        <span className="inline-flex items-center gap-2 text-sm text-gray-500">
          <Bank size={16} color={gray[500]} className="shrink-0" />
          {isPending
            ? "Awaiting your decision. The pledged volume is on hold."
            : "This pledge has been decided."}
        </span>
        <StatusBadge status={pledge.status} />
      </div>

      {/* Breakdown */}
      <SectionCard
        icon={<ReceiptItem size={16} color={brand[700]} />}
        iconColor={brand[700]}
        iconBg="bg-brand-50"
        tint="bg-white"
        ring="ring-gray-200"
        title="Collateral details"
      >
        <dl className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-200 bg-white">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 px-3.5 py-2.5"
            >
              <dt className="text-sm text-gray-500">{row.label}</dt>
              <dd
                className={`text-right text-sm font-medium text-gray-900 ${row.mono ? "tabular-nums" : ""}`}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        {pledge.clientNote && (
          <div className="rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5">
            <span className="mb-0.5 block text-xs font-medium text-gray-500">
              Client&apos;s note
            </span>
            <p className="text-sm text-gray-700">{pledge.clientNote}</p>
          </div>
        )}

        {pledge.decisionReason && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2.5">
            <span className="mb-0.5 block text-xs font-medium text-danger-700">
              Decision reason
            </span>
            <p className="text-sm text-gray-700">{pledge.decisionReason}</p>
          </div>
        )}
      </SectionCard>

      {/* Accept — OTP verification */}
      {mode === "accept" && (
        <SectionCard
          icon={<ShieldTick size={16} color={brand[700]} />}
          iconColor={brand[700]}
          iconBg="bg-brand-50"
          tint="bg-white"
          ring="ring-gray-200"
          title="Verify to place the lien"
          subtitle="Enter the 6-digit code sent to your email."
        >
          <PinInput
            length={6}
            type="number"
            oneTimeCode
            ariaLabel="One-time code"
            value={otp}
            onChange={(v) => {
              setOtp(v);
              // Clearing a stale code also fires this; only typing
              // should hide the message.
              if (authError && v.length > 0) setAuthError(null);
            }}
            disabled={pending}
            error={Boolean(authError)}
            size="sm"
            gap={6}
            classNames={{
              input:
                "!border-gray-200 !text-gray-900 focus:!border-brand-500",
            }}
          />
          {authError && (
            <p className="text-sm font-medium text-danger-700">{authError}</p>
          )}
          <div className="flex items-center gap-2 text-sm">
            {countdown > 0 ? (
              <span className="text-gray-500">
                Code expires in{" "}
                <span className="font-semibold tabular-nums text-gray-700">
                  {mins}:{secs}
                </span>
              </span>
            ) : (
              <button
                type="button"
                onClick={sendOtp}
                disabled={requestOtp.isPending}
                className="font-medium text-brand-700 hover:underline disabled:opacity-50"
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
          icon={<CloseCircle size={16} color={semantic.danger[700]} />}
          iconColor={semantic.danger[700]}
          iconBg="bg-danger-50"
          tint="bg-white"
          ring="ring-gray-200"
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
