"use client";

import { Skeleton } from "@mantine/core";
import {
  Box1,
  Buildings2,
  Link1,
  Money,
  ProfileCircle,
} from "iconsax-reactjs";

import { FinancierDashboardSummary } from "../../api/types/collateral";

const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  if (n >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  return `₦${n.toLocaleString()}`;
};

type OverviewStatCardsProps = {
  summary?: FinancierDashboardSummary;
  loading?: boolean;
};

export const OverviewStatCards = ({
  summary,
  loading,
}: OverviewStatCardsProps) => {
  const stats = [
    {
      title: "Collateral Under Lien",
      value: formatNaira(summary?.exposure.totalLienedValue),
      icon: Money,
      chip: "bg-gradient-to-br from-[#7a4cff] to-[#5925DC] shadow-[0_6px_14px_-6px_rgba(122,76,255,0.6)]",
      ring: "ring-[#E0DDFF]",
      tint: "bg-[radial-gradient(130%_130%_at_100%_0%,#EDE9FE_0%,#FFFFFF_60%)]",
      titleColor: "text-[#5925DC]",
      accent: "bg-gradient-to-r from-[#7a4cff] to-[#5925DC]",
    },
    {
      title: "Active Liens",
      value: summary ? String(summary.exposure.lienCount) : "—",
      icon: Box1,
      chip: "bg-gradient-to-br from-[#F97066] to-[#D92D20] shadow-[0_6px_14px_-6px_rgba(217,45,32,0.55)]",
      ring: "ring-[#FECDCA]",
      tint: "bg-[radial-gradient(130%_130%_at_100%_0%,#FEE4E2_0%,#FFFFFF_60%)]",
      titleColor: "text-[#B42318]",
      accent: "bg-gradient-to-r from-[#F97066] to-[#D92D20]",
    },
    {
      title: "Onboarded Warehouses",
      value: summary ? String(summary.exposure.warehouseCount) : "—",
      icon: Buildings2,
      chip: "bg-gradient-to-br from-[#53B1FD] to-[#175CD3] shadow-[0_6px_14px_-6px_rgba(23,92,211,0.55)]",
      ring: "ring-[#B2DDFF]",
      tint: "bg-[radial-gradient(130%_130%_at_100%_0%,#D1E9FF_0%,#FFFFFF_60%)]",
      titleColor: "text-[#175CD3]",
      accent: "bg-gradient-to-r from-[#53B1FD] to-[#175CD3]",
    },
    {
      title: "Clients",
      value: summary ? String(summary.exposure.clientCount) : "—",
      icon: ProfileCircle,
      chip: "bg-gradient-to-br from-[#32D583] to-[#067647] shadow-[0_6px_14px_-6px_rgba(6,118,71,0.5)]",
      ring: "ring-[#ABEFC6]",
      tint: "bg-[radial-gradient(130%_130%_at_100%_0%,#DCFAE6_0%,#FFFFFF_60%)]",
      titleColor: "text-[#067647]",
      accent: "bg-gradient-to-r from-[#32D583] to-[#067647]",
    },
    {
      title: "Pending Decisions",
      value: summary
        ? String(summary.pending.pledges + summary.pending.releaseRequests)
        : "—",
      icon: Link1,
      chip: "bg-gradient-to-br from-[#FDB022] to-[#DC6803] shadow-[0_6px_14px_-6px_rgba(220,104,3,0.55)]",
      ring: "ring-[#FEDF89]",
      tint: "bg-[radial-gradient(130%_130%_at_100%_0%,#FEF0C7_0%,#FFFFFF_60%)]",
      titleColor: "text-[#B54708]",
      accent: "bg-gradient-to-r from-[#FDB022] to-[#DC6803]",
      hint: summary
        ? `${summary.pending.pledges} pledges · ${summary.pending.releaseRequests} releases`
        : undefined,
    },
  ];

  return (
    <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
      {stats.map((stat) => (
        <div
          key={stat.title}
          className={`relative overflow-hidden rounded-2xl ring-1 ring-inset ${stat.ring} shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-18px_rgba(16,24,40,0.14)] p-4 flex flex-col gap-3 ${stat.tint}`}
        >
          {/* Colored accent edge */}
          <span
            className={`absolute inset-x-0 top-0 h-1 ${stat.accent}`}
            aria-hidden
          />
          <div className="flex items-center justify-between gap-2">
            <p
              className={`text-[10px] font-bold uppercase tracking-wider ${stat.titleColor}`}
            >
              {stat.title}
            </p>
            <span
              className={`inline-flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0 ${stat.chip}`}
            >
              <stat.icon size={16} color="#fff" variant="Bold" />
            </span>
          </div>
          {loading ? (
            <Skeleton height={28} width={90} radius="sm" />
          ) : (
            <div className="flex flex-col gap-0.5">
              <h3 className="text-2xl font-bold text-[#101828] tabular-nums tracking-tight">
                {stat.value}
              </h3>
              {stat.hint ? (
                <p className="text-[11px] font-medium text-[#667085]">
                  {stat.hint}
                </p>
              ) : null}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
