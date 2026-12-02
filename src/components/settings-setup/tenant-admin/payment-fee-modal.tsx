"use client";

import { FormEvent, useState } from "react";
import { Modal, NumberInput } from "@mantine/core";

import { AuditNote, useOpenedSnapshot } from "./payment-parts";
import { ModalFooter, ModalHeader, numberInputClassNames } from "./panel-parts";
import { Button } from "../../ui/mantine/button";
import {
  PAYMENT_LIMITS,
  formatPaymentAmount,
} from "../../../api/types/payment-settings";
import { CURRENCY_SYMBOLS } from "../../../api/types/storage-fees";
import { useUpdatePaymentSettings } from "../../../hooks/payment-settings/use-update-payment-settings";
import {
  NumberInputValue,
  parseNumberInput,
} from "../../../lib/number-input";

type Props = {
  opened: boolean;
  onClose: () => void;
  /** Decimal string from the API, e.g. "10000.00". */
  current: string;
  currency: string;
};

/** Edit the handling fee each new withdrawal adds. */
export const HandlingFeeModal = ({
  opened,
  onClose,
  current,
  currency,
}: Props) => {
  const update = useUpdatePaymentSettings();
  const isPending = update.isPending;
  const shown = useOpenedSnapshot(opened, current);

  const handleClose = () => {
    if (isPending) return;
    onClose();
  };

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      withCloseButton={false}
      centered
      size="md"
      radius="lg"
      padding={0}
      closeOnClickOutside={!isPending}
      closeOnEscape={!isPending}
    >
      <ModalHeader
        title="Edit handling fee"
        description="Added to each new withdrawal, on top of its storage fee."
        onClose={handleClose}
        closeDisabled={isPending}
      />
      {/* Mounted only while open, so each opening starts from `current`. */}
      <FeeForm
        current={shown}
        currency={currency}
        isPending={isPending}
        onCancel={handleClose}
        onUnchanged={onClose}
        onSave={(handlingFee) =>
          update.mutate({ handlingFee }, { onSuccess: () => onClose() })
        }
      />
    </Modal>
  );
};

const FeeForm = ({
  current,
  currency,
  isPending,
  onCancel,
  onSave,
  onUnchanged,
}: {
  current: string;
  currency: string;
  isPending: boolean;
  onCancel: () => void;
  onSave: (fee: number) => void;
  onUnchanged: () => void;
}) => {
  const initial = Number(current);
  const [value, setValue] = useState<NumberInputValue>(
    current.trim() !== "" && Number.isFinite(initial) ? initial : ""
  );
  const [touched, setTouched] = useState(false);

  const fee = parseNumberInput(value);
  const { defaultHandlingFee, maxHandlingFee } = PAYMENT_LIMITS;
  const error =
    fee === null
      ? "Enter an amount. Use 0 for no handling fee."
      : fee < 0 || fee > maxHandlingFee
        ? `Enter an amount from 0 to ${formatPaymentAmount(maxHandlingFee, currency)}`
        : null;
  const symbol =
    (CURRENCY_SYMBOLS as Record<string, string | undefined>)[
      currency.toUpperCase()
    ] ?? currency;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (error || fee === null || isPending) return;
    const next = Math.round(fee * 100) / 100;
    // Nothing changed: close without claiming an update.
    if (next === initial) {
      onUnchanged();
      return;
    }
    onSave(next);
  };

  return (
    <form noValidate onSubmit={handleSubmit}>
      <div className="flex flex-col gap-4 px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-1.5">
          <NumberInput
            label="Handling fee"
            withAsterisk
            description="Withdrawals already requested keep their current fee."
            placeholder="0"
            value={value}
            onChange={setValue}
            error={touched ? (error ?? undefined) : undefined}
            leftSection={
              <span className="text-sm font-medium text-gray-500">
                {symbol}
              </span>
            }
            min={0}
            max={maxHandlingFee}
            decimalScale={2}
            allowNegative={false}
            thousandSeparator=","
            hideControls
            data-autofocus
            classNames={numberInputClassNames}
          />
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] text-gray-500">
            <span>
              The default is{" "}
              {formatPaymentAmount(defaultHandlingFee, currency)}.
            </span>
            {fee !== defaultHandlingFee && (
              <button
                type="button"
                onClick={() => setValue(defaultHandlingFee)}
                className="cursor-pointer rounded font-medium text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
              >
                Use the default
              </button>
            )}
          </div>
        </div>

        <AuditNote>This change is recorded.</AuditNote>
      </div>

      <ModalFooter>
        <Button variant="default" onClick={onCancel} disabled={isPending}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={isPending}
          disabled={touched && Boolean(error)}
        >
          Save fee
        </Button>
      </ModalFooter>
    </form>
  );
};
