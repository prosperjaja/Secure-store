"use client";

import { ReactNode, useState } from "react";
import { Modal, Textarea } from "@mantine/core";
import {
  Buildings2,
  CloseCircle,
  DocumentText,
  Edit2,
  People,
  Slash,
  TickCircle,
} from "iconsax-reactjs";

import { FinancierOrgAdminItem } from "@/src/api/types/collateral";
import {
  useOffboardFinancier,
  useReactivateFinancier,
  useSuspendFinancier,
} from "@/src/hooks/admin-financiers/use-admin-financiers";
import { formatDate } from "@/src/lib/format";
import { RowMenu } from "../shared/collateral-ui";
import { DocumentViewerModal } from "../shared/document-viewer-modal";
import { Column, DataTable, PaginationState } from "../ui/data-table";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { gray, semantic } from "../ui/tokens";
import { FinancierTeamModal } from "./financier-team-modal";
import { FinancierWarehousesModal } from "./financier-warehouses-modal";
import { ConfirmActionModal } from "../managers/confirm-action-modal";

type FinanciersTableProps = {
  financiers: FinancierOrgAdminItem[] | undefined;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  empty?: { title: string; description?: string; action?: ReactNode };
  pagination?: PaginationState;
  /** Edit / suspend / reactivate / offboard are GLOBAL_ADMIN-only. */
  canManage?: boolean;
  onEdit?: (financier: FinancierOrgAdminItem) => void;
};

