"use client";

import { motion } from "framer-motion";
import {
  Add,
  Box1,
  Calendar,
  DocumentText,
  Element4,
  People,
} from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { formatGreeting } from "../../lib/greeting";
import { useAuth } from "../../contexts/auth-context";

const formatDateLong = (date = new Date()): string =>
  date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

/** Map the BE's UPPER_SNAKE_CASE units onto short display suffixes. */
const prettyUnit = (u?: string | null): string => {
  if (!u) return "";
  const map: Record<string, string> = {
    METRIC_TON: "MT",
    BAG: "bags",
    KILOGRAM: "kg",
  };
  return map[u] ?? u.toLowerCase();
};

interface Props {
  onAddNewManager: () => void;
}

/**
 * Redesigned TA hero — keeps the gradient backdrop the previous version
 * established, but packs three at-a-glance KPIs directly into the banner
 * instead of leaving them to the body cards. Reduces "blank gradient
 * space" and surfaces the most-asked numbers (clients / commodity /
 * pending approvals) without the user scrolling.
 *
 * The KPI tiles are ghost-on-gradient (`bg-white/10` + `border-white/20`
 * backdrop blur), so they read against the dark backdrop without breaking
 * the brand palette.
 */
export const TenantAdminHero = ({ onAddNewManager }: Props) => {
  const { user } = useAuth();
  const dashboard = useTenantAdminDashboard();
  const cards = dashboard.data?.cards;
  const isLoading = dashboard.isLoading;

  const today = new Date();
  const greeting = formatGreeting(user?.firstName, today);

  // Pull the top-three KPI values.
  const totalClients = cards?.totalClients?.value;
  const pendingWithdrawal = cards?.pendingWithdrawal?.value;

  // Commodity KPI — the BE has stopped conflating mixed units into a
  // single MT number ("100 MT + 20 kg" is unit-meaningless), so the
  // legacy `totalCommodityMt.value` is usually null/0 now. The honest
  // shape is `totalCommodity.byUnit: [{unit, quantity}, ...]`. We pick
  // METRIC_TON when present (the dominant unit on most tenants),
  // otherwise the largest entry, and surface its unit alongside the
  // value so the chip never reads a bare "0".
  const commodityUnits = cards?.totalCommodity?.byUnit ?? [];
  const commodityKpi = (() => {
    if (commodityUnits.length === 0) {
      const legacy = cards?.totalCommodityMt?.value;
      return typeof legacy === "number" && legacy > 0
        ? { value: legacy, unit: "MT" }
        : null;
    }
    const mt = commodityUnits.find((u) => u.unit === "METRIC_TON");
    const pick =
      mt ??
      [...commodityUnits].sort(
        (a, b) => (b.quantity ?? 0) - (a.quantity ?? 0)
      )[0];
    return {
      value: pick?.quantity ?? 0,
      unit: prettyUnit(pick?.unit),
    };
  })();

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-2xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
      style={{
        backgroundImage:
          "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
      }}
    >
      <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-[#3850d9]/25 blur-3xl" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        {/* Left: greeting + meta */}
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur shrink-0">
            <Element4 size={20} color="#fff" variant="Bold" />
          </span>
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
              </span>
              Tenant overview
            </span>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              {greeting}
            </h1>
            <p className="text-xs text-white/75 inline-flex items-center gap-1.5">
              <Calendar size={12} color="#fff" />
              {formatDateLong(today)}
            </p>
          </div>
        </div>

        {/* Right: KPI chips + Add Manager CTA */}
        <div className="flex flex-col gap-3 items-stretch lg:items-end">
          <div className="grid grid-cols-3 gap-2 min-w-[420px]">
            <HeroKpi
              label="Clients"
              value={totalClients}
              icon={<People size={12} color="#fff" variant="Bold" />}
              loading={isLoading}
            />
            <HeroKpi
              label="Commodity"
              value={commodityKpi?.value}
              suffix={commodityKpi?.unit}
              icon={<Box1 size={12} color="#fff" variant="Bold" />}
              loading={isLoading}
              // When multiple units are in play, hint at the breakdown so
              // the user knows "82 MT" isn't the full picture.
              footnote={
                commodityUnits.length > 1
                  ? `+${commodityUnits.length - 1} other unit${
                      commodityUnits.length - 1 === 1 ? "" : "s"
                    }`
                  : undefined
              }
            />
            <HeroKpi
              label="Pending withdrawals"
              value={pendingWithdrawal}
              icon={<DocumentText size={12} color="#fff" variant="Bold" />}
              loading={isLoading}
              accent={
                typeof pendingWithdrawal === "number" && pendingWithdrawal > 0
                  ? "warn"
                  : "default"
              }
            />
          </div>
          <Button
            onClick={onAddNewManager}
            leftSection={<Add size={16} color="#3850d9" />}
            classNames={{
              root: "!bg-white hover:!bg-white/95 !rounded-lg !h-10 !px-4 !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] self-stretch lg:self-end",
              label: "!text-[#3850d9] !font-semibold",
            }}
          >
            Add new manager
          </Button>
        </div>
      </div>
    </motion.section>
  );
};

const HeroKpi = ({
  label,
  value,
  suffix,
  icon,
  loading,
  accent = "default",
  footnote,
}: {
  label: string;
  value?: number;
  suffix?: string;
  icon: React.ReactNode;
  loading?: boolean;
  accent?: "default" | "warn";
  footnote?: string;
}) => {
  const display =
    typeof value === "number"
      ? value.toLocaleString()
      : loading
      ? "—"
      : "0";
  return (
    <div
      className={`relative overflow-hidden rounded-xl border backdrop-blur px-3 py-2 flex flex-col gap-0.5 ${
        accent === "warn"
          ? "bg-amber-300/15 border-amber-200/30"
          : "bg-white/10 border-white/20"
      }`}
    >
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white/70 truncate">
        {icon}
        {label}
      </span>
      <span
        className={`text-lg font-bold tracking-tight tabular-nums leading-none ${
          loading ? "animate-pulse text-white/40" : "text-white"
        }`}
      >
        {display}
        {suffix && (
          <span className="text-[10px] font-semibold text-white/60 ml-1">
            {suffix}
          </span>
        )}
      </span>
      {footnote && (
        <span className="text-[9px] font-semibold text-white/55 truncate">
          {footnote}
        </span>
      )}
    </div>
  );
};
