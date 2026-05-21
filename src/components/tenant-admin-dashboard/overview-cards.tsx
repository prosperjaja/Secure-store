"use client";

import { HoverCard, Skeleton } from "@mantine/core";
import {
  ArrowUp,
  Box1,
  BoxAdd,
  DocumentText,
  People,
} from "iconsax-reactjs";

import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { WmCommodityQty, WmUnitQty } from "../../api/types/wm";

type Tone = {
  accent: string;
  iconBg: string;
  iconColor: string;
  trendBg: string;
  trendText: string;
};

type Card = {
  title: string;
  /** Single scalar — for client / under-lien / pending withdrawal cards. */
  value?: number;
  /** Per-unit rows — for the commodity card (multi-unit aware). */
  units?: WmUnitQty[];
  delta?: number;
  unitDeltas?: WmUnitQty[];
  /** Per-commodity rows surfaced via a hover dropdown on the commodity card. */
  byCommodity?: WmCommodityQty[];
  caption: string;
  icon: typeof People;
  tone: Tone;
};

const TONES: Record<string, Tone> = {
  indigo: {
    accent:
      "bg-gradient-to-r from-[#4F46E5] via-[#7a4cff] to-[#3850d9] opacity-90",
    iconBg: "bg-[#EEF2FF]",
    iconColor: "#4F46E5",
    trendBg: "bg-[#F4F3FF]",
    trendText: "text-[#5925DC]",
  },
  rose: {
    accent:
      "bg-gradient-to-r from-[#F43F5E] via-[#FB7185] to-[#E11D48] opacity-90",
    iconBg: "bg-[#FFF1F2]",
    iconColor: "#E11D48",
    trendBg: "bg-[#FFF1F2]",
    trendText: "text-[#9F1239]",
  },
  amber: {
    accent:
      "bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#D97706] opacity-90",
    iconBg: "bg-[#FFFBEB]",
    iconColor: "#B45309",
    trendBg: "bg-[#FFFBEB]",
    trendText: "text-[#B45309]",
  },
  emerald: {
    accent:
      "bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#059669] opacity-90",
    iconBg: "bg-[#ECFDF5]",
    iconColor: "#047857",
    trendBg: "bg-[#ECFDF5]",
    trendText: "text-[#047857]",
  },
};

const prettyUnit = (u?: string): string => {
  const k = (u ?? "").toUpperCase();
  switch (k) {
    case "METRIC_TON":
      return "MT";
    case "KILOGRAM":
      return "kg";
    case "GRAM":
      return "g";
    case "LITRE":
    case "LITER":
      return "L";
    case "BAG":
      return "bags";
    case "PIECE":
    case "PIECES":
      return "pcs";
    case "METRE":
    case "METER":
      return "m";
    default:
      return u ? u.toLowerCase().replace(/_/g, " ") : "";
  }
};

const formatNumber = (n?: number) =>
  typeof n === "number" ? n.toLocaleString() : "—";

const formatDelta = (n?: number) => {
  if (typeof n !== "number" || n === 0) return undefined;
  return n > 0 ? `+${n.toLocaleString()}` : n.toLocaleString();
};

const formatUnitDeltas = (rows?: WmUnitQty[]): string | undefined => {
  const valid = (rows ?? []).filter(
    (u) => typeof u.quantity === "number" && (u.quantity as number) !== 0
  );
  if (valid.length === 0) return undefined;
  return valid
    .map(
      (u) =>
        `${(u.quantity ?? 0) >= 0 ? "+" : ""}${(
          u.quantity as number
        ).toLocaleString()} ${prettyUnit(u.unit)}`
    )
    .join(" · ");
};

