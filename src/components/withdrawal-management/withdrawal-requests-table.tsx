"use client";

import { Checkbox, Menu } from "@mantine/core";
import {
  ArrowLeft,
  ArrowRight,
  CloseCircle,
  More,
  Eye,
  Timer1,
} from "iconsax-reactjs";
import clsx from "clsx";

import { ManagerListMeta } from "@/src/api/types/managers";
import { EmptyState } from "@/src/components/shared/empty-state";
import { Shimmer } from "@/src/components/shared/shimmer";

interface WithdrawalRequest {
  id: string;
  receiptId: string;
  name: string;
  commodity: string;
  quantity: number | string;
  netWeight: string;
  grade: number | string;
  requestDate: string;
  /**
   * ISO timestamp the withdrawal was created. Used to compute the 30-min
   * PENDING_PAYMENT TTL hint — past that the BE's availability calcs ignore
   * the row, so flagging it as stale here matches reality.
   */
  requestedAtIso?: string | null;
  status?: string;
}

interface WithdrawalRequestsTableProps {
  requests: WithdrawalRequest[];
  loading?: boolean;
  meta?: ManagerListMeta;
  page?: number;
  onPageChange?: (page: number) => void;
  onView?: (id: string) => void;
  /**
   * Cancel an unconfirmed PENDING_PAYMENT row. Only shown in the row menu
   * when status is PENDING_PAYMENT — post-confirm rows go through the TA
   * reject path because they have ledger work to release.
   */
  onCancel?: (id: string) => void;
}

const PENDING_PAYMENT_TTL_MIN = 30;

/**
 * Soft TTL hint for PENDING_PAYMENT rows. Returns null for any non-pending
 * status or when we don't have a timestamp. The BE's availability calc
 * ignores rows past the TTL, so surfacing this to the WM makes "why didn't
 * my second create see this?" answerable from the row itself.
 */
const computeTtlHint = (
  status?: string,
  requestedAtIso?: string | null
): { label: string; expired: boolean } | null => {
  if ((status ?? "").toUpperCase() !== "PENDING_PAYMENT") return null;
  if (!requestedAtIso) return null;
  const requested = new Date(requestedAtIso).getTime();
  if (Number.isNaN(requested)) return null;
  const elapsedMs = Date.now() - requested;
  const remainingMin = PENDING_PAYMENT_TTL_MIN - Math.floor(elapsedMs / 60_000);
  if (remainingMin <= 0) return { label: "Expired", expired: true };
  return { label: `Expires in ${remainingMin}m`, expired: false };
};

const GREEN = "text-[#067647] bg-[#ECFDF3] ring-[#067647]/15";
const AMBER = "text-[#B54708] bg-[#FFFAEB] ring-[#B54708]/15";
const RED = "text-[#B42318] bg-[#FEF3F2] ring-[#B42318]/15";
const PURPLE = "text-[#5925DC] bg-[#F4F3FF] ring-[#5925DC]/15";
const GREY = "text-[#475467] bg-[#F9FAFB] ring-[#475467]/15";

const styleFor = (raw?: string) => {
  const s = (raw ?? "").toUpperCase();
  if (["APPROVED", "COMPLETED", "ACTIVE", "PAID", "DISPATCHED"].includes(s))
    return GREEN;
  if (
    [
      "PENDING",
      "PENDING_APPROVAL",
      "PENDING_PAYMENT",
      "PAID_PENDING_APPROVAL",
      "AWAITING_PAYMENT",
    ].includes(s)
  )
    return AMBER;
  if (["REJECTED", "CANCELLED", "FAILED", "EXPIRED"].includes(s)) return RED;
  if (["HELD_LOAN", "LIENED", "PLEDGED"].includes(s)) return PURPLE;
  return GREY;
};

const dotFor = (raw?: string) => {
  const s = (raw ?? "").toUpperCase();
  if (["APPROVED", "COMPLETED", "ACTIVE", "PAID", "DISPATCHED"].includes(s))
    return "bg-[#12B76A]";
  if (
    [
      "PENDING",
      "PENDING_APPROVAL",
      "PENDING_PAYMENT",
      "PAID_PENDING_APPROVAL",
      "AWAITING_PAYMENT",
    ].includes(s)
  )
    return "bg-[#F79009]";
  if (["REJECTED", "CANCELLED", "FAILED", "EXPIRED"].includes(s))
    return "bg-[#F04438]";
  if (["HELD_LOAN", "LIENED", "PLEDGED"].includes(s)) return "bg-[#5925DC]";
  return "bg-[#667085]";
};

/**
 * Prefer a hand-tuned label for the new payment-gated states; otherwise
 * humanise the SCREAMING_SNAKE_CASE.
 */
const STATUS_LABEL_OVERRIDES: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID_PENDING_APPROVAL: "Paid · pending approval",
};

const prettyStatus = (raw?: string) => {
  if (!raw) return "—";
  const upper = raw.toUpperCase();
  if (STATUS_LABEL_OVERRIDES[upper]) return STATUS_LABEL_OVERRIDES[upper];
  return raw
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());
};

