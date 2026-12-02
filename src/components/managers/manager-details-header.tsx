"use client";

import { Menu, Skeleton } from "@mantine/core";
import {
  ArrowDown2,
  Call,
  Edit2,
  Key,
  Location,
  PauseCircle,
  PlayCircle,
  ShieldCross,
  Sms,
} from "iconsax-reactjs";

import {
  Manager,
  managerAssignedWarehouses,
  managerFullName,
} from "../../api/types/managers";
import { formatDateTime } from "../../lib/format";
import { PersonAvatar } from "../shared/person-avatar";
import { Button } from "../ui/mantine/button";
import { PageHeader } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { brand, gray, semantic } from "../ui/tokens";

type Props = {
  manager?: Manager;
  isLoading?: boolean;
  onEdit: () => void;
  onActivate: () => void;
  onDeactivate: () => void;
  onSuspend: () => void;
  onResetPassword: () => void;
  pendingAction: "activate" | "deactivate" | "suspend" | "reset" | null;
};

const Fact = ({
  icon,
  children,
}: {
  icon?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <span className="inline-flex min-w-0 items-center gap-1.5">
    {icon}
    <span className="truncate">{children}</span>
  </span>
);

export const ManagerDetailsHeader = ({
  manager,
  isLoading,
  onEdit,
  onActivate,
  onDeactivate,
  onSuspend,
  onResetPassword,
  pendingAction,
}: Props) => {
  if (isLoading || !manager) {
    return (
      <div className="flex items-center gap-4">
        <Skeleton height={48} width={48} circle />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton height={24} width={240} />
          <Skeleton height={14} width={360} />
        </div>
      </div>
    );
  }

  const name = managerFullName(manager) || "—";
  const assigned = managerAssignedWarehouses(manager);
  const warehouseSummary =
    assigned.length === 0
      ? "No warehouse assigned"
      : assigned.length === 1
        ? assigned[0].name
        : `${assigned[0].name} + ${assigned.length - 1} more`;
  const isActive = manager.status === "ACTIVE";
  const iconColor = gray[400];

  return (
    <PageHeader
      back={{ href: "/managers", label: "Managers" }}
      eyebrow="Manager"
      documentTitle={name}
      title={
        <span className="flex min-w-0 items-center gap-3">
          <PersonAvatar src={manager.profilePhotoUrl} name={name} size={40} />
          <span className="truncate">{name}</span>
        </span>
      }
      meta={
        <>
          <StatusBadge status={manager.status} />
          {manager.managerCode && (
            <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-700 tabular-nums">
              {manager.managerCode}
            </span>
          )}
          <Fact icon={<Location size={14} color={iconColor} />}>
            {warehouseSummary}
          </Fact>
          {manager.email && (
            <Fact icon={<Sms size={14} color={iconColor} />}>
              {manager.email}
            </Fact>
          )}
          {manager.phoneNumber && (
            <Fact icon={<Call size={14} color={iconColor} />}>
              {manager.phoneNumber}
            </Fact>
          )}
          <span className="text-gray-400">
            Last active {formatDateTime(manager.lastActivityAt)}
          </span>
        </>
      }
      actions={
        <>
          <Button
            variant="default"
            onClick={onEdit}
            leftSection={<Edit2 size={16} color={gray[600]} />}
          >
            Edit
          </Button>
          <Menu shadow="md" position="bottom-end" offset={4} width={220}>
            <Menu.Target>
              <Button
                variant="default"
                rightSection={<ArrowDown2 size={14} color={gray[600]} />}
              >
                Manage
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              {!isActive && (
                <Menu.Item
                  onClick={onActivate}
                  disabled={pendingAction === "activate"}
                  leftSection={<PlayCircle size={16} color={brand[700]} />}
                >
                  {pendingAction === "activate"
                    ? "Activating…"
                    : "Activate manager"}
                </Menu.Item>
              )}
              {isActive && (
                <Menu.Item
                  onClick={onSuspend}
                  disabled={pendingAction === "suspend"}
                  leftSection={<PauseCircle size={16} color={gray[600]} />}
                >
                  {pendingAction === "suspend"
                    ? "Suspending…"
                    : "Suspend manager"}
                </Menu.Item>
              )}
              <Menu.Item
                onClick={onResetPassword}
                disabled={pendingAction === "reset"}
                leftSection={<Key size={16} color={gray[600]} />}
              >
                {pendingAction === "reset" ? "Resetting…" : "Reset password"}
              </Menu.Item>
              {manager.status !== "DEACTIVATED" && (
                <>
                  <Menu.Divider />
                  <Menu.Item
                    color="red"
                    onClick={onDeactivate}
                    disabled={pendingAction === "deactivate"}
                    leftSection={
                      <ShieldCross size={16} color={semantic.danger[700]} />
                    }
                  >
                    {pendingAction === "deactivate"
                      ? "Deactivating…"
                      : "Deactivate manager"}
                  </Menu.Item>
                </>
              )}
            </Menu.Dropdown>
          </Menu>
        </>
      }
    />
  );
};