export const TenantAdminOverviewCards = () => {
  const dashboard = useTenantAdminDashboard();
  const cards = dashboard.data?.cards;

  // Backwards-tolerant: prefer the per-unit breakdown; fall back to the legacy
  // single-MT card while a rollout is mid-flight.
  const commodityUnits: WmUnitQty[] =
    cards?.totalCommodity?.byUnit && cards.totalCommodity.byUnit.length > 0
      ? cards.totalCommodity.byUnit
      : typeof cards?.totalCommodityMt?.value === "number"
      ? [{ unit: "METRIC_TON", quantity: cards.totalCommodityMt.value }]
      : [];

  const commodityUnitDeltas: WmUnitQty[] | undefined =
    cards?.totalCommodity?.deltaByUnit ??
    (typeof cards?.totalCommodityMt?.deltaLast2Months === "number"
      ? [
          {
            unit: "METRIC_TON",
            quantity: cards.totalCommodityMt.deltaLast2Months,
          },
        ]
      : undefined);

  const items: Card[] = [
    {
      title: "TOTAL CLIENTS",
      value: cards?.totalClients?.value,
      delta: cards?.totalClients?.deltaLast2Months,
      caption:
        typeof cards?.totalClients?.deltaLast2Months === "number"
          ? "registered in the last 2 months"
          : "across your warehouses",
      icon: People,
      tone: TONES.rose,
    },
    {
      title: "TOTAL COMMODITY",
      units: commodityUnits,
      unitDeltas: commodityUnitDeltas,
      byCommodity: cards?.totalCommodity?.byCommodity,
      caption: commodityUnitDeltas
        ? "collected in the last 2 months"
        : "currently in storage",
      icon: Box1,
      tone: TONES.amber,
    },
    {
      title: "UNDER LIEN",
      value: cards?.underLien?.value,
      delta: cards?.underLien?.deltaLast2Months,
      caption:
        typeof cards?.underLien?.deltaLast2Months === "number"
          ? "added in the last 2 months"
          : "receipts pledged or collateralised",
      icon: BoxAdd,
      tone: TONES.indigo,
    },
    {
      title: "PENDING WITHDRAWAL",
      value: cards?.pendingWithdrawal?.value,
      delta: cards?.pendingWithdrawal?.deltaLast2Months,
      caption:
        typeof cards?.pendingWithdrawal?.deltaLast2Months === "number"
          ? "in the last 2 months"
          : "awaiting your decision",
      icon: DocumentText,
      tone: TONES.emerald,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-full">
      {items.map((card) => {
        const Icon = card.icon;
        const deltaLabel =
          card.units && card.units.length > 0
            ? formatUnitDeltas(card.unitDeltas)
            : formatDelta(card.delta);

        const cardInner = (
          <div
            className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] transition-shadow duration-200 hover:shadow-[0_2px_4px_rgba(16,24,40,0.06),0_16px_32px_-16px_rgba(16,24,40,0.16)] h-full"
          >
            <span
              aria-hidden
              className={`pointer-events-none absolute inset-x-0 top-0 h-1 ${card.tone.accent}`}
            />

            <div className="flex items-start justify-between gap-3">
              <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.14em]">
                {card.title}
              </span>
              <span
                className={`inline-flex items-center justify-center w-9 h-9 rounded-xl ${card.tone.iconBg}`}
              >
                <Icon size={18} color={card.tone.iconColor} variant="Bold" />
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-1.5 flex-wrap">
              {dashboard.isLoading ? (
                <Skeleton height={32} width={80} radius="md" />
              ) : card.units && card.units.length > 0 ? (
                card.units.map((u, idx) => (
                  <span
                    key={`${u.unit}-${idx}`}
                    className="inline-flex items-baseline gap-1"
                  >
                    {idx > 0 && (
                      <span className="text-[#D0D5DD] text-xl font-light mr-1">
                        ·
                      </span>
                    )}
                    <span className="text-3xl font-bold text-[#101828] tabular-nums tracking-tight">
                      {formatNumber(u.quantity)}
                    </span>
                    <span className="text-sm font-semibold text-[#667085]">
                      {prettyUnit(u.unit)}
                    </span>
                  </span>
                ))
              ) : (
                <span className="text-3xl font-bold text-[#101828] tabular-nums tracking-tight">
                  {formatNumber(card.value)}
                </span>
              )}
            </div>

            <div className="mt-2.5 flex items-center gap-2 flex-wrap">
              {deltaLabel && (
                <span
                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${card.tone.trendBg} ${card.tone.trendText} ring-1 ring-inset ring-current/15`}
                >
                  <ArrowUp size={10} color="currentColor" variant="Bold" />
                  {deltaLabel}
                </span>
              )}
              <span className="text-xs text-[#667085]">{card.caption}</span>
            </div>
          </div>
        );

        if ((card.byCommodity?.length ?? 0) > 0) {
          return (
            <HoverCard
              key={card.title}
              shadow="lg"
              radius="md"
              position="bottom-start"
              withinPortal
              transitionProps={{ transition: "pop", duration: 150 }}
            >
              <HoverCard.Target>
                <div className="cursor-default">{cardInner}</div>
              </HoverCard.Target>
              <HoverCard.Dropdown className="!p-4 !border !border-gray-100">
                <div className="flex flex-col gap-2 min-w-[240px] max-w-[280px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.12em]">
                      By commodity
                    </span>
                    <span className="text-[10px] font-semibold text-[#98A2B3] tabular-nums">
                      {(card.byCommodity ?? []).length}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto pr-1 -mr-1">
                    {(card.byCommodity ?? []).map((r, i) => (
                      <div
                        key={r.commodityId ?? `${r.name}-${i}`}
                        className="flex items-center justify-between gap-3 text-sm py-1"
                      >
                        <span className="text-[#475467] truncate">
                          {r.name ?? "—"}
                        </span>
                        <span className="font-semibold text-[#101828] tabular-nums whitespace-nowrap">
                          {formatNumber(r.quantity)} {prettyUnit(r.unit)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </HoverCard.Dropdown>
            </HoverCard>
          );
        }

        return <div key={card.title}>{cardInner}</div>;
      })}
    </div>
  );
};
