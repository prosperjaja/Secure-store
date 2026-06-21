"use client";

import { useState } from "react";
import { InfoCircle } from "iconsax-reactjs";
import { motion } from "framer-motion";

import { Button } from "../ui/mantine/button";
import { useTrade } from "./trade-context";
import { useCreateTrade } from "../../hooks/trades/use-create-trade";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { EmptyState } from "../shared/empty-state";
import { useAuth } from "../../contexts/auth-context";
import { useWmClient } from "../../hooks/wm/use-wm-client";
import {
  TransactionAuthGate,
  TransactionAuthValue,
} from "../shared/transaction-auth-gate";
import { SecurityErrorBody } from "../../api/types/security";
import { extractSecurityError } from "../../lib/security-error";
import { notifyError } from "../../lib/notifications";

const Detail = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between">
    <span className="text-sm font-medium text-[#667085]">{label}</span>
    <span className="text-sm font-semibold text-[#101828]">{value}</span>
  </div>
);

export const Step4ReviewConfirm = () => {
  const {
    receipt,
    marketplace,
    setTrade,
    next,
    back,
    goToStep,
    onBehalfClientId,
  } = useTrade();

  const create = useCreateTrade(onBehalfClientId);
  const isOnBehalf = Boolean(onBehalfClientId);
  const { user } = useAuth();
  const wmClient = useWmClient(isOnBehalf ? (onBehalfClientId ?? null) : null);
  const targetTwoFactorEnabled = isOnBehalf
    ? Boolean(wmClient.data?.security?.twoFactorEnabled)
    : Boolean(user?.twoFactorEnabled);
  const [authValue, setAuthValue] = useState<TransactionAuthValue>({
    pin: "",
    otp: "",
  });
  const [authError, setAuthError] = useState<SecurityErrorBody | null>(null);
  const handleAuthChange = (next: TransactionAuthValue) => {
    setAuthValue(next);
    if (authError) setAuthError(null);
  };
  const gateSatisfied =
    !targetTwoFactorEnabled ||
    (isOnBehalf
      ? authValue.otp.length === 6
      : authValue.pin.length === 4 && authValue.otp.length === 6);

  if (!receipt || !marketplace) {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        <EmptyState
          title="Missing trade details"
          description="Pick a receipt before reviewing."
        />
        <div>
          <Button
            variant="primary"
            onClick={() => goToStep(1)}
            classNames={{
              root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !h-11 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
            }}
          >
            Start over
          </Button>
        </div>
      </div>
    );
  }

  const quantity = receipt.quantity ?? 0;
  const unit = formatUnit(receipt.unit);

  const handleConfirm = async () => {
    if (!gateSatisfied) return;
    try {
      const record = await create.mutateAsync({
        receiptId: receipt.id,
        ...(targetTwoFactorEnabled
          ? isOnBehalf
            ? { otp: authValue.otp }
            : { pin: authValue.pin, otp: authValue.otp }
          : {}),
      });
      setTrade(record);
      next();
    } catch (err) {
      const sec = extractSecurityError(err);
      if (sec?.code) setAuthError(sec);
      else notifyError(err, "Couldn't push listing");
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[720px]">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
          Review &amp; Confirm Listing
        </h2>
        <p className="text-sm text-[#667085]">
          Pricing is set on the exchange — confirm the receipt you&apos;re
          pushing.
        </p>
      </div>

      {/* Hero — what's going to the exchange */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl p-5 text-white shadow-[0_18px_44px_-20px_rgba(40,30,160,0.5)]"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="relative flex flex-col gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/75">
            Listing to push
          </span>
          <span className="text-3xl font-bold tracking-tight bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-transparent">
            {receipt.commodity ?? receipt.commodityName ?? "—"}
          </span>
          <span className="text-xs text-white/70 tabular-nums">
            {quantity.toLocaleString()}
            {unit ? ` ${unit}` : ""} · Receipt {receipt.receiptNumber}
          </span>
        </div>
      </motion.div>

      {/* Details card */}
      <div className="relative overflow-hidden bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
        />

        <Detail label="Exchange / Marketplace" value={marketplace.name} />
        <Detail label="Receipt" value={receipt.receiptNumber} />
        <Detail
          label="Commodity"
          value={receipt.commodity ?? receipt.commodityName ?? "—"}
        />
        <Detail
          label="Quantity"
          value={
            <span className="tabular-nums">
              {quantity.toLocaleString()}
              {unit ? ` ${unit}` : ""}
            </span>
          }
        />
        <Detail
          label="Pricing"
          value={
            <span className="text-[11px] font-semibold text-[#5925DC] bg-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF] px-2 py-0.5 rounded-full">
              Set by exchange
            </span>
          }
        />
      </div>

      {/* Exchange-driven pricing notice */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#EFF8FF] via-white to-[#F0F7FF] border border-[#B2DDFF]/60 rounded-2xl p-4 flex items-start gap-3">
        <div className="pointer-events-none absolute -top-8 -right-8 w-32 h-32 rounded-full bg-[#175CD3]/10 blur-3xl" />
        <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#B2DDFF] flex-shrink-0 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <InfoCircle size={16} color="#175CD3" variant="Bold" />
        </span>
        <div className="relative flex flex-col gap-1">
          <h4 className="text-sm font-bold tracking-tight text-[#175CD3]">
            Exchange-driven pricing
          </h4>
          <p className="text-xs text-[#175CD3]/90 leading-relaxed">
            You don&apos;t set the price here — the exchange handles the order
            book and the settled price flows back when a buyer matches. Pushing
            this listing places a lien on the receipt; you can cancel before a
            buyer settles to release it back to active.
          </p>
        </div>
      </div>

      <TransactionAuthGate
        enabled={targetTwoFactorEnabled}
        mode={isOnBehalf ? "wm-on-behalf" : "client-self"}
        purpose="TRADE"
        onBehalfClientId={onBehalfClientId}
        value={authValue}
        onChange={handleAuthChange}
        serverError={authError}
      />

      <div className="flex items-center justify-between">
        <Button
          variant="default"
          onClick={back}
          disabled={create.isPending}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !h-11 !px-6" }}
        >
          Back
        </Button>
        <Button
          variant="primary"
          loading={create.isPending}
          onClick={handleConfirm}
          disabled={!gateSatisfied || create.isPending}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !h-11 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50",
          }}
        >
          Push to exchange
        </Button>
      </div>
    </div>
  );
};
