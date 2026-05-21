"use client";

import { Chart2 } from "iconsax-reactjs";

import { WmDashboard } from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";

interface Props {
  data?: WmDashboard["storageDistribution"];
  loading?: boolean;
}

const BAR = [
  { grad: "from-[#3850d9] to-[#7a4cff]", dot: "#3850d9" },
  { grad: "from-[#12B76A] to-[#3CCB7F]", dot: "#12B76A" },
  { grad: "from-[#F79009] to-[#FDB022]", dot: "#F79009" },
  { grad: "from-[#06AED4] to-[#22CCEE]", dot: "#06AED4" },
  { grad: "from-[#F04438] to-[#FB6C5F]", dot: "#F04438" },
  { grad: "from-[#7A4CFF] to-[#B692FF]", dot: "#7A4CFF" },
];

const CARD =
  "relative h-full overflow-hidden bg-white rounded-2xl border border-gray-100 ring-1 ring-inset ring-black/[0.03] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_30px_-18px_rgba(16,24,40,0.16)] p-6";

const Sheen = () => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-black/[0.06] to-transparent"
  />
);

const Header = () => (
  <div className="flex items-center gap-3 mb-5">
    <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#3850d9] to-[#7a4cff] shadow-[0_8px_18px_-8px_rgba(56,80,217,0.6)] ring-1 ring-inset ring-white/30">
      <Chart2 size={18} color="#fff" variant="Bold" />
    </span>
    <div className="flex flex-col">
      <h3 className="text-sm font-semibold text-[#101828]">
        Storage distribution
      </h3>
      <p className="text-xs text-[#667085]">By commodity</p>
    </div>
  </div>
);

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

export const StorageDistribution = ({ data, loading }: Props) => {
  // Tolerate the legacy `volumeMt` field while the backend rolls out the
  // new `{ unit, quantity }` pair.
  const rows = (data ?? []).map((r) => ({
    commodity: r.commodity ?? "—",
    unit: r.unit ?? (typeof r.volumeMt === "number" ? "METRIC_TON" : ""),
    quantity: r.quantity ?? r.volumeMt ?? 0,
  }));

  // Per-unit max so bar widths are honest within a unit family (you can't
  // compare 100 MT to 20 kg on the same scale).
  const maxByUnit = new Map<string, number>();
  rows.forEach((r) => {
    const cur = maxByUnit.get(r.unit) ?? 0;
    if (r.quantity > cur) maxByUnit.set(r.unit, r.quantity);
  });

  // % only makes sense when every row shares a single unit.
  const units = new Set(rows.map((r) => r.unit));
  const singleUnit = units.size === 1 && rows.length > 0;
  const totalSameUnit = singleUnit
    ? rows.reduce((s, r) => s + r.quantity, 0)
    : 0;

  return (
    <div className={CARD}>
      <Sheen />
      <Header />

      {loading ? (
        <div className="flex flex-col gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-8 rounded-lg bg-gray-50 animate-pulse" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          compact
          title="Nothing stored yet"
          description="Commodity volumes will appear here."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((r, i) => {
            const max = Math.max(1, maxByUnit.get(r.unit) ?? 1);
            const widthPct = Math.max(4, (r.quantity / max) * 100);
            const sharePct = singleUnit
              ? Math.round((r.quantity / Math.max(1, totalSameUnit)) * 100)
              : null;
            const c = BAR[i % BAR.length];
            return (
              <div key={i} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium text-[#344054]">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: c.dot }}
                    />
                    {r.commodity}
                  </span>
                  <span className="flex items-center gap-2">
                    {sharePct !== null && (
                      <span className="text-xs text-[#98A2B3] tabular-nums">
                        {sharePct}%
                      </span>
                    )}
                    <span className="font-semibold text-[#101828] tabular-nums">
                      {r.quantity.toLocaleString()} {prettyUnit(r.unit)}
                    </span>
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F2F4F7] overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full bg-gradient-to-r ${c.grad}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
