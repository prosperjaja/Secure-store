"use client";

import { Skeleton, Switch } from "@mantine/core";
import { Notification, Sms } from "iconsax-reactjs";

import {
  useUpdateUserPreferences,
  useUserPreferences,
} from "../../hooks/users/use-user-preferences";
import { EmptyState } from "../shared/empty-state";

interface ToggleRowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}

const ToggleRow = ({
  icon,
  title,
  description,
  checked,
  disabled,
  onChange,
}: ToggleRowProps) => (
  <div className="flex items-start justify-between gap-4 py-4 border-b border-dashed border-gray-200 last:border-0">
    <div className="flex items-start gap-3">
      <span className="size-9 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF] text-[#3850d9] flex items-center justify-center flex-shrink-0">
        {icon}
      </span>
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-[#101828]">{title}</span>
        <span className="text-xs text-[#475467]">{description}</span>
      </div>
    </div>
    <Switch
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.currentTarget.checked)}
      size="md"
      color="#3850d9"
      styles={{ track: { cursor: disabled ? "not-allowed" : "pointer" } }}
    />
  </div>
);

export const NotificationsSettings = () => {
  const { data, isLoading, isError } = useUserPreferences();
  const update = useUpdateUserPreferences();

  if (isError) {
    return (
      <EmptyState
        tone="error"
        title="Couldn't load preferences"
        description="Something went wrong while fetching your notification settings."
      />
    );
  }

  return (
    <div className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
      />
      <div className="flex flex-col gap-1 pb-3 border-b border-dashed border-gray-200">
        <h2 className="text-base font-bold tracking-tight text-[#101828]">
          Notifications
        </h2>
        <p className="text-sm text-[#475467]">
          Choose how SecureStore reaches you about transactions and account
          activity.
        </p>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3 py-4">
          {Array.from({ length: 2 }).map((_, idx) => (
            <Skeleton key={idx} height={60} radius="md" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col">
          <ToggleRow
            icon={<Notification size={18} variant="Bold" />}
            title="Email notifications"
            description="Get receipts, withdrawals, and trade updates in your inbox."
            checked={data?.emailNotifications ?? false}
            disabled={update.isPending}
            onChange={(next) =>
              update.mutate({
                emailNotifications: next,
                smsNotifications: data?.smsNotifications ?? false,
              })
            }
          />
          <ToggleRow
            icon={<Sms size={18} variant="Bold" />}
            title="SMS notifications"
            description="Receive payment confirmations and security alerts via text."
            checked={data?.smsNotifications ?? false}
            disabled={update.isPending}
            onChange={(next) =>
              update.mutate({
                emailNotifications: data?.emailNotifications ?? false,
                smsNotifications: next,
              })
            }
          />
        </div>
      )}
    </div>
  );
};
