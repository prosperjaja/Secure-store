"use client";

import { FormEvent, useMemo, useState } from "react";
import { Autocomplete, Modal, Textarea, TextInput } from "@mantine/core";
import clsx from "clsx";

import { AuditNote, BankAccountCard, useOpenedSnapshot } from "./payment-parts";
import { ModalFooter, ModalHeader } from "./panel-parts";
import { Button } from "../../ui/mantine/button";
import {
  PAYMENT_LIMITS,
  PaymentDestination,
  PaymentDestinationInput,
} from "../../../api/types/payment-settings";
import { useBanks } from "../../../hooks/reference/use-banks";
import { useSetWarehousePaymentAccount } from "../../../hooks/payment-settings/use-set-warehouse-payment-account";
import { useUpdatePaymentSettings } from "../../../hooks/payment-settings/use-update-payment-settings";

type WarehouseRef = { id: string; name: string };

type Props = {
  opened: boolean;
  onClose: () => void;
  /** Whose own account this is. Leave out for the organisation's. */
  warehouse?: WarehouseRef | null;
  /** The account being edited, or null to add one. */
  current: PaymentDestination | null;
};

/**
 * Add or edit a payment account: the organisation's, or one warehouse's
 * own. A live card on top shows what clients will see.
 */
export const PaymentAccountModal = ({
  opened,
  onClose,
  warehouse = null,
  current,
}: Props) => {
  const updateSettings = useUpdatePaymentSettings();
  const setWarehouse = useSetWarehousePaymentAccount();
  const isPending = updateSettings.isPending || setWarehouse.isPending;
  const shown = useOpenedSnapshot(opened, { warehouse, current });
  const isEdit = Boolean(shown.current);

  const handleClose = () => {
    if (isPending) return;
    onClose();
  };

  const handleSave = (destination: PaymentDestinationInput) => {
    if (shown.warehouse) {
      setWarehouse.mutate(
        { warehouse: shown.warehouse, destination },
        { onSuccess: () => onClose() }
      );
    } else {
      updateSettings.mutate({ destination }, { onSuccess: () => onClose() });
    }
  };

  const name = shown.warehouse?.name;
  const title = name
    ? isEdit
      ? `Edit the account for ${name}`
      : `Own account for ${name}`
    : isEdit
      ? "Edit payment account"
      : "Add payment account";
  const description = name
    ? `Clients of ${name} pay withdrawal fees into this account instead of the organisation's.`
    : "Clients pay withdrawal fees into this account, unless their warehouse has its own.";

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
      {/* Header and footer stay put while a long form scrolls between them
          (short screens, phones). */}
      <div className="sticky top-0 z-10 bg-white">
        <ModalHeader
          title={title}
          description={description}
          onClose={handleClose}
          closeDisabled={isPending}
        />
      </div>
      {/* Mounted only while open, so each opening starts from `current`. */}
      <AccountForm
        current={shown.current}
        submitLabel={isEdit ? "Save account" : "Add account"}
        isPending={isPending}
        onCancel={handleClose}
        onSave={handleSave}
        onUnchanged={onClose}
      />
    </Modal>
  );
};

/* ─────────────────────────────── Form ─────────────────────────────── */

type FormState = {
  bankName: string;
  accountNumber: string;
  accountName: string;
  instructions: string;
};

const fromDestination = (d: PaymentDestination | null): FormState => ({
  bankName: d?.bankName ?? "",
  accountNumber: d?.accountNumber ?? "",
  accountName: d?.accountName ?? "",
  instructions: d?.instructions ?? "",
});

const toInput = (form: FormState): PaymentDestinationInput => {
  const instructions = form.instructions.trim();
  return {
    bankName: form.bankName.trim(),
    accountNumber: form.accountNumber,
    accountName: form.accountName.trim(),
    ...(instructions ? { instructions } : {}),
  };
};

const isUnchanged = (
  current: PaymentDestination | null,
  next: PaymentDestinationInput
) =>
  current !== null &&
  current.bankName === next.bankName &&
  current.accountNumber === next.accountNumber &&
  current.accountName === next.accountName &&
  (current.instructions ?? "") === (next.instructions ?? "");

const validate = (form: FormState) => {
  const bank = form.bankName.trim();
  const name = form.accountName.trim();
  const digits = form.accountNumber.length;
  const instructions = form.instructions.trim().length;
  const { accountNumberDigits, maxBankName, maxAccountName, maxInstructions } =
    PAYMENT_LIMITS;
  return {
    bankName: !bank
      ? "Enter the bank's name"
      : bank.length > maxBankName
        ? `Use ${maxBankName} characters or fewer`
        : null,
    accountNumber:
      digits === 0
        ? `Enter the ${accountNumberDigits}-digit account number`
        : digits < accountNumberDigits
          ? `Enter all ${accountNumberDigits} digits. You've entered ${digits}.`
          : digits > accountNumberDigits
            ? `Account numbers have ${accountNumberDigits} digits. This one has ${digits}.`
            : null,
    accountName: !name
      ? "Enter the name on the account"
      : name.length > maxAccountName
        ? `Use ${maxAccountName} characters or fewer`
        : null,
    instructions:
      instructions > maxInstructions
        ? `Keep instructions to ${maxInstructions} characters or fewer`
        : null,
  };
};

