"use client";

import { useRouter } from "next/navigation";
import { Skeleton } from "@mantine/core";
import { ArrowRight, Box1, Buildings2 } from "iconsax-reactjs";

import { FinancierDashboardSummary } from "../../api/types/collateral";
import { formatUnit } from "../request-withdrawal/fee-utils";

const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  if (n >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  return `₦${n.toLocaleString()}`;
};

type ExposureBreakdownProps = {
  summary?: FinancierDashboardSummary;
  loading?: boolean;
};

/** Where the exposure sits: liened value split by commodity and warehouse. */
export const ExposureBreakdown = ({
  summary,
  loading,
}: ExposureBreakdownProps) => {
  const router = useRouter();

  const commodities = summary?.byCommodity ?? [];
  const warehouses = summary?.byWarehouse ?? [];

  const maxCommodity = Math.max(
    1,
    ...commodities.map((c) => Number(c.value) || 0),
  );

  return (
    <div className="rounded-2xl ring-1 ring-[#B2DDFF]/50 bg-[radial-gradient(140%_140%_at_100%_0%,#EFF8FF_0%,#FFFFFF_45%)] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-5 flex flex-col gap-5 h-full">
      <div className="flex flex-col gap-3">
        <div className="flex items-start gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#53B1FD] to-[#175CD3] shadow-[0_6px_14px_-6px_rgba(23,92,211,0.55)] flex-shrink-0">
            <Box1 size={15} color="#fff" variant="Bold" />
          </span>
          <div className="flex flex-col">
            <h3 className="text-sm font-semibold text-[#101828]">
              Exposure by commodity
            </h3>
            <p className="text-[11px] text-[#667085]">
              What your liened collateral is worth at today&apos;s prices.
            </p>
          </div>
        </div>
        {loading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Skeleton height={10} width="55%" radius="xl" />
                <Skeleton height={6} radius="xl" />
              </div>
            ))}
          </div>
        ) : commodities.length === 0 ? (
          <p className="text-xs text-[#667085]">
            Accept a pledge to see your exposure split.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {commodities.map((c) => {
              const share = (Number(c.value) || 0) / maxCommodity;
              return (
                <div key={c.commodity} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#344054]">
                      {c.commodity}
                      <span className="font-normal text-[#98A2B3]">
                        {" "}
                        · {c.quantity} {formatUnit(c.unit)}
                      </span>
                    </span>
                    <span className="text-xs font-bold text-[#101828] tabular-nums">
                      {formatNaira(c.value)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white ring-1 ring-inset ring-gray-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#3850d9] to-[#6d2ee8] shadow-[0_0_8px_rgba(109,46,232,0.35)]"
                      style={{ width: `${Math.max(share * 100, 4)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="h-px bg-gray-100" />

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-[#101828] flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#32D583] to-[#067647] shadow-[0_6px_14px_-6px_rgba(6,118,71,0.5)]">
            <Buildings2 size={15} color="#fff" variant="Bold" />
          </span>
          By warehouse
        </h3>
        {loading ? (
          <div className="flex flex-col gap-2">
            <Skeleton height={12} radius="xl" />
            <Skeleton height={12} width="70%" radius="xl" />
          </div>
        ) : warehouses.length === 0 ? (
          <button
            type="button"
            onClick={() => router.push("/warehouse-management")}
            className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-[#D0D5DD] px-3.5 py-3 text-xs font-medium text-[#667085] hover:border-[#7a4cff] hover:text-[#5925DC] transition-colors cursor-pointer"
          >
            Onboard a warehouse to start building coverage
            <ArrowRight size={14} color="currentColor" />
          </button>
        ) : (
          <div className="flex flex-col gap-1.5">
            {warehouses.map((w) => (
              <div
                key={w.warehouseId}
                className="flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 hover:bg-[#FBFAFF] transition-colors"
              >
                <span className="text-xs font-medium text-[#344054] truncate">
                  {w.name}
                </span>
                <span className="text-xs font-bold text-[#101828] tabular-nums shrink-0">
                  {formatNaira(w.lienedValue)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
