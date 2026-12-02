"use client";

import { MultiSelect, Switch } from "@mantine/core";
import { InfoCircle } from "iconsax-reactjs";

import {
  ManagerNotificationPrefs,
  ManagerPermissions,
  PERMISSION_LABELS,
} from "../../../api/types/managers";
import { MAX_PAGE_SIZE } from "../../../api/types/common";
import { useAdminWarehouses } from "../../../hooks/admin-warehouses/use-admin-warehouses";
import { FormSection } from "../../financier-management/parts";
import { Notice } from "../../shared/collateral-ui";
import { semantic } from "../../ui/tokens";
import fieldStyles from "../../ui/mantine/TextInput/text-input.module.css";

export type AccountSetupFormData = {
  permissions: ManagerPermissions;
  notificationPrefs: ManagerNotificationPrefs;
  warehouseIds: string[];
};

type Props = {
  formData: AccountSetupFormData;
  onFormDataChange: (data: AccountSetupFormData) => void;
  /** Edit can't change warehouses (the backend ignores them there), so the
   *  picker is create-only. */
  isEdit?: boolean;
};

const NOTIFICATION_LABELS: Record<keyof ManagerNotificationPrefs, string> = {
  email: "Email",
  sms: "SMS",
  inApp: "In-app",
};

const PERMISSION_HINTS: Record<keyof ManagerPermissions, string> = {
  manageClients: "Add, edit and review client profiles",
  manageReceipts: "Issue, edit and reconcile warehouse receipts",
  viewReports: "Access transaction and storage reports",
  approveDeposit: "Approve incoming commodity deposits",
};

const NOTIFICATION_HINTS: Record<keyof ManagerNotificationPrefs, string> = {
  email: "System alerts delivered to their inbox",
  sms: "Critical alerts via text message",
  inApp: "In-product notification bell",
};

export const AccountSetupStep = ({
  formData,
  onFormDataChange,
  isEdit = false,
}: Props) => {
  // 100 is the backend's list cap.
  const warehouses = useAdminWarehouses(
    { limit: MAX_PAGE_SIZE },
    { enabled: !isEdit }
  );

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
    <div className="flex flex-col gap-8">
      {isEdit ? (
        <Notice
          tone="info"
          icon={<InfoCircle size={16} color={semantic.info[700]} variant="Bold" />}
          title="Assigned warehouses"
        >
          Assign or unassign warehouses in the Warehouses panel on this
          manager&apos;s page.
        </Notice>
      ) : (
        <FormSection
          title="Assigned warehouses"
          description={`Pick the warehouses this manager will oversee. You can change this later. Each warehouse's desk will be asked for a new password at its next sign-in.${
            formData.warehouseIds.length > 0
              ? ` ${formData.warehouseIds.length} selected.`
              : ""
          }`}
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
            classNames={fieldStyles}
          />
        </FormSection>
      )}

      <FormSection
        title="Permissions"
        description={`What this manager can do in the warehouses they oversee · ${enabledPermissionCount} of ${permissionKeys.length} on`}
      >
        <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
          {permissionKeys.map((key) => (
            <ToggleRow
              key={key}
              title={PERMISSION_LABELS[key].charAt(0) + PERMISSION_LABELS[key].slice(1).toLowerCase()}
              hint={PERMISSION_HINTS[key]}
              checked={formData.permissions[key]}
              onChange={(v) => handlePermissionChange(key, v)}
            />
          ))}
        </div>
      </FormSection>

      <FormSection
        title="Notifications"
        description={`Where the manager receives system alerts · ${enabledNotificationCount} of ${notificationKeys.length} on`}
      >
        <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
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
      </FormSection>
    </div>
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
  <label className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3">
    <div className="flex flex-col">
      <span className="text-sm font-medium text-gray-900">{title}</span>
      {hint && <span className="text-sm text-gray-500">{hint}</span>}
    </div>
    <Switch
      checked={checked}
      onChange={(e) => onChange(e.currentTarget.checked)}
      color="brand"
      size="md"
    />
  </label>
);
