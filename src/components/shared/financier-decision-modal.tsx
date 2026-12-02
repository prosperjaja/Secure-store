"use client";

import { useEffect, useState } from "react";
import { Modal, PinInput, Textarea } from "@mantine/core";
import { ShieldTick } from "iconsax-reactjs";

import { FinancierOtpContext } from "@/src/api/types/collateral";
import { SEC_ERR } from "@/src/api/types/security";
import { useRequestFinancierOtp } from "@/src/hooks/financier/use-financier-otp";
import { brand } from "../ui/tokens";
import {
  ActionButton,
  ModalFooter,
  ModalHeader,
  textareaClasses,
} from "./collateral-ui";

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
  /** Its code: a wrong, expired or used-up code is cleared for retyping;
   *  any other refusal leaves the typed code usable (batch 2B §6). */
  serverErrorCode?: string | null;
  onConfirm: (input: { otp: string; reason: string }) => void;
};

const STALE_CODE_ERRORS = new Set<string>([
  SEC_ERR.OTP_INVALID,
  SEC_ERR.OTP_EXPIRED,
  SEC_ERR.OTP_EXHAUSTED,
]);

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
  serverErrorCode,
  onConfirm,
}: FinancierDecisionModalProps) => {
  const [otp, setOtp] = useState("");

  useEffect(() => {
    if (serverError && STALE_CODE_ERRORS.has(serverErrorCode ?? "")) setOtp("");
    // Only when a new refusal arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverError]);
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
      size="md"
      padding={0}
      withCloseButton={false}
    >
      <ModalHeader
        title={title}
        description={description}
        onClose={onClose}
        closeDisabled={pending}
      />

      <div className="flex flex-col gap-4 p-5">
        {summary && summary.length > 0 ? (
          <dl className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-200">
            {summary.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 px-4 py-2.5"
              >
                <dt className="text-sm text-gray-500">{row.label}</dt>
                <dd className="text-right text-sm font-medium text-gray-900 tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {isApprove ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-2.5">
              <span className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-50">
                <ShieldTick size={16} color={brand[700]} variant="Bold" />
              </span>
              <p className="pt-1 text-sm text-gray-700">
                Enter the 6-digit verification code{" "}
                <span className="text-gray-500">sent to your email.</span>
              </p>
            </div>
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
              ariaLabel="Verification code"
              classNames={{
                input:
                  "!border-gray-300 !text-gray-900 focus:!border-brand-400",
              }}
            />
            {serverError ? (
              <p className="text-[13px] text-danger-600">{serverError}</p>
            ) : null}
            <div className="flex items-center gap-2 text-sm">
              {countdown > 0 ? (
                <span className="text-gray-500">
                  Code expires in{" "}
                  <span className="font-medium tabular-nums text-gray-700">
                    {mins}:{secs}
                  </span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={sendOtp}
                  disabled={requestOtp.isPending}
                  className="cursor-pointer font-medium text-brand-700 hover:underline disabled:opacity-50"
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
      </div>

      <ModalFooter>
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
      </ModalFooter>
    </Modal>
  );
};
