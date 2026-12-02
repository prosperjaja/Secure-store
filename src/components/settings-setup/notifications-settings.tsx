"use client";

import { Skeleton, Switch } from "@mantine/core";
import { Notification, Sms } from "iconsax-reactjs";

import {
  useUpdateUserPreferences,
  useUserPreferences,
} from "../../hooks/users/use-user-preferences";
import { EmptyState } from "../shared/empty-state";
import { Card } from "../ui/page";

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
  <div className="flex items-start justify-between gap-4 px-5 py-4">
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
        {icon}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium text-gray-900">{title}</span>
        <span className="text-sm text-gray-500">{description}</span>
      </div>
    </div>
    <Switch
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.currentTarget.checked)}
      size="md"
      color="brand"
      aria-label={title}
      className="mt-0.5 flex-shrink-0"
      styles={{ track: { cursor: disabled ? "not-allowed" : "pointer" } }}
    />
  </div>
);

export const NotificationsSettings = () => {
  const { data, isLoading, isError } = useUserPreferences();
  const update = useUpdateUserPreferences();

  if (isError) {
    return (
      <Card>
        <EmptyState
          tone="error"
          title="Couldn't load preferences"
          description="Something went wrong while fetching your notification settings."
        />
      </Card>
    );
  }

  return (
    <Card
      title="Notifications"
      description="Choose how SecureStore reaches you about transactions and account activity."
      flush
    >
      {isLoading ? (
        <div className="flex flex-col gap-3 p-5">
          {Array.from({ length: 2 }).map((_, idx) => (
            <Skeleton key={idx} height={48} radius="md" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-gray-100">
          <ToggleRow
            icon={<Notification size={16} color="currentColor" variant="Bold" />}
            title="Email notifications"
            description="Emails when a deposit or withdrawal is approved, goods are dispatched, or a pledge or release is decided. Security alerts are always emailed."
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
            icon={<Sms size={16} color="currentColor" variant="Bold" />}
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
    </Card>
  );
};
