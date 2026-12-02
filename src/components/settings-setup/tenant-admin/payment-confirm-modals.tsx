"use client";

import { Modal } from "@mantine/core";
import { InfoCircle, Warning2 } from "iconsax-reactjs";

import { AccountLine, listNames, useOpenedSnapshot } from "./payment-parts";
import { ModalFooter, ModalHeader } from "./panel-parts";
import { Button } from "../../ui/mantine/button";
import { Notice } from "../../shared/collateral-ui";
import { gray, semantic } from "../../ui/tokens";
import {
  PaymentDestination,
  WarehousePaymentAccount,
  describeAccount,
} from "../../../api/types/payment-settings";
import { useResetWarehousePaymentAccount } from "../../../hooks/payment-settings/use-reset-warehouse-payment-account";
import { useUpdatePaymentSettings } from "../../../hooks/payment-settings/use-update-payment-settings";

/** Payment accounts are looked up when a withdrawal is shown, so the
 *  change reaches withdrawals already awaiting payment too. */
const onlyAmountAndReference = (who: string) =>
  `${who} will see only the amount and the reference, including on withdrawals already awaiting payment.`;

/** Confirm removing the organisation's account, naming who is affected. */
export const RemoveAccountModal = ({
  opened,
  onClose,
  account,
  warehouses,
}: {
  opened: boolean;
  onClose: () => void;
  account: PaymentDestination | null;
  warehouses: WarehousePaymentAccount[];
}) => {
  const update = useUpdatePaymentSettings();
  const isPending = update.isPending;
  const shown = useOpenedSnapshot(opened, { account, warehouses });

  // Warehouses without their own account lose the only one they had.
  const affected = shown.warehouses.filter((w) => !w.destination);
  const noneAffected = shown.warehouses.length > 0 && affected.length === 0;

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
        title="Remove the organisation's account?"
        description={
          shown.account
            ? `${describeAccount(shown.account)} will no longer be shown to clients.`
            : undefined
        }
        onClose={handleClose}
        closeDisabled={isPending}
      />
      <div className="px-5 py-5 sm:px-6">
        {noneAffected ? (
          <Notice
            tone="neutral"
            icon={<InfoCircle size={18} color={gray[600]} />}
            title="Clients won't see a change"
          >
            Every warehouse has its own account.
          </Notice>
        ) : (
          <Notice
            tone="warning"
            icon={<Warning2 size={18} color={semantic.warning[700]} />}
            title="Clients will have no account to pay into"
          >
            {onlyAmountAndReference(
              affected.length === 0
                ? "Clients"
                : affected.length > 2 &&
                    affected.length === shown.warehouses.length
                  ? `Clients of all ${affected.length} warehouses`
                  : `Clients of ${listNames(
                      affected.map((w) => w.name),
                      2
                    )}`
            )}
          </Notice>
        )}
      </div>
      <ModalFooter>
        <Button variant="default" onClick={handleClose} disabled={isPending}>
          Cancel
        </Button>
        <Button
          variant="danger"
          loading={isPending}
          onClick={() =>
            update.mutate({ destination: null }, { onSuccess: () => onClose() })
          }
        >
          Remove account
        </Button>
      </ModalFooter>
    </Modal>
  );
};

/**
 * Confirm putting a warehouse back on the organisation's account, showing
 * where its clients will pay instead (or that they'll have nowhere).
 */
export const ResetWarehouseModal = ({
  opened,
  onClose,
  warehouse,
  organisationAccount,
}: {
  opened: boolean;
  onClose: () => void;
  warehouse: WarehousePaymentAccount | null;
  organisationAccount: PaymentDestination | null;
}) => {
  const reset = useResetWarehousePaymentAccount();
  const isPending = reset.isPending;
  const shown = useOpenedSnapshot(opened, { warehouse, organisationAccount });
  const name = shown.warehouse?.name ?? "this warehouse";
  const own = shown.warehouse?.destination ?? null;
  const fallback = shown.organisationAccount;

  const handleClose = () => {
    if (isPending) return;
    onClose();
  };

  const handleConfirm = () => {
    if (!shown.warehouse) return;
    reset.mutate(
      { id: shown.warehouse.id, name: shown.warehouse.name },
      { onSuccess: () => onClose() }
    );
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
        title={
          fallback
            ? "Use the organisation's account?"
            : "Remove this warehouse's account?"
        }
        description={
          own
            ? `${name} will stop using ${describeAccount(own)}.`
            : undefined
        }
        onClose={handleClose}
        closeDisabled={isPending}
      />
      <div className="px-5 py-5 sm:px-6">
        {fallback ? (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-gray-500">
              Clients of {name} will pay into
            </span>
            <div className="rounded-xl border border-gray-200 bg-gray-25 p-3">
              <AccountLine account={fallback} />
            </div>
          </div>
        ) : (
          <Notice
            tone="warning"
            icon={<Warning2 size={18} color={semantic.warning[700]} />}
            title="Clients will have no account to pay into"
          >
            The organisation has no account either.{" "}
            {onlyAmountAndReference(`Clients of ${name}`)}
          </Notice>
        )}
      </div>
      <ModalFooter>
        <Button variant="default" onClick={handleClose} disabled={isPending}>
          Cancel
        </Button>
        <Button
          variant={fallback ? "primary" : "danger"}
          loading={isPending}
          onClick={handleConfirm}
        >
          {fallback ? "Use organisation's account" : "Remove account"}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
