"use client";

import { useEffect, useState } from "react";
import { Modal, NumberInput, Select, Textarea } from "@mantine/core";

import { ReceiptEncumbrance } from "@/src/api/types/collateral";
import { SecurityErrorBody } from "@/src/api/types/security";
import { useAuth } from "@/src/contexts/auth-context";
import {
  useCreatePledge,
  useFinanciersForWarehouse,
} from "@/src/hooks/collateral/use-pledges";
import { useReceiptValuation } from "@/src/hooks/collateral/use-receipt-valuation";
import { routeGatedError } from "@/src/lib/security-error";
import {
  quantityInputProps,
  quantityPrecisionError,
  toQuantityString,
} from "@/src/lib/quantity";
import { formatUnit } from "../request-withdrawal/fee-utils";
import {
  TransactionAuthGate,
  clearStaleAuth,
  TransactionAuthValue,
} from "../shared/transaction-auth-gate";
import { fieldClasses, textareaClasses } from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { formatQty } from "../../lib/format";

type PledgeModalProps = {
  opened: boolean;
  onClose: () => void;
  receiptId: string;
  receiptNumber?: string | null;
  warehouseId?: string | null;
  encumbrance?: ReceiptEncumbrance;
  /** What this receipt can pledge: the lot's available volume, capped at
   *  the receipt's own quantity. Defaults to the lot's available volume. */
  maxQuantity?: number;
};

/**
 * Client pledges part of a receipt's available volume to a financier that has
 * onboarded the receipt's warehouse. Valuation is computed server-side from
 * reference prices — the client never types an amount.
 */