export const FinanciersTable = ({
  financiers,
  loading,
  error,
  onRetry,
  empty,
  pagination,
  canManage = false,
  onEdit,
}: FinanciersTableProps) => {
  const suspend = useSuspendFinancier();
  const reactivate = useReactivateFinancier();
  const offboard = useOffboardFinancier();
  const [teamFor, setTeamFor] = useState<FinancierOrgAdminItem | null>(null);
  // Suspending pauses a bank's work, so it's confirmed first (R-34).
  const [suspending, setSuspending] = useState<FinancierOrgAdminItem | null>(
    null,
  );
  const [warehousesFor, setWarehousesFor] =
    useState<FinancierOrgAdminItem | null>(null);
  const [licenseDoc, setLicenseDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [offboarding, setOffboarding] =
    useState<FinancierOrgAdminItem | null>(null);
  const [reason, setReason] = useState("");

  const busy = suspend.isPending || reactivate.isPending || offboard.isPending;

  const closeOffboard = () => {
    setOffboarding(null);
    setReason("");
  };

  const confirmOffboard = () => {
    if (!offboarding || reason.trim().length < 3) return;
    offboard.mutate(
      { id: offboarding.id, reason: reason.trim() },
      { onSuccess: closeOffboard },
    );
  };

  const iconColor = gray[500];

  const columns: Column<FinancierOrgAdminItem>[] = [
    {
      key: "institution",
      header: "Institution",
      cell: (f) => (
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium text-gray-900">{f.name}</span>
          {f.contactEmail ? (
            <span className="truncate text-xs text-gray-500">
              {f.contactEmail}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "license",
      header: "License no.",
      hideOnMobile: true,
      cell: (f) =>
        f.licenseNumber?.trim() ? (
          <span className="font-mono text-xs text-gray-600">
            {f.licenseNumber}
          </span>
        ) : (
          <span className="text-gray-400">Not provided</span>
        ),
    },
    {
      key: "warehouses",
      header: "Warehouses",
      align: "right",
      cell: (f) => f.warehouseCount ?? "—",
    },
    {
      key: "liens",
      // Every lien still holding goods, partly released ones included.
      header: "Open liens",
      align: "right",
      cell: (f) => f.lienCount ?? "—",
    },
    {
      key: "created",
      header: "Created",
      hideOnMobile: true,
      cell: (f) => formatDate(f.createdAt),
    },
    {
      key: "status",
      header: "Status",
      cell: (f) => <StatusBadge status={f.status} />,
    },
    {
      key: "actions",
      header: (
        // `relative` keeps the absolutely-positioned sr-only label inside
        // the table's scroll box so it can't widen the page.
        <span className="relative">
          <span className="sr-only">Actions</span>
        </span>
      ),
      align: "right",
      className: "relative w-12",
      cell: (f) => {
        const active = f.status === "ACTIVE";
        const offboarded = f.status === "OFFBOARDED";
        return (
          <div className="flex justify-end">
            <RowMenu
              items={[
                {
                  label: f.licenseDocUrl ? "View license" : "No license on file",
                  icon: <DocumentText size={16} color={iconColor} />,
                  disabled: !f.licenseDocUrl,
                  onClick: () =>
                    f.licenseDocUrl &&
                    setLicenseDoc({
                      url: f.licenseDocUrl,
                      title: `${f.name} license`,
                    }),
                },
                {
                  label: "View warehouses",
                  icon: <Buildings2 size={16} color={iconColor} />,
                  onClick: () => setWarehousesFor(f),
                },
                {
                  label: "View team",
                  icon: <People size={16} color={iconColor} />,
                  onClick: () => setTeamFor(f),
                },
                // Status changes belong to the platform operator.
                ...(canManage && !offboarded
                  ? [
                      {
                        label: "Edit details",
                        icon: <Edit2 size={16} color={iconColor} />,
                        onClick: () => onEdit?.(f),
                      },
                      active
                        ? {
                            label: "Suspend financier",
                            icon: (
                              <Slash size={16} color={semantic.warning[700]} />
                            ),
                            disabled: busy,
                            onClick: () => setSuspending(f),
                          }
                        : {
                            label: "Reactivate",
                            icon: <TickCircle size={16} color={iconColor} />,
                            disabled: busy,
                            onClick: () => reactivate.mutate(f.id),
                          },
                      {
                        label: "Offboard financier",
                        icon: (
                          <CloseCircle size={16} color={semantic.danger[700]} />
                        ),
                        danger: true,
                        disabled: busy,
                        onClick: () => setOffboarding(f),
                      },
                    ]
                  : []),
              ]}
            />
          </div>
        );
      },
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={financiers}
        getRowId={(f) => f.id}
        loading={loading}
        error={error}
        onRetry={onRetry}
        empty={empty}
        minWidth={560}
        pagination={pagination}
      />

      <FinancierTeamModal financier={teamFor} onClose={() => setTeamFor(null)} />
      <ConfirmActionModal
        opened={Boolean(suspending)}
        tone="warning"
        title={`Suspend ${suspending?.name ?? "this financier"}?`}
        description="Their team can still review their work, reject pledges and decide release requests, so clients' goods aren't held up. Accepting pledges, onboarding warehouses and changing settings pause until you reactivate them."
        confirmLabel="Suspend financier"
        pendingLabel="Suspending…"
        isPending={suspend.isPending}
        onCancel={() => setSuspending(null)}
        onConfirm={() => {
          if (!suspending) return;
          suspend.mutate(suspending.id, {
            onSuccess: () => setSuspending(null),
          });
        }}
      />
      <FinancierWarehousesModal
        financier={warehousesFor}
        onClose={() => setWarehousesFor(null)}
      />
      <DocumentViewerModal
        url={licenseDoc?.url ?? null}
        title={licenseDoc?.title ?? "Document"}
        onClose={() => setLicenseDoc(null)}
      />

      {/* Offboard is terminal, so it asks for a written reason. */}
      <Modal
        opened={Boolean(offboarding)}
        onClose={offboard.isPending ? () => undefined : closeOffboard}
        centered
        radius="lg"
        size="md"
        title={
          <span className="text-base font-semibold text-gray-900">
            Offboard financier
          </span>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-500">
            This permanently closes the relationship with{" "}
            <span className="font-medium text-gray-900">
              {offboarding?.name}
            </span>
            . Their warehouse links are dropped and no client can pledge to
            them again. All of this bank&apos;s pending pledges will be
            rejected, and the clients notified. Their users are signed out
            and can&apos;t sign in again.
          </p>
          <p className="rounded-lg border border-warning-200 bg-warning-50 px-3 py-2.5 text-sm text-warning-700">
            Suspend instead if you only need a reversible pause. Offboarding is
            refused while they still hold active liens.
          </p>
          <Textarea
            label="Reason"
            withAsterisk
            placeholder="Why is this relationship being closed?"
            minRows={2}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
          />
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="default"
              onClick={closeOffboard}
              disabled={offboard.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={confirmOffboard}
              disabled={reason.trim().length < 3}
              loading={offboard.isPending}
            >
              Offboard
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};
