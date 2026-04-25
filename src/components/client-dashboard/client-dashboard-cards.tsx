"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Skeleton } from "@mantine/core";
import { ArrowLeft2, ArrowRight2 } from "iconsax-reactjs";
import { FirstCard, FourthCard, SecondCard, ThirdCard } from "../shared/icons";
import { useDashboardSummary } from "../../hooks/dashboard/use-dashboard-summary";
import { DashboardSummary } from "../../api/types/dashboard";

type VolumeUnit = { label: string; short: string };

// Backend returns `totalVolume` as a single aggregate; we treat it as the
// base unit (Kilograms) and derive the other two on the client. The L
// conversion is a 1:1 approximation (water density) — swap in a per
// commodity density if/when the backend enriches the payload.
const VOLUME_UNITS: VolumeUnit[] = [
  { label: "Kilograms", short: "kg" },
  { label: "Metric Tonnes", short: "MT" },
  { label: "Liters", short: "L" },
];

const convertFromKg = (kg: number, short: VolumeUnit["short"]): number => {
  switch (short) {
    case "MT":
      return kg / 1000;
    case "L":
      return kg;
    case "kg":
    default:
      return kg;
  }
};

const formatAmount = (n: number) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(n);

type CardConfig = {
  title: string;
  getValue: (s: DashboardSummary) => number;
  description: string;
  icon: React.ReactNode;
  suffix?: string;
  isVolume?: boolean;
};

const cards: CardConfig[] = [
  {
    title: "Total Volume Held",
    getValue: (s) => s.totalVolume ?? 0,
    description: "Aggregated volume across all active receipts",
    icon: <FirstCard />,
    isVolume: true,
  },
  {
    title: "Active Receipts",
    getValue: (s) => s.activeReceipts ?? 0,
    description: "Receipts currently available to act on",
    icon: <SecondCard />,
  },
  {
    title: "Total Value",
    getValue: (s) => s.totalValue ?? 0,
    description: "Estimated commodity value",
    icon: <ThirdCard />,
    suffix: "NGN",
  },
  {
    title: "Total Pledged",
    getValue: () => 0,
    description: "Collateralised against active loans",
    icon: <FourthCard />,
  },
];

export const ClientDashboardCards = () => {
  const { data, isLoading } = useDashboardSummary();
  const [unitIndex, setUnitIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const rotateUnit = (direction: 1 | -1) => {
    setIsTransitioning(true);
    window.setTimeout(() => {
      setUnitIndex(
        (prev) => (prev + direction + VOLUME_UNITS.length) % VOLUME_UNITS.length
      );
      setIsTransitioning(false);
    }, 150);
  };

  useEffect(() => {
    const id = window.setInterval(() => rotateUnit(1), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const unit = VOLUME_UNITS[unitIndex];

  const renderValue = (card: CardConfig) => {
    const raw = data ? card.getValue(data) : 0;
    if (card.isVolume) {
      return formatAmount(convertFromKg(raw, unit.short));
    }
    return formatAmount(raw);
  };

  return (
    <div className="w-full flex items-center gap-4 overflow-x-auto">
      {cards.map((card, idx) => (
        <div
          key={idx}
          className={clsx(
            "p-4 rounded-lg flex flex-col gap-2 flex-1 min-w-[200px] bg-white border border-gray-200 transition-all duration-300",
            card.isVolume && "relative group"
          )}
        >
          {card.isVolume && (
            <>
              <button
                type="button"
                onClick={() => rotateUnit(-1)}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-white hover:bg-gray-100 rounded-full cursor-pointer transition-all duration-200 shadow-md opacity-0 group-hover:opacity-100 z-50"
                aria-label="Previous unit"
              >
                <ArrowLeft2 size={16} color="#667085" />
              </button>
              <button
                type="button"
                onClick={() => rotateUnit(1)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-white hover:bg-gray-100 rounded-full cursor-pointer transition-all duration-200 shadow-md opacity-0 group-hover:opacity-100 z-50"
                aria-label="Next unit"
              >
                <ArrowRight2 size={16} color="#667085" />
              </button>
            </>
          )}

          <div className="flex items-center gap-4 justify-between">
            <div className="flex items-center gap-2">{card.icon}</div>
          </div>

          {isLoading ? (
            <>
              <Skeleton height={28} width="60%" radius="sm" />
              <Skeleton height={14} width="40%" radius="sm" mt={4} />
              <Skeleton height={10} width="70%" radius="sm" mt={4} />
            </>
          ) : (
            <>
              <h3
                className={clsx(
                  "text-2xl font-bold text-[#0E1C43] transition-opacity duration-300",
                  isTransitioning && card.isVolume
                    ? "opacity-0"
                    : "opacity-100"
                )}
              >
                {renderValue(card)}
                {card.suffix ? (
                  <span className="text-sm font-medium text-[#667085] ml-1">
                    {card.suffix}
                  </span>
                ) : null}
              </h3>
              <p className="text-sm text-[#0E1C43] font-medium">{card.title}</p>
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-medium text-[#667085]">
                  {card.description}
                </p>
                {card.isVolume && (
                  <p
                    className={clsx(
                      "text-[10px] font-medium text-[#667085] transition-opacity duration-300",
                      isTransitioning ? "opacity-0" : "opacity-100"
                    )}
                  >
                    {unit.label}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
};
