"use client";

import { useEffect, useState } from "react";
import { Modal, NumberInput, Select, Textarea } from "@mantine/core";
import { Wallet } from "iconsax-reactjs";

import { ReceiptEncumbrance } from "@/src/api/types/collateral";
import { SecurityErrorBody } from "@/src/api/types/security";
import { useAuth } from "@/src/contexts/auth-context";
import {
  useCreatePledge,
  useFinanciersForWarehouse,
} from "@/src/hooks/collateral/use-pledges";
import { useReceiptValuation } from "@/src/hooks/collateral/use-receipt-valuation";
import { extractSecurityError } from "@/src/lib/security-error";
import { notifyError } from "@/src/lib/notifications";
import { formatUnit } from "../request-withdrawal/fee-utils";
import {
  TransactionAuthGate,
  TransactionAuthValue,
} from "../shared/transaction-auth-gate";
import {
  ActionButton,
  fieldClasses,
  textareaClasses,
} from "../shared/collateral-ui";

type PledgeModalProps = {
  opened: boolean;
  onClose: () => void;
  receiptId: string;
  receiptNumber?: string | null;
  warehouseId?: string | null;
  encumbrance?: ReceiptEncumbrance;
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

  const available = Number(encumbrance?.available ?? 0);
  const qty = Number(quantity);
  const overLimit = qty > available;
  const detailsReady =
    Boolean(financierId) && quantity !== "" && qty > 0 && !overLimit;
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
        quantity: String(quantity),
        note: note.trim() || undefined,
        ...(twoFactorEnabled
          ? { pin: authValue.pin, otp: authValue.otp }
          : {}),
      },
      {
        onSuccess: onClose,
        onError: (err) => {
          const sec = extractSecurityError(err);
          if (sec) setAuthError(sec);
          else notifyError(err, "Could not send pledge");
        },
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
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F4F3FF] border border-[#E0DDFF]">
            <Wallet size={17} color="#5925DC" variant="Bold" />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-base font-semibold tracking-tight text-[#101828]">
              Pledge to Financier
            </span>
            {receiptNumber && (
              <span className="text-xs font-mono text-[#667085]">
                {receiptNumber}
              </span>
            )}
          </div>
        </div>
      }
      classNames={{
        header: "!border-b !border-gray-100 !pb-3",
        body: "!pt-4",
        content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]",
      }}
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[#667085] leading-relaxed">
          Pledge this receipt as loan collateral. If the financier accepts, a
          lien is placed on the pledged volume until they release it.
        </p>

        {encumbrance && (
          <div className="rounded-xl ring-1 ring-[#E0DDFF]/60 bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)] divide-y divide-[#E0DDFF]/40">
            <div className="px-4 py-2.5 flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                Available to pledge
              </span>
              <span className="text-sm font-bold text-[#5925DC] tabular-nums">
                {encumbrance.available} {formatUnit(encumbrance.unit)}
              </span>
            </div>
            {hasPrice && (
              <div className="px-4 py-2.5 flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                  Market price today
                </span>
                <span className="text-sm font-semibold text-[#101828] tabular-nums">
                  ₦{pricePerUnit.toLocaleString()} /{" "}
                  {formatUnit(valuationQuery.data?.unit)}
                </span>
              </div>
            )}
          </div>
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
          error={
            overLimit ? `Maximum ${encumbrance?.available ?? 0}` : undefined
          }
          rightSection={
            <span className="text-xs font-semibold text-[#667085] pr-2">
              {formatUnit(encumbrance?.unit)}
            </span>
          }
          classNames={fieldClasses}
        />

        {hasPrice && qty > 0 && !overLimit && (
          <div className="rounded-xl ring-1 ring-[#E0DDFF]/60 bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)] px-4 py-3 flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#5925DC] uppercase tracking-wider">
              Estimated market worth
            </span>
            <span className="text-base font-bold text-[#5925DC] tabular-nums">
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
            value={authValue}
            onChange={(next) => {
              setAuthValue(next);
              if (authError) setAuthError(null);
            }}
            serverError={authError}
          />
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <ActionButton
            variant="subtle"
            onClick={onClose}
            disabled={createPledge.isPending}
          >
            Cancel
          </ActionButton>
          <ActionButton
            variant="primary"
            onClick={submit}
            disabled={!canSubmit || createPledge.isPending}
          >
            {createPledge.isPending ? "Sending…" : "Send Pledge"}
          </ActionButton>
        </div>
      </div>
    </Modal>
  );
};