const AccountForm = ({
  current,
  submitLabel,
  isPending,
  onCancel,
  onSave,
  onUnchanged,
}: {
  current: PaymentDestination | null;
  submitLabel: string;
  isPending: boolean;
  onCancel: () => void;
  onSave: (destination: PaymentDestinationInput) => void;
  onUnchanged: () => void;
}) => {
  const [form, setForm] = useState<FormState>(() => fromDestination(current));
  const [touched, setTouched] = useState(false);

  const errors = validate(form);
  const isValid = Object.values(errors).every((e) => !e);
  const errorOf = (field: keyof FormState) =>
    touched ? (errors[field] ?? undefined) : undefined;
  const set = (field: keyof FormState, value: string) =>
    setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!isValid || isPending) return;
    const input = toInput(form);
    // Nothing changed: close without claiming a save.
    if (isUnchanged(current, input)) {
      onUnchanged();
      return;
    }
    onSave(input);
  };

  const digits = form.accountNumber.length;
  const instructionsLength = form.instructions.trim().length;

  return (
    <form noValidate onSubmit={handleSubmit}>
      <div className="flex flex-col gap-5 px-5 py-5 sm:px-6">
        <section className="flex flex-col gap-2" aria-label="Preview">
          <span className="text-xs font-medium text-gray-500">
            Clients will see
          </span>
          <BankAccountCard preview eyebrow="Pay into" account={form} />
        </section>

        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <BankNameField
              value={form.bankName}
              onChange={(v) => set("bankName", v)}
              error={errorOf("bankName")}
            />
          </div>
          <TextInput
            label="Account number"
            withAsterisk
            placeholder="10 digits"
            inputMode="numeric"
            autoComplete="off"
            value={form.accountNumber}
            // Digits only: a pasted "012 345 6789" keeps its digits.
            onChange={(e) =>
              set("accountNumber", e.currentTarget.value.replace(/\D/g, ""))
            }
            error={errorOf("accountNumber")}
            rightSection={
              <span
                className={clsx(
                  "text-xs tabular-nums",
                  digits === PAYMENT_LIMITS.accountNumberDigits
                    ? "font-medium text-brand-700"
                    : "text-gray-400"
                )}
              >
                {digits}/{PAYMENT_LIMITS.accountNumberDigits}
              </span>
            }
            rightSectionWidth={52}
            rightSectionPointerEvents="none"
            classNames={{
              input:
                "font-mono tracking-[0.06em] tabular-nums placeholder:font-sans placeholder:tracking-normal",
            }}
          />
          <TextInput
            label="Account name"
            withAsterisk
            placeholder="As the bank shows it"
            autoComplete="off"
            maxLength={PAYMENT_LIMITS.maxAccountName}
            value={form.accountName}
            onChange={(e) => set("accountName", e.currentTarget.value)}
            error={errorOf("accountName")}
          />
          <div className="flex flex-col gap-1 sm:col-span-2">
            <Textarea
              label="Instructions for clients"
              description="Optional. Shown with the account."
              placeholder="For example: Use your withdrawal reference as the narration."
              autosize
              minRows={2}
              maxRows={4}
              maxLength={PAYMENT_LIMITS.maxInstructions}
              value={form.instructions}
              onChange={(e) => set("instructions", e.currentTarget.value)}
              error={errorOf("instructions")}
            />
            <span className="self-end text-xs tabular-nums text-gray-400">
              {instructionsLength}/{PAYMENT_LIMITS.maxInstructions}
            </span>
          </div>
        </div>

        <AuditNote>
          Clients see the change straight away, including on withdrawals
          awaiting payment. It&apos;s recorded, and your organisation&apos;s
          admins are notified.
        </AuditNote>
      </div>

      <div className="sticky bottom-0 z-10 bg-white">
        <ModalFooter>
          <Button variant="default" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isPending}
            disabled={touched && !isValid}
          >
            {submitLabel}
          </Button>
        </ModalFooter>
      </div>
    </form>
  );
};

/**
 * Bank name with suggestions from /reference/banks. Free text still works,
 * for a bank the list lacks or when the list can't load. Mounted only
 * while the modal is open, so the list loads on first use.
 */
const BankNameField = ({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) => {
  const banks = useBanks();

  // The directory repeats some names (one bank, several codes); options
  // must be unique.
  const names = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const b of banks.data?.banks ?? []) {
      const name = b.name?.trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      out.push(name);
    }
    return out;
  }, [banks.data]);

  return (
    <Autocomplete
      label="Bank"
      withAsterisk
      placeholder="Start typing, for example Zenith Bank"
      autoComplete="off"
      maxLength={PAYMENT_LIMITS.maxBankName}
      value={value}
      onChange={onChange}
      data={names}
      limit={30}
      maxDropdownHeight={240}
      error={error}
    />
  );
};
