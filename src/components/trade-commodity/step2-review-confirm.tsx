"use client";

import { useRef, useState } from "react";
import { AxiosError } from "axios";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "../ui/mantine/button";
import { useTrade } from "./trade-context";
import { useCreateTrade } from "../../hooks/trades/use-create-trade";
import { formatDate, formatQtyUnit } from "../../lib/format";
import {
  Notice,
  StepCard,
  StepFooter,
  StepHeading,
} from "../request-withdrawal/wizard-ui";
import { EmptyState } from "../shared/empty-state";
import { useAuth } from "../../contexts/auth-context";
import {
  TransactionAuthGate,
  TransactionAuthValue,
  clearStaleAuth,
  forgetSentCode,
} from "../shared/transaction-auth-gate";
import { SecurityErrorBody } from "../../api/types/security";
import { extractSecurityError } from "../../lib/security-error";
import { API_ERR } from "../../api/types/common";
import { errorCode, notifyError } from "../../lib/notifications";
import {
  LISTING_DAYS,
  formatNaira,
  listingTotal,
  parsePrice,
  perUnit,
  priceUnit,
} from "./trade-helpers";

const Detail = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-start justify-between gap-4 border-b border-gray-100 py-3 last:border-0">
    <dt className="shrink-0 text-sm text-gray-500">{label}</dt>
    <dd className="min-w-0 text-right text-sm font-medium text-gray-900">
      {value}
    </dd>
  </div>
);

/** A refusal without a code carries developer text: say what happened. */
const codelessStatus = (err: unknown): number | null => {
  if (!(err instanceof AxiosError) || !err.response) return null;
  const code = (err.response.data as { code?: unknown } | undefined)?.code;
  return code ? null : err.response.status;
};

