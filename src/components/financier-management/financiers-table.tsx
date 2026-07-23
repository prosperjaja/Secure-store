"use client";

import { useState } from "react";
import { Modal, Textarea } from "@mantine/core";
import {
  Bank,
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
import {
  ActionButton,
  PILL,
  RowMenu,
  StatusPill,
  TableShell,
  cellClass,
  cellMuted,
  rowClass,
  textareaClasses,
} from "../shared/collateral-ui";
import { DocumentViewerModal } from "../shared/document-viewer-modal";
import { FinancierTeamModal } from "./financier-team-modal";
import { FinancierWarehousesModal } from "./financier-warehouses-modal";

const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

type FinanciersTableProps = {
  financiers: FinancierOrgAdminItem[];
  /** Edit / suspend / reactivate / offboard are GLOBAL_ADMIN-only. */
  canManage?: boolean;
  onEdit?: (financier: FinancierOrgAdminItem) => void;
};

export const FinanciersTable = ({
  financiers,
  canManage = false,
  onEdit,
}: FinanciersTableProps) => {
  const suspend = useSuspendFinancier();
  const reactivate = useReactivateFinancier();
  const offboard = useOffboardFinancier();
  const [teamFor, setTeamFor] = useState<FinancierOrgAdminItem | null>(null);
  const [warehousesFor, setWarehousesFor] =
    useState<FinancierOrgAdminItem | null>(null);
  const [licenseDoc, setLicenseDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [offboarding, setOffboarding] =
    useState<FinancierOrgAdminItem | null>(null);
  const [reason, setReason] = useState("");

  const confirmOffboard = () => {
    if (!offboarding || reason.trim().length < 3) return;
    offboard.mutate(
      { id: offboarding.id, reason: reason.trim() },
      {
        onSuccess: () => {
          setOffboarding(null);
          setReason("");
        },
      },
    );
  };

  return (
    <>
      <TableShell
        minWidth={860}
        headers={[
          "Institution",
          "License No.",
          "Warehouses",
          "Active Liens",
          "Created",
          "Status",
          "",
        ]}
      >
        {financiers.map((f) => {
          const active = f.status === "ACTIVE";
          const offboarded = f.status === "OFFBOARDED";
          const busy =
            suspend.isPending || reactivate.isPending || offboard.isPending;
          return (
            <tr key={f.id} className={rowClass}>
              <td className={cellClass}>
                <span className="inline-flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#EFF8FF] flex-shrink-0">
                    <Bank size={15} color="#175CD3" variant="Bold" />
                  </span>
                  <span className="font-semibold">{f.name}</span>
                </span>
              </td>
              <td className={`${cellMuted} font-mono text-xs tracking-wider`}>
                {f.licenseNumber?.trim() ? (
                  f.licenseNumber
                ) : (
                  <span className="font-sans text-[#98A2B3]">Not provided</span>
                )}
              </td>
              <td className={`${cellClass} tabular-nums`}>
                {f.warehouseCount ?? "—"}
              </td>
              <td className={`${cellClass} tabular-nums`}>
                {f.lienCount ?? "—"}
              </td>
              <td className={cellMuted}>{formatDate(f.createdAt)}</td>
              <td className="py-3.5 px-4">
                <StatusPill
                  style={
                    active
                      ? PILL.green("Active")
                      : offboarded
                        ? PILL.red("Offboarded")
                        : PILL.gray("Suspended")
                  }
                />
              </td>
              <td className="py-3.5 px-4">
                <div className="flex items-center justify-end">
                  <RowMenu
                    items={[
                      {
                        label: f.licenseDocUrl
                          ? "View license"
                          : "No license on file",
                        icon: <DocumentText size={15} color="#667085" />,
                        disabled: !f.licenseDocUrl,
                        onClick: () =>
                          f.licenseDocUrl &&
                          setLicenseDoc({
                            url: f.licenseDocUrl,
                            title: `${f.name} — License`,
                          }),
                      },
                      {
                        label: "View warehouses",
                        icon: <Buildings2 size={15} color="#667085" />,
                        onClick: () => setWarehousesFor(f),
                      },
                      {
                        label: "View team",
                        icon: <People size={15} color="#667085" />,
                        onClick: () => setTeamFor(f),
                      },
                      // Status changes belong to the platform operator.
                      ...(canManage && !offboarded
                        ? [
                            {
                              label: "Edit details",
                              icon: <Edit2 size={15} color="#667085" />,
                              onClick: () => onEdit?.(f),
                            },
                            active
                              ? {
                                  label: "Suspend financier",
                                  icon: <Slash size={15} color="#B54708" />,
                                  disabled: busy,
                                  onClick: () => suspend.mutate(f.id),
                                }
                              : {
                                  label: "Reactivate",
                                  icon: (
                                    <TickCircle size={15} color="#667085" />
                                  ),
                                  disabled: busy,
                                  onClick: () => reactivate.mutate(f.id),
                                },
                            {
                              label: "Offboard financier",
                              icon: <CloseCircle size={15} color="#D92D20" />,
                              danger: true,
                              disabled: busy,
                              onClick: () => setOffboarding(f),
                            },
                          ]
                        : []),
                    ]}
                  />
                </div>
              </td>
            </tr>
          );
        })}
      </TableShell>

      <FinancierTeamModal financier={teamFor} onClose={() => setTeamFor(null)} />
      <FinancierWarehousesModal
        financier={warehousesFor}
        onClose={() => setWarehousesFor(null)}
      />
      <DocumentViewerModal
        url={licenseDoc?.url ?? null}
        title={licenseDoc?.title ?? "Document"}
        onClose={() => setLicenseDoc(null)}
      />

      {/* Offboard — terminal, so it asks for a written reason. */}
      <Modal
        opened={Boolean(offboarding)}
        onClose={() => {
          setOffboarding(null);
          setReason("");
        }}
        centered
        radius="lg"
        size="md"
        overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
        title={
          <span className="text-base font-semibold tracking-tight text-[#101828]">
            Offboard financier
          </span>
        }
        classNames={{ header: "!pb-2", content: "!shadow-2xl" }}
      >
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-[#FDA29B] bg-[#FEF3F2] p-3.5">
            <p className="text-sm text-[#912018] leading-relaxed">
              This closes the relationship with{" "}
              <span className="font-semibold text-[#7A271A]">
                {offboarding?.name}
              </span>{" "}
              permanently. Their warehouse links are dropped and no client can
              pledge to them again.
            </p>
            <p className="text-xs text-[#B42318] mt-1.5">
              Suspend instead if you only need a reversible pause. Offboarding
              is refused while they still hold active liens.
            </p>
          </div>
          <Textarea
            label="Reason"
            withAsterisk
            placeholder="Why is this relationship being closed?"
            minRows={2}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
            classNames={textareaClasses}
          />
          <div className="flex items-center justify-end gap-3">
            <ActionButton
              variant="subtle"
              onClick={() => {
                setOffboarding(null);
                setReason("");
              }}
              disabled={offboard.isPending}
            >
              Cancel
            </ActionButton>
            <ActionButton
              variant="danger"
              onClick={confirmOffboard}
              disabled={reason.trim().length < 3 || offboard.isPending}
            >
              {offboard.isPending ? "Offboarding…" : "Offboard"}
            </ActionButton>
          </div>
        </div>
      </Modal>
    </>
  );
};
