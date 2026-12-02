"use client";

import { useState } from "react";
import { Modal } from "@mantine/core";
import { AxiosError } from "axios";
import { InfoCircle } from "iconsax-reactjs";

import { ModalFooter, ModalHeader } from "./panel-parts";
import { priceWithUnit } from "./reference-price-parts";
import { Button } from "../../ui/mantine/button";
import { gray } from "../../ui/tokens";
import { ReferencePrice } from "../../../api/types/reference-prices";
import { useCancelReferencePrice } from "../../../hooks/reference-prices/use-cancel-reference-price";
import { formatDate } from "../../../lib/format";
import { notifySuccess } from "../../../lib/notifications";

export type ScheduledPriceTarget = {
  price: ReferencePrice;
  commodityName: string;
};

/**
 * Cancel a price that hasn't started yet. Nothing was valued with it, so
 * nothing else changes; the cancellation is logged. A price that started
 * meanwhile stays (409 PRICE_ALREADY_EFFECTIVE), and the lists refresh.
 */
export const CancelScheduledPriceModal = ({
  target,
  onClose,
}: {
  /** Null closes the dialog. */
  target: ScheduledPriceTarget | null;
  onClose: () => void;
}) => {
  const cancel = useCancelReferencePrice();
  // Outlives `target` so the text doesn't blank out while the dialog fades.
  const [shown, setShown] = useState<ScheduledPriceTarget | null>(null);
  if (target && target !== shown) setShown(target);

  const close = () => {
    if (cancel.isPending) return;
    onClose();
  };

  const confirm = () => {
    if (!shown) return;
    const { price, commodityName } = shown;
    cancel.mutate(price.id, {
      onSuccess: () => {
        notifySuccess(
          `${commodityName} won't change to ${priceWithUnit(price.pricePerUnit, price.unit, price.currency)} on ${formatDate(price.effectiveFrom)}.`,
          "Scheduled price cancelled",
        );
        onClose();
      },
      // It started, or was cancelled, before this went through: the lists
      // refresh and there's nothing left to confirm. A network or server
      // failure keeps the dialog open to try again.
      onError: (error) => {
        const status =
          error instanceof AxiosError ? error.response?.status : undefined;
        if (status && status < 500) onClose();
      },
    });
  };

  return (
    <Modal
      opened={Boolean(target)}
      onClose={close}
      withCloseButton={false}
      centered
      size="md"
      radius="lg"
      padding={0}
      closeOnClickOutside={!cancel.isPending}
      closeOnEscape={!cancel.isPending}
    >
      {shown && (
        <>
          <ModalHeader
            title="Cancel the scheduled price?"
            description={`For ${shown.commodityName}.`}
            onClose={close}
            closeDisabled={cancel.isPending}
          />
          <div className="flex flex-col gap-3 px-5 py-5 sm:px-6">
            <p className="text-sm text-gray-700">
              <span className="font-semibold tabular-nums text-gray-900">
                {priceWithUnit(
                  shown.price.pricePerUnit,
                  shown.price.unit,
                  shown.price.currency,
                )}
              </span>{" "}
              was set to start on {formatDate(shown.price.effectiveFrom)}. It
              hasn&apos;t started, so nothing has been valued with it.
            </p>
            <p className="flex items-start gap-2 text-[13px] text-gray-500">
              <InfoCircle
                size={16}
                color={gray[400]}
                className="mt-px shrink-0"
              />
              <span>
                The cancellation is logged with your name. You can set a new
                price at any time.
              </span>
            </p>
          </div>
          <ModalFooter>
            <Button
              variant="default"
              onClick={close}
              disabled={cancel.isPending}
            >
              Keep it
            </Button>
            <Button
              variant="danger"
              onClick={confirm}
              loading={cancel.isPending}
            >
              Cancel price
            </Button>
          </ModalFooter>
        </>
      )}
    </Modal>
  );
};
