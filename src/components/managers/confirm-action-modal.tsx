"use client";

import { Modal } from "@mantine/core";
import { Warning2 } from "iconsax-reactjs";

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

const TONES: Record<
  Tone,
  {
    iconBg: string;
    iconColor: string;
    button: string;
  }
> = {
  danger: {
    iconBg: "bg-[#FEF3F2]",
    iconColor: "#B42318",
    button: "bg-[#B42318] hover:bg-[#912018]",
  },
  warning: {
    iconBg: "bg-[#FFFAEB]",
    iconColor: "#B54708",
    button: "bg-[#B54708] hover:bg-[#93370D]",
  },
  primary: {
    iconBg: "bg-[#F4F3FF]",
    iconColor: "#5925DC",
    button: "bg-[#4F46E5] hover:bg-[#4338CA]",
  },
};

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
}: Props) => {
  const t = TONES[tone];
  return (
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
      <div className="p-6 flex flex-col gap-4">
        <span
          className={`inline-flex items-center justify-center w-12 h-12 rounded-2xl ${t.iconBg} self-start`}
          style={{ color: t.iconColor }}
        >
          <Warning2 size={22} color="currentColor" variant="Bold" />
        </span>
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-semibold text-[#101828]">{title}</h3>
          <div className="text-sm text-[#667085] leading-relaxed">
            {description}
          </div>
        </div>
        <div className="flex items-center gap-3 mt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="flex-1 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors ${t.button}`}
          >
            {isPending && (
              <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
            )}
            {isPending ? pendingLabel ?? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
};