export const PledgeModal = ({
  opened,
  onClose,
  receiptId,
  receiptNumber,
  warehouseId,
  encumbrance,
  maxQuantity,
}: PledgeModalProps) => {
  const financiers = useFinanciersForWarehouse(opened ? warehouseId : null);
  const createPledge = useCreatePledge();
  const valuationQuery = useReceiptValuation(opened ? receiptId : null);
  const pricePerUnit = Number(valuationQuery.data?.pricePerUnit ?? NaN);
  const hasPrice = Number.isFinite(pricePerUnit) && pricePerUnit > 0;

  const { user } = useAuth();
  const twoFactorEnabled = Boolean(user?.twoFactorEnabled);

  const [financierId, setFinancierId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<string>("");
  const [note, setNote] = useState("");
  const [authValue, setAuthValue] = useState<TransactionAuthValue>({
    pin: "",
    otp: "",
  });
  const [authError, setAuthError] = useState<SecurityErrorBody | null>(null);

  useEffect(() => {
    if (!opened) {
      setFinancierId(null);
      setQuantity("");
      setNote("");
      setAuthValue({ pin: "", otp: "" });
      setAuthError(null);
    }
  }, [opened]);

  const options = (financiers.data ?? []).map((f) => ({
    value: f.id,
    label: f.name,
  }));

  // Auto-select when only one financier serves this warehouse.
  useEffect(() => {
    if (opened && options.length === 1 && !financierId) {
      setFinancierId(options[0].value);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, options.length]);

  const available = maxQuantity ?? Number(encumbrance?.available ?? 0);
  const qty = Number(quantity);
  const overLimit = qty > available;
  const precisionError = quantityPrecisionError(quantity, encumbrance?.unit);
  const detailsReady =
    Boolean(financierId) &&
    quantity !== "" &&
    qty > 0 &&
    !overLimit &&
    !precisionError;
  const gateSatisfied =
    !twoFactorEnabled ||
    (authValue.pin.length === 4 && authValue.otp.length === 6);
  const canSubmit = detailsReady && gateSatisfied;

  const submit = () => {
    if (!financierId || !canSubmit) return;
    setAuthError(null);
    createPledge.mutate(
      {
        receiptId,
        financierId,
        quantity: toQuantityString(quantity),
        note: note.trim() || undefined,
        ...(twoFactorEnabled
          ? { pin: authValue.pin, otp: authValue.otp }
          : {}),
      },
      {
        onSuccess: onClose,
        // Only PIN/OTP codes go to the gate; a pledge the receipt can't
        // take (or any other failure) is a toast (FE-2). A refusal that
        // isn't about the code leaves it usable (batch 2B §6).
        onError: (err) =>
          routeGatedError(err, {
            gateVisible: twoFactorEnabled,
            onSecurityError: (sec) => {
              setAuthError(sec);
              setAuthValue((v) => clearStaleAuth(v, sec.code));
            },
            title: "Could not send pledge",
          }),
      },
    );
  };

  return (
    <Modal
      opened={opened}
      onClose={createPledge.isPending ? () => undefined : onClose}
      centered
      radius="lg"
      size="md"
      title={
        <div className="flex flex-col">
          <span className="text-base font-semibold text-gray-900">
            Pledge to financier
          </span>
          {receiptNumber && (
            <span className="text-sm font-normal text-gray-500 tabular-nums">
              {receiptNumber}
            </span>
          )}
        </div>
      }
      classNames={{
        header: "!border-b !border-gray-100",
        body: "!pt-4",
      }}
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-gray-500">
          Pledge this receipt as loan collateral. If the financier accepts, a
          lien is placed on the pledged volume until they release it.
        </p>

        {encumbrance && (
          <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between px-4 py-2.5">
              <dt className="text-sm text-gray-500">Available to pledge</dt>
              <dd className="text-sm font-semibold text-gray-900 tabular-nums">
                {formatQty(available)} {formatUnit(encumbrance.unit)}
              </dd>
            </div>
            {hasPrice && (
              <div className="flex items-center justify-between px-4 py-2.5">
                <dt className="text-sm text-gray-500">Market price today</dt>
                <dd className="text-sm font-medium text-gray-900 tabular-nums">
                  ₦{pricePerUnit.toLocaleString()} /{" "}
                  {formatUnit(valuationQuery.data?.unit)}
                </dd>
              </div>
            )}
          </dl>
        )}

        <Select
          label="Financier"
          withAsterisk
          placeholder={
            financiers.isLoading
              ? "Loading financiers…"
              : options.length === 0
                ? "No financiers serve this warehouse yet"
                : "Select a financier"
          }
          data={options}
          value={financierId}
          onChange={setFinancierId}
          disabled={financiers.isLoading || options.length === 0}
          classNames={fieldClasses}
        />

        <NumberInput
          label="Quantity to pledge"
          withAsterisk
          min={0}
          max={available || undefined}
          hideControls
          placeholder="0"
          value={quantity}
          onChange={(v) => setQuantity(v === "" ? "" : String(v))}
          {...quantityInputProps(encumbrance?.unit)}
          error={
            overLimit
              ? `Maximum ${formatQty(available)}`
              : (precisionError ?? undefined)
          }
          rightSection={
            <span className="pr-2 text-xs font-medium text-gray-500">
              {formatUnit(encumbrance?.unit)}
            </span>
          }
          classNames={fieldClasses}
        />

        {hasPrice && qty > 0 && !overLimit && (
          <div className="flex items-center justify-between rounded-lg border border-brand-100 bg-brand-25 px-4 py-3">
            <span className="text-sm text-brand-800">Estimated market worth</span>
            <span className="text-base font-semibold text-brand-800 tabular-nums">
              ₦{(qty * pricePerUnit).toLocaleString()}
            </span>
          </div>
        )}

        <Textarea
          label="Note (optional)"
          placeholder="Anything the financier should know…"
          minRows={2}
          value={note}
          onChange={(e) => setNote(e.currentTarget.value)}
          classNames={textareaClasses}
        />

        {twoFactorEnabled && detailsReady && (
          <TransactionAuthGate
            enabled
            mode="client-self"
            purpose="LOAN"
            resourceId={receiptId}
            value={authValue}
            onChange={(next) => {
              setAuthValue(next);
              if (authError) setAuthError(null);
            }}
            serverError={authError}
          />
        )}

        <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4">
          <Button
            variant="default"
            onClick={onClose}
            disabled={createPledge.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            disabled={!canSubmit}
            loading={createPledge.isPending}
          >
            Send pledge
          </Button>
        </div>
      </div>
    </Modal>
  );
};
