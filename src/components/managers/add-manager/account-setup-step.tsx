"use client";

import { MultiSelect, Switch } from "@mantine/core";
import { Building, Notification, ShieldTick } from "iconsax-reactjs";

import {
  ManagerNotificationPrefs,
  ManagerPermissions,
  PERMISSION_LABELS,
} from "../../../api/types/managers";
import { useAdminWarehouses } from "../../../hooks/admin-warehouses/use-admin-warehouses";

export type AccountSetupFormData = {
  permissions: ManagerPermissions;
  notificationPrefs: ManagerNotificationPrefs;
  warehouseIds: string[];
};

type Props = {
  formData: AccountSetupFormData;
  onFormDataChange: (data: AccountSetupFormData) => void;
};

const NOTIFICATION_LABELS: Record<keyof ManagerNotificationPrefs, string> = {
  email: "Email",
  sms: "SMS",
  inApp: "In-app",
};

const PERMISSION_HINTS: Record<keyof ManagerPermissions, string> = {
  manageClients: "Add, edit, and review client profiles",
  manageReceipts: "Issue, edit, and reconcile warehouse receipts",
  viewReports: "Access transaction & storage reports",
  approveDeposit: "Approve incoming commodity deposits",
};

const NOTIFICATION_HINTS: Record<keyof ManagerNotificationPrefs, string> = {
  email: "System alerts delivered to their inbox",
  sms: "Critical alerts via text message",
  inApp: "In-product notification bell",
};

export const AccountSetupStep = ({ formData, onFormDataChange }: Props) => {
  const warehouses = useAdminWarehouses({ limit: 200 });

  const permissionKeys = Object.keys(
    PERMISSION_LABELS
  ) as (keyof ManagerPermissions)[];
  const notificationKeys = Object.keys(
    NOTIFICATION_LABELS
  ) as (keyof ManagerNotificationPrefs)[];

  const handlePermissionChange = (
    key: keyof ManagerPermissions,
    value: boolean
  ) => {
    onFormDataChange({
      ...formData,
      permissions: { ...formData.permissions, [key]: value },
    });
  };

  const handleNotificationChange = (
    key: keyof ManagerNotificationPrefs,
    value: boolean
  ) => {
    onFormDataChange({
      ...formData,
      notificationPrefs: { ...formData.notificationPrefs, [key]: value },
    });
  };

  const warehouseOptions =
    warehouses.data?.items.map((w) => ({ value: w.id, label: w.name })) ?? [];

  const enabledPermissionCount = permissionKeys.filter(
    (k) => formData.permissions[k]
  ).length;
  const enabledNotificationCount = notificationKeys.filter(
    (k) => formData.notificationPrefs[k]
  ).length;

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      {/* Warehouses */}
      <SectionCard
        icon={<Building size={16} color="#175CD3" variant="Bold" />}
        title="Assigned warehouses"
        hint="Pick the warehouses this manager will oversee — you can change this later"
        tone="blue"
        meta={
          formData.warehouseIds.length > 0
            ? `${formData.warehouseIds.length} selected`
            : "Optional"
        }
      >
        <MultiSelect
          placeholder={
            warehouses.isLoading ? "Loading warehouses…" : "Search warehouses"
          }
          value={formData.warehouseIds}
          onChange={(value) =>
            onFormDataChange({ ...formData, warehouseIds: value })
          }
          data={warehouseOptions}
          disabled={warehouses.isLoading}
          searchable
          clearable
          nothingFoundMessage="No warehouses"
          classNames={{
            input:
              "!min-h-11 !rounded-lg border-[#E5E7EB] bg-white focus-within:!border-[#A5B4FC]",
          }}
        />
      </SectionCard>

      {/* Permissions */}
      <SectionCard
        icon={<ShieldTick size={16} color="#5925DC" variant="Bold" />}
        title="Permissions"
        hint="What this manager can do inside the warehouses they oversee"
        tone="indigo"
        meta={`${enabledPermissionCount}/${permissionKeys.length} enabled`}
      >
        <div className="flex flex-col gap-1">
          {permissionKeys.map((key) => (
            <ToggleRow
              key={key}
              title={PERMISSION_LABELS[key]}
              hint={PERMISSION_HINTS[key]}
              checked={formData.permissions[key]}
              onChange={(v) => handlePermissionChange(key, v)}
            />
          ))}
        </div>
      </SectionCard>

      {/* Notification preferences */}
      <SectionCard
        icon={<Notification size={16} color="#B45309" variant="Bold" />}
        title="Notification preferences"
        hint="Where the manager should receive system alerts"
        tone="amber"
        meta={`${enabledNotificationCount}/${notificationKeys.length} enabled`}
      >
        <div className="flex flex-col gap-1">
          {notificationKeys.map((key) => (
            <ToggleRow
              key={key}
              title={NOTIFICATION_LABELS[key]}
              hint={NOTIFICATION_HINTS[key]}
              checked={formData.notificationPrefs[key]}
              onChange={(v) => handleNotificationChange(key, v)}
            />
          ))}
        </div>
      </SectionCard>
    </div>
  );
};

const TONE_STYLES = {
  indigo: { iconBg: "bg-[#F4F3FF]", accent: "ring-[#E0DDFF]" },
  blue: { iconBg: "bg-[#EFF8FF]", accent: "ring-[#B2DDFF]" },
  amber: { iconBg: "bg-[#FFFAEB]", accent: "ring-[#FEDF89]" },
} as const;

const SectionCard = ({
  icon,
  title,
  hint,
  tone = "indigo",
  meta,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
  tone?: keyof typeof TONE_STYLES;
  meta?: string;
  children: React.ReactNode;
}) => {
  const t = TONE_STYLES[tone];
  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
      <header className="flex items-center gap-2.5 px-5 py-3.5 border-b border-gray-100 bg-gradient-to-r from-[#FBFAFF] via-white to-[#FBFAFF]">
        <span
          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg ${t.iconBg} ring-1 ring-inset ${t.accent}`}
        >
          {icon}
        </span>
        <div className="flex flex-col leading-tight flex-1 min-w-0">
          <span className="text-sm font-semibold text-[#101828]">{title}</span>
          {hint && <span className="text-[11px] text-[#667085]">{hint}</span>}
        </div>
        {meta && (
          <span className="text-[11px] font-semibold text-[#475467] bg-[#F2F4F7] ring-1 ring-inset ring-[#E4E7EC] px-2 py-0.5 rounded-full">
            {meta}
          </span>
        )}
      </header>
      <div className="p-5 flex flex-col gap-4">{children}</div>
    </section>
  );
};

const ToggleRow = ({
  title,
  hint,
  checked,
  onChange,
}: {
  title: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) => (
  <label
    className={`flex items-center justify-between gap-3 py-2.5 px-3 rounded-lg cursor-pointer transition-colors ${
      checked ? "bg-[#F4F3FF]/40" : "hover:bg-[#FBFAFF]"
    }`}
  >
    <div className="flex flex-col leading-tight">
      <span className="text-sm font-medium text-[#101828]">{title}</span>
      {hint && <span className="text-[11px] text-[#667085]">{hint}</span>}
    </div>
    <Switch
      checked={checked}
      onChange={(e) => onChange(e.currentTarget.checked)}
      color="indigo"
      size="md"
    />
  </label>
);