export const Step2ReviewConfirm = () => {
  const {
    receipt,
    price,
    setTrade,
    next,
    back,
    goToStep,
    onBehalfClientId,
  } = useTrade();

  const create = useCreateTrade(onBehalfClientId);
  const queryClient = useQueryClient();
  const isOnBehalf = Boolean(onBehalfClientId);
  const { user } = useAuth();

  // Set when the server asks for a PIN or code our copy of the profile said
  // wasn't needed (2FA turned on elsewhere), so the user can answer it.
  const [gateForced, setGateForced] = useState(false);
  // On behalf of a client, the client always confirms with their one-time
  // code, whatever their 2FA setting (batch 2B §2). A client listing their
  // own receipt gives their PIN and a code only with 2FA on.
  const gateEnabled =
    isOnBehalf || Boolean(user?.twoFactorEnabled) || gateForced;

  const [authValue, setAuthValue] = useState<TransactionAuthValue>({
    pin: "",
    otp: "",
  });
  const [authError, setAuthError] = useState<SecurityErrorBody | null>(null);
  // Mantine's PinInput reports a reset we make ourselves back through
  // onChange. Skip that one echo, or it would wipe the message the reset
  // went with ("That code isn't right. 2 attempts left.").
  const resetEcho = useRef(false);
  const handleAuthChange = (v: TransactionAuthValue) => {
    const unchanged = v.pin === authValue.pin && v.otp === authValue.otp;
    if (unchanged && resetEcho.current) {
      resetEcho.current = false;
      return;
    }
    setAuthValue(v);
    if (authError) setAuthError(null);
  };
  const gateSatisfied =
    !gateEnabled ||
    (authValue.otp.length === 6 &&
      (isOnBehalf || authValue.pin.length === 4));

  const priceValue = parsePrice(price);

  if (!receipt || priceValue === null) {
    return (
      <StepCard>
        <EmptyState
          compact
          title={receipt ? "No price set" : "No receipt selected"}
          description={
            receipt
              ? "Set a price per unit before reviewing."
              : "Pick a receipt before reviewing."
          }
          action={
            <Button variant="primary" onClick={() => goToStep(1)}>
              {receipt ? "Set a price" : "Start over"}
            </Button>
          }
        />
      </StepCard>
    );
  }

  const total = listingTotal(receipt.quantity, priceValue);
  const authMode = isOnBehalf ? "wm-on-behalf" : "client-self";
  const endsOn = formatDate(new Date(Date.now() + LISTING_DAYS * 86_400_000));
  const qty = formatQtyUnit(receipt.quantity, receipt.unit);

  const handleConfirm = async () => {
    if (!gateSatisfied || create.isPending) return;
    try {
      const record = await create.mutateAsync({
        receiptId: receipt.id,
        pricePerUnit: priceValue,
        ...(isOnBehalf
          ? { otp: authValue.otp }
          : gateEnabled
            ? { pin: authValue.pin, otp: authValue.otp }
            : {}),
      });
      // The code approved this listing and is spent with it.
      forgetSentCode(authMode, "TRADE", onBehalfClientId, receipt.id);
      setTrade(record);
      next();
    } catch (err) {
      const sec = extractSecurityError(err);
      if (sec) {
        setGateForced(true);
        setAuthError(sec);
        // Only a wrong or locked PIN, and a wrong, expired or used-up code,
        // must be typed again.
        const cleared = clearStaleAuth(authValue, sec.code);
        if (cleared.pin !== authValue.pin || cleared.otp !== authValue.otp) {
          resetEcho.current = true;
          setAuthValue(cleared);
        }
        return;
      }
      // Any other refusal leaves the typed code in place: the backend didn't
      // use it up, so the user can fix things and submit again (2B §6).
      if (errorCode(err) === API_ERR.RECEIPT_NOT_ACTIVE) {
        // Withdrawn, pledged or listed meanwhile. Refresh the picker.
        queryClient.invalidateQueries({
          queryKey: onBehalfClientId
            ? ["wm", "client", onBehalfClientId]
            : ["withdrawals", "eligible-receipts"],
        });
        notifyError(
          new Error(
            "It may have been withdrawn, pledged or listed since you picked it. Go back and pick another receipt."
          ),
          "Receipt can't be listed"
        );
        return;
      }
      if (codelessStatus(err) === 400) {
        notifyError(
          new Error("Use a price above zero, with at most 2 decimal places."),
          "Check the price"
        );
        return;
      }
      notifyError(err, "Couldn't list this receipt");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <StepHeading
        title="Review and confirm the listing"
        description="Check the details. Buyers in your organisation see this price."
      />

      <section className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
        <div className="flex flex-col gap-4 border-b border-gray-100 bg-gradient-to-br from-brand-50 via-brand-25 to-white px-5 py-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs font-medium text-brand-800">
              {isOnBehalf ? "Listing for the client" : "Your listing"}
            </span>
            <span className="text-lg font-semibold tracking-tight text-gray-900">
              {receipt.commodity || "—"}
            </span>
            <span className="text-sm text-gray-500 tabular-nums">
              {qty}
              {receipt.warehouse ? ` · ${receipt.warehouse}` : ""}
            </span>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5 sm:items-end sm:text-right">
            <span className="text-xs text-gray-500">Total asking price</span>
            <span className="break-all text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
              {formatNaira(total)}
            </span>
            <span className="text-sm text-gray-500 tabular-nums">
              {formatNaira(priceValue)} {perUnit(receipt.unit)}
            </span>
          </div>
        </div>

        <dl className="flex flex-col px-5">
          <Detail
            label="Receipt"
            value={<span className="tabular-nums">{receipt.receiptNumber}</span>}
          />
          <Detail label="Quantity" value={<span className="tabular-nums">{qty}</span>} />
          <Detail
            label={`Price per ${priceUnit(receipt.unit)}`}
            value={<span className="tabular-nums">{formatNaira(priceValue)}</span>}
          />
          <Detail
            label="Total"
            value={<span className="tabular-nums">{formatNaira(total)}</span>}
          />
          <Detail
            label="Listing ends"
            value={
              <span className="flex flex-col items-end">
                <span className="tabular-nums">{endsOn}</span>
                <span className="text-xs font-normal text-gray-500">
                  after {LISTING_DAYS} days, if it hasn&apos;t sold
                </span>
              </span>
            }
          />
        </dl>
      </section>

      <Notice tone="info" title="What happens next">
        {isOnBehalf
          ? "The client's receipt is held while it's listed, so it can't be withdrawn or pledged. The client can delist it from their account before it sells. "
          : "Your receipt is held while it's listed, so it can't be withdrawn or pledged. You can delist it any time before it sells. "}
        If it hasn&apos;t sold by {endsOn}, the listing ends and the receipt is
        active again.
      </Notice>

      <TransactionAuthGate
        enabled={gateEnabled}
        mode={authMode}
        purpose="TRADE"
        onBehalfClientId={onBehalfClientId}
        resourceId={receipt.id}
        terms={
          isOnBehalf
            ? {
                pricePerUnit: priceValue,
                label: `${formatNaira(priceValue)} ${perUnit(receipt.unit)}`,
              }
            : null
        }
        value={authValue}
        onChange={handleAuthChange}
        serverError={authError}
      />

      <StepFooter
        back={
          <Button
            variant="default"
            size="md"
            onClick={back}
            disabled={create.isPending}
          >
            Back
          </Button>
        }
        primary={
          <Button
            variant="primary"
            size="md"
            loading={create.isPending}
            onClick={handleConfirm}
            disabled={!gateSatisfied}
          >
            List for sale
          </Button>
        }
      />
    </div>
  );
};
