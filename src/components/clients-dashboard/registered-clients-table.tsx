"use client";

import { Menu } from "@mantine/core";
import { More, Eye, Edit2, ArrowLeft, ArrowRight } from "iconsax-reactjs";
import clsx from "clsx";
import { useRouter } from "next/navigation";

import {
  WmClient,
  WM_CLIENT_STATUS_LABELS,
  wmClientCode,
  wmClientFullName,
  wmClientId,
  wmClientLastDeposit,
  wmClientOutstandingFee,
} from "@/src/api/types/wm";
import { ManagerListMeta } from "@/src/api/types/managers";
import { EmptyState } from "@/src/components/shared/empty-state";
import { Shimmer } from "@/src/components/shared/shimmer";

interface RegisteredClientsTableProps {
  clients: WmClient[];
  loading?: boolean;
  meta?: ManagerListMeta;
  page: number;
  onPageChange: (page: number) => void;
  onUpdate?: (client: WmClient) => void;
}

const statusStyle = (status?: string) => {
  switch ((status ?? "").toUpperCase()) {
    case "ACTIVE":
      return "text-[#067647] bg-[#ECFDF3] ring-[#067647]/15";
    case "INACTIVE":
    case "SUSPENDED":
      return "text-[#B42318] bg-[#FEF3F2] ring-[#B42318]/15";
    case "PENDING":
      return "text-[#B54708] bg-[#FFFAEB] ring-[#B54708]/15";
    default:
      return "text-[#475467] bg-[#F9FAFB] ring-[#475467]/15";
  }
};

const statusDot = (status?: string) => {
  switch ((status ?? "").toUpperCase()) {
    case "ACTIVE":
      return "bg-[#12B76A]";
    case "INACTIVE":
    case "SUSPENDED":
      return "bg-[#F04438]";
    case "PENDING":
      return "bg-[#F79009]";
    default:
      return "bg-[#667085]";
  }
};

const fmtDate = (s?: string | null) => {
  if (!s) return "—";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
};

export const RegisteredClientsTable = ({
  clients,
  loading,
  meta,
  page,
  onPageChange,
  onUpdate,
}: RegisteredClientsTableProps) => {
  const { push } = useRouter();

  const totalPages = meta?.totalPages ?? 1;
  const canPrev = page > 1;
  const canNext = totalPages ? page < totalPages : clients.length > 0;

  const pageNumbers: (number | "...")[] = (() => {
    if (!totalPages || totalPages <= 7)
      return Array.from({ length: Math.max(totalPages, 1) }, (_, i) => i + 1);
    const pages: (number | "...")[] = [1, 2, 3];
    if (page > 4) pages.push("...");
    if (page > 3 && page < totalPages - 2) pages.push(page);
    pages.push("...", totalPages - 1, totalPages);
    return Array.from(new Set(pages)) as (number | "...")[];
  })();

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] overflow-hidden">
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[860px]">
          <thead className="bg-[#FAFAFB] border-b border-gray-100">
            <tr>
              {[
                "Client ID",
                "Name",
                "Type",
                "All receipts",
                "Last deposit",
                "Outstanding fee",
                "Status",
                "Action",
              ].map((h) => (
                <th
                  key={h}
                  className="px-4 py-2.5 text-left text-[11px] font-semibold text-[#475467] uppercase tracking-wider whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white">
            {loading ? (
              // Column widths roughly match the live cells' visual rhythm
              // (id / name / type / numeric / numeric / status pill / kebab).
              // Each row's animation is offset 60ms so the sweep ripples
              // down the list rather than blinking in lock step.
              Array.from({ length: 6 }).map((_, idx) => (
                <tr
                  key={idx}
                  className="border-b border-gray-100 last:border-0"
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  <td className="px-4 py-3">
                    <Shimmer width="55%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="80%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="40%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="50%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="60%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="45%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width={64} height={18} rounded="full" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width={20} height={20} rounded="md" />
                  </td>
                </tr>
              ))
            ) : clients.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <EmptyState
                    title="No clients found"
                    description="Register a client to get started."
                  />
                </td>
              </tr>
            ) : (
              clients.map((client, idx) => {
                const receipts =
                  client.receiptsCount ?? client.totalReceipts ?? 0;
                const cid = wmClientId(client);
                return (
                  <tr
                    key={cid}
                    className={clsx(
                      "border-b border-gray-100 last:border-0 transition-colors hover:!bg-[#F4F3FF]",
                      idx % 2 === 1 && "bg-[#FCFBFF]"
                    )}
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-[#101828]">
                      {wmClientCode(client)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-[#344054]">
                      {wmClientFullName(client) || "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467] capitalize">
                      {(client.type ?? "—").toString().toLowerCase()}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                      {receipts}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467]">
                      {fmtDate(wmClientLastDeposit(client))}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                      {wmClientOutstandingFee(client)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ring-1 ring-inset ${statusStyle(
                          client.status
                        )}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${statusDot(
                            client.status
                          )}`}
                        />
                        {WM_CLIENT_STATUS_LABELS[
                          (client.status ?? "").toUpperCase()
                        ] ??
                          client.status ??
                          "Unknown"}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Menu
                        shadow="lg"
                        width={172}
                        radius="md"
                        position="bottom-end"
                        withArrow
                        transitionProps={{
                          transition: "pop",
                          duration: 150,
                        }}
                        classNames={{
                          dropdown:
                            "!p-1.5 !border !border-gray-100 !shadow-[0_16px_40px_-16px_rgba(16,24,40,0.28)]",
                          item: "!rounded-lg !text-sm !font-medium !text-[#344054] hover:!bg-[#F4F3FF] hover:!text-[#5925DC]",
                        }}
                      >
                        <Menu.Target>
                          <button
                            aria-label="Row actions"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#667085] hover:bg-[#F4F3FF] hover:text-[#5925DC] transition-colors cursor-pointer"
                          >
                            <More
                              size={18}
                              color="currentColor"
                              className="rotate-90"
                            />
                          </button>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Label className="!text-[10px] !uppercase !tracking-wider !text-[#98A2B3]">
                            Actions
                          </Menu.Label>
                          <Menu.Item
                            leftSection={
                              <Eye size={16} color="currentColor" />
                            }
                            onClick={() => push(`/clients/${cid}`)}
                          >
                            View profile
                          </Menu.Item>
                          <Menu.Item
                            leftSection={
                              <Edit2 size={16} color="currentColor" />
                            }
                            onClick={() => onUpdate?.(client)}
                          >
                            Update client
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gradient-to-r from-[#FAFAFB] via-white to-[#FAFAFB]">
        <button
          onClick={() => canPrev && onPageChange(page - 1)}
          disabled={!canPrev}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-gray-50 rounded-lg border border-gray-200 bg-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ArrowLeft size={16} color="#344054" />
          Previous
        </button>

        <div className="flex items-center gap-1.5">
          {pageNumbers.map((p, index) =>
            p === "..." ? (
              <span key={`e${index}`} className="px-2 text-[#475467]">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onPageChange(p)}
                className={clsx(
                  "w-9 h-9 rounded-lg text-sm font-semibold transition-colors cursor-pointer tabular-nums",
                  p === page
                    ? "bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] text-white shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                    : "text-[#475467] hover:bg-[#F4F3FF] hover:text-[#5925DC]"
                )}
              >
                {p}
              </button>
            )
          )}
        </div>

        <button
          onClick={() => canNext && onPageChange(page + 1)}
          disabled={!canNext}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-gray-50 rounded-lg border border-gray-200 bg-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
          <ArrowRight size={16} color="#344054" />
        </button>
      </div>
    </div>
  );
};
