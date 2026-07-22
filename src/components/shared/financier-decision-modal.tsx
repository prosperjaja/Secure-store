"use client";

import { useEffect, useState } from "react";
import { Modal, PinInput, Textarea } from "@mantine/core";
import { CloseCircle, ShieldTick } from "iconsax-reactjs";

import { FinancierOtpContext } from "@/src/api/types/collateral";
import { useRequestFinancierOtp } from "@/src/hooks/financier/use-financier-otp";
import { ActionButton, textareaClasses } from "./collateral-ui";

type SummaryRow = { label: string; value: string };

type FinancierDecisionModalProps = {
  opened: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Key facts about the pledge / release request under review. */
  summary?: SummaryRow[];
  /** "approve" gates on OTP; "reject" gates on a mandatory reason. */
  mode: "approve" | "reject";
  /** Required in approve mode — which OTP context to request. */
  otpContext?: FinancierOtpContext;
  /** Required in approve mode — the pledge / release-request id. */
  resourceId?: string;
  confirmLabel: string;
  pending: boolean;
  /** Server-side OTP error routed back from the caller (SEC_ERR message). */
  serverError?: string | null;
  onConfirm: (input: { otp: string; reason: string }) => void;
};

export const FinancierDecisionModal = ({
  opened,
  onClose,
  title,
  description,
  summary,
  mode,
  otpContext,
  resourceId,
  confirmLabel,
  pending,
  serverError,
  onConfirm,
}: FinancierDecisionModalProps) => {
  const [otp, setOtp] = useState("");
  const [reason, setReason] = useState("");
  const [countdown, setCountdown] = useState(0);

  const requestOtp = useRequestFinancierOtp();

  const sendOtp = () => {
    if (!otpContext || !resourceId) return;
    requestOtp.mutate(
      { context: otpContext, resourceId },
      {
        onSuccess: (res) => {
          setCountdown(res.expiresIn > 0 ? res.expiresIn : 0);
        },
      },
    );
  };

  useEffect(() => {
    if (!opened) {
      setOtp("");
      setReason("");
      setCountdown(0);
      return;
    }
    if (mode === "approve") sendOtp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, mode, resourceId]);

  const counting = countdown > 0;
  useEffect(() => {
    if (!counting) return;
    const t = setInterval(
      () => setCountdown((s) => (s > 0 ? s - 1 : 0)),
      1000,
    );
    return () => clearInterval(t);
  }, [counting]);

  const canConfirm =
    mode === "approve" ? otp.length === 6 : reason.trim().length > 0;

  const mins = Math.floor(countdown / 60);
  const secs = String(countdown % 60).padStart(2, "0");

  const isApprove = mode === "approve";

  return (
    <Modal
      opened={opened}
      onClose={pending ? () => undefined : onClose}
      centered
      radius="lg"
      size="md"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border ${
              isApprove
                ? "bg-[#F4F3FF] border-[#E0DDFF]"
                : "bg-[#FEF3F2] border-[#FECDCA]"
            }`}
          >
            {isApprove ? (
              <ShieldTick size={17} color="#5925DC" variant="Bold" />
            ) : (
              <CloseCircle size={17} color="#D92D20" variant="Bold" />
            )}
          </span>
          <span className="text-base font-semibold tracking-tight text-[#101828]">
            {title}
          </span>
        </div>
      }
      classNames={{
        header: "!border-b !border-gray-100 !pb-3",
        body: "!pt-4",
        content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]",
      }}
    >
      <div className="flex flex-col gap-4">
        {description ? (
          <p className="text-sm text-[#667085] leading-relaxed">
            {description}
          </p>
        ) : null}

        {summary && summary.length > 0 ? (
          <div className="rounded-2xl ring-1 ring-gray-100 bg-[radial-gradient(120%_120%_at_100%_0%,#FBFAFF_0%,#FFFFFF_60%)] divide-y divide-gray-100 overflow-hidden">
            {summary.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 px-4 py-2.5"
              >
                <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                  {row.label}
                </span>
                <span className="text-sm font-semibold text-[#101828] text-right">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        {isApprove ? (
          <div className="rounded-2xl ring-1 ring-[#E0DDFF]/60 bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)] p-4 flex flex-col gap-3">
            <p className="text-sm font-semibold text-[#344054]">
              Enter the 6-digit verification code{" "}
              <span className="font-normal text-[#667085]">
                sent to your email
              </span>
            </p>
            <PinInput
              length={6}
              type="number"
              oneTimeCode
              value={otp}
              onChange={setOtp}
              disabled={pending}
              error={Boolean(serverError)}
              size="md"
              radius="md"
              classNames={{
                input:
                  "!border-[#E4E7EC] !text-[#101828] focus:!border-[#7a4cff]",
              }}
            />
            {serverError ? (
              <p className="text-sm text-[#D92D20] font-medium">
                {serverError}
              </p>
            ) : null}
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
          </div>
        ) : (
          <Textarea
            label="Reason"
            withAsterisk
            placeholder="Tell the client why this is being rejected…"
            minRows={3}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
            disabled={pending}
            classNames={textareaClasses}
          />
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <ActionButton variant="subtle" onClick={onClose} disabled={pending}>
            Cancel
          </ActionButton>
          <ActionButton
            variant={isApprove ? "primary" : "dangerSolid"}
            onClick={() => onConfirm({ otp, reason: reason.trim() })}
            disabled={!canConfirm || pending}
          >
            {pending ? "Processing…" : confirmLabel}
          </ActionButton>
        </div>
      </div>
    </Modal>
  );
};
