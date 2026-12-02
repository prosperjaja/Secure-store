"use client";

import { Modal } from "@mantine/core";

import { Button } from "../ui/mantine/button";

type Tone = "danger" | "warning" | "primary";

type Props = {
  opened: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  tone?: Tone;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Small confirmation dialog. `danger` uses the destructive button. */
export const ConfirmActionModal = ({
  opened,
  title,
  description,
  confirmLabel,
  pendingLabel,
  tone = "danger",
  isPending,
  onCancel,
  onConfirm,
}: Props) => (
  <Modal
    opened={opened}
    onClose={onCancel}
    withCloseButton={false}
    centered
    size="sm"
    radius="lg"
    padding={0}
    closeOnClickOutside={!isPending}
    closeOnEscape={!isPending}
  >
    <div className="flex flex-col gap-5 p-5">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold text-gray-900">{title}</h3>
        <div className="text-sm leading-relaxed text-gray-500">
          {description}
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Button variant="default" onClick={onCancel} disabled={isPending}>
          Cancel
        </Button>
        <Button
          variant={tone === "primary" ? "primary" : "danger"}
          onClick={onConfirm}
          loading={isPending}
        >
          {isPending ? (pendingLabel ?? "Working…") : confirmLabel}
        </Button>
      </div>
    </div>
  </Modal>
);
