"use client";

import { useState } from "react";
import {
  Bank,
  Buildings2,
  DocumentText,
  People,
  Slash,
  TickCircle,
} from "iconsax-reactjs";

import { FinancierOrgAdminItem } from "@/src/api/types/collateral";
import {
  useReactivateFinancier,
  useSuspendFinancier,
} from "@/src/hooks/admin-financiers/use-admin-financiers";
import {
  PILL,
  RowMenu,
  StatusPill,
  TableShell,
  cellClass,
  cellMuted,
  rowClass,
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
};

export const FinanciersTable = ({ financiers }: FinanciersTableProps) => {
  const suspend = useSuspendFinancier();
  const reactivate = useReactivateFinancier();
  const [teamFor, setTeamFor] = useState<FinancierOrgAdminItem | null>(null);
  const [warehousesFor, setWarehousesFor] =
    useState<FinancierOrgAdminItem | null>(null);
  const [licenseDoc, setLicenseDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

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
          const busy = suspend.isPending || reactivate.isPending;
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
                {f.licenseNumber}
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
                    active ? PILL.green("Active") : PILL.gray("Suspended")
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
                      active
                        ? {
                            label: "Suspend financier",
                            icon: <Slash size={15} color="#D92D20" />,
                            danger: true,
                            disabled: busy,
                            onClick: () => suspend.mutate(f.id),
                          }
                        : {
                            label: "Reactivate",
                            icon: <TickCircle size={15} color="#667085" />,
                            disabled: busy,
                            onClick: () => reactivate.mutate(f.id),
                          },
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
    </>
  );
};