export const WithdrawalRequestsTable = ({
  requests,
  loading,
  meta,
  page = 1,
  onPageChange,
  onView,
  onCancel,
}: WithdrawalRequestsTableProps) => {
  const totalPages = meta?.totalPages ?? 1;
  const canPrev = page > 1;
  const canNext = totalPages ? page < totalPages : false;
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
    <div className="w-full min-w-0 bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] overflow-hidden">
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="bg-[#FAFAFB] border-b border-gray-100">
            <tr>
              <th className="px-4 py-2.5 text-left">
                <Checkbox size="xs" />
              </th>
              {[
                "Receipt ID",
                "Name",
                "Commodity",
                "Quantity",
                "Net weight (mt)",
                "Grade",
                "Request date",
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
              // 10-cell skeleton row, sweep-animated and slightly staggered
              // so the placeholder list reads as one wave instead of a
              // flat pulse. Column widths match the live cells' rhythm.
              Array.from({ length: 6 }).map((_, idx) => (
                <tr
                  key={idx}
                  className="border-b border-gray-100 last:border-0"
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  <td className="px-4 py-3">
                    <Shimmer width={16} height={16} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="70%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="85%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="60%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="50%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="55%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width={28} height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width="65%" height={12} rounded="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width={64} height={18} rounded="full" />
                  </td>
                  <td className="px-4 py-3">
                    <Shimmer width={20} height={20} rounded="md" />
                  </td>
                </tr>
              ))
            ) : requests.length === 0 ? (
              <tr>
                <td colSpan={10}>
                  <EmptyState
                    title="No withdrawal requests"
                    description="Requests from your clients will appear here."
                  />
                </td>
              </tr>
            ) : (
              requests.map((request, idx) => (
                <tr
                  key={request.id ?? idx}
                  className={clsx(
                    "border-b border-gray-100 last:border-0 transition-colors hover:!bg-[#F4F3FF]",
                    idx % 2 === 1 && "bg-[#FCFBFF]"
                  )}
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Checkbox size="xs" />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-[#101828]">
                    {request.receiptId}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-[#344054]">
                    {request.name}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467]">
                    {request.commodity}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                    {request.quantity}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                    {request.netWeight}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                    {request.grade}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467]">
                    {request.requestDate}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {request.status ? (
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={clsx(
                            "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ring-1 ring-inset",
                            styleFor(request.status)
                          )}
                        >
                          <span
                            className={clsx(
                              "w-1.5 h-1.5 rounded-full",
                              dotFor(request.status)
                            )}
                          />
                          {prettyStatus(request.status)}
                        </span>
                        {(() => {
                          // TTL hint sits under the pill for PENDING_PAYMENT
                          // rows so abandoned flows read as transient, not
                          // "stuck forever". Expired ones bias red — they're
                          // now ignored by availability calcs server-side.
                          const ttl = computeTtlHint(
                            request.status,
                            request.requestedAtIso
                          );
                          if (!ttl) return null;
                          return (
                            <span
                              className={clsx(
                                "inline-flex items-center gap-1 text-[10px] font-semibold tracking-wide",
                                ttl.expired
                                  ? "text-[#B42318]"
                                  : "text-[#B54708]"
                              )}
                            >
                              <Timer1
                                size={10}
                                color="currentColor"
                                variant="Bold"
                              />
                              {ttl.label}
                            </span>
                          );
                        })()}
                      </div>
                    ) : (
                      <span className="text-sm text-[#98A2B3]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Menu
                      shadow="lg"
                      width={196}
                      radius="md"
                      position="bottom-end"
                      withArrow
                      transitionProps={{ transition: "pop", duration: 150 }}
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
                          leftSection={<Eye size={16} color="currentColor" />}
                          onClick={() => onView?.(request.id)}
                        >
                          View details
                        </Menu.Item>
                        {/* Cancel is only safe for PENDING_PAYMENT — the BE
                            reject path on this state is no-ledger-work, so
                            we don't need admin gating. Post-confirm rows go
                            through the TA reject flow elsewhere. */}
                        {onCancel &&
                          (request.status ?? "").toUpperCase() ===
                            "PENDING_PAYMENT" && (
                            <>
                              <Menu.Divider />
                              <Menu.Item
                                leftSection={
                                  <CloseCircle
                                    size={16}
                                    color="currentColor"
                                  />
                                }
                                onClick={() => onCancel(request.id)}
                                className="!text-[#B42318] hover:!bg-[#FEF3F2] hover:!text-[#B42318]"
                              >
                                Cancel request
                              </Menu.Item>
                            </>
                          )}
                      </Menu.Dropdown>
                    </Menu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gradient-to-r from-[#FAFAFB] via-white to-[#FAFAFB]">
        <button
          onClick={() => canPrev && onPageChange?.(page - 1)}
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
                onClick={() => onPageChange?.(p)}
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
          onClick={() => canNext && onPageChange?.(page + 1)}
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
