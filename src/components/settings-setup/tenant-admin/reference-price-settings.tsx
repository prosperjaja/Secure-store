"use client";

import { useState } from "react";
import { Drawer, Skeleton } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import {
  Add,
  ArrowRight2,
  Clock,
  Edit2,
  Tag2,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

import { AddCommodityModal } from "./add-commodity-modal";
import { PanelHeader } from "./panel-parts";
import {
  CancelScheduledPriceModal,
  ScheduledPriceTarget,
} from "./reference-price-cancel-modal";
import { ReferencePriceDrawer } from "./reference-price-drawer";
import { ReferencePriceModal } from "./reference-price-modal";
import {
  CommodityMark,
  daysFromToday,
  formatPrice,
  priceWithUnit,
  relativeDays,
  unitLabel,
  unpricedNudge,
} from "./reference-price-parts";
import { PillTabs } from "../../shared/collateral-ui";
import { EmptyState } from "../../shared/empty-state";
import { CountUp } from "../../ui/count-up";
import { Button } from "../../ui/mantine/button";
import { StatusBadge } from "../../ui/status-badge";
import { gray, semantic } from "../../ui/tokens";
import {
  ReferencePrice,
  ReferencePriceItem,
} from "../../../api/types/reference-prices";
import {
  referencePriceKeys,
  useReferencePrices,
} from "../../../hooks/reference-prices/use-reference-prices";
import { formatDate } from "../../../lib/format";

type Filter = "all" | "unpriced";

/**
 * Tenant admin → Settings → Reference prices (batch 2D §1). What each
 * commodity is worth per unit: pledge, lien and stock values multiply by
 * it, so a commodity without a price shows no value anywhere.
 */
export const ReferencePriceSettings = () => {
  const prices = useReferencePrices();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<Filter>("all");
  const [pricing, setPricing] = useState<ReferencePriceItem | null>(null);
  const [detailFor, setDetailFor] = useState<ReferencePriceItem | null>(null);
  // Outlives `detailFor` so the drawer keeps its content while it slides out.
  const [detailShown, setDetailShown] = useState<ReferencePriceItem | null>(
    null,
  );
  if (detailFor && detailFor !== detailShown) setDetailShown(detailFor);
  const [isAddCommodityOpen, setIsAddCommodityOpen] = useState(false);
  const [cancelTarget, setCancelTarget] =
    useState<ScheduledPriceTarget | null>(null);

  const items = prices.data?.items ?? [];
  const total = prices.data?.total ?? items.length;
  const unpriced = prices.data?.unpriced ?? 0;
  // Unpriced today, with a price already scheduled.
  const scheduledOnly = items.filter((i) => !i.current && i.next).length;
  // The filter only means something when some are priced and some aren't.
  const mixed = unpriced > 0 && unpriced < total;
  const active: Filter = mixed ? filter : "all";
  const visible =
    active === "unpriced" ? items.filter((i) => !i.current) : items;

  return (
    <div className="flex flex-col gap-6">
      <PanelHeader
        title="Reference prices"
        description="What each commodity is worth per unit. Pledge, lien and stock values are the quantity times this price."
      />

      {prices.isPending ? (
        <LoadingState />
      ) : prices.isError && !prices.data ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white">
          <EmptyState
            tone="error"
            title="Couldn't load reference prices"
            description="Something went wrong talking to the server."
            action={
              <Button
                variant="default"
                size="sm"
                onClick={() => prices.refetch()}
                loading={prices.isFetching}
              >
                Try again
              </Button>
            }
          />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white">
          <EmptyState
            icon={<Tag2 size={20} color={gray[500]} />}
            title="No commodities yet"
            description="Add a commodity, then set its price here. Until it has one, pledges and liens on it show no value."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsAddCommodityOpen(true)}
                leftSection={<Add size={16} color="currentColor" />}
              >
                Add commodity
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <Coverage
            total={total}
            unpriced={unpriced}
            scheduledOnly={scheduledOnly}
          />

          <section className="flex flex-col gap-3">
            {mixed && (
              <PillTabs
                layoutId="reference-price-filter"
                active={active}
                onChange={setFilter}
                tabs={[
                  { key: "all", label: "All", count: total },
                  { key: "unpriced", label: "No price", count: unpriced },
                ]}
              />
            )}
            <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
              {visible.map((item, i) => (
                <PriceRow
                  key={item.commodityId}
                  item={item}
                  index={i}
                  onOpen={setDetailFor}
                  onSetPrice={setPricing}
                />
              ))}
            </ul>
          </section>
        </>
      )}

      {/* The panel owns the drawer (not the app's DrawerProvider) so it can
          stay put while the set-price modal is open over it: Mantine closes
          every open modal and drawer on Escape, unless told not to. The
          drawer renders first so the modal's portal lands above it. */}
      <Drawer.Root
        opened={Boolean(detailFor)}
        onClose={() => setDetailFor(null)}
        position="right"
        size="min(520px, 100vw)"
        offset={0}
        radius={0}
        closeOnEscape={!pricing && !cancelTarget}
        transitionProps={{
          transition: "fade-left",
          duration: 150,
          timingFunction: "ease-out",
        }}
      >
        <Drawer.Overlay backgroundOpacity={0.32} color={gray[900]} blur={0} />
        <Drawer.Content
          aria-label={
            detailShown ? `${detailShown.name} price history` : undefined
          }
          className="flex h-[100dvh] w-full max-w-full !rounded-none !border-0 !shadow-[-24px_0_48px_-24px_rgba(21,26,23,0.28)]"
        >
          <Drawer.Body className="no-scrollbar flex h-full flex-1 flex-col overflow-auto bg-white p-0">
            {detailShown && (
              <ReferencePriceDrawer
                item={detailShown}
                onClose={() => setDetailFor(null)}
                onSetPrice={setPricing}
                onCancelScheduled={(price, commodityName) =>
                  setCancelTarget({ price, commodityName })
                }
              />
            )}
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>

      <ReferencePriceModal item={pricing} onClose={() => setPricing(null)} />
      <CancelScheduledPriceModal
        target={cancelTarget}
        onClose={() => setCancelTarget(null)}
      />
      <AddCommodityModal
        opened={isAddCommodityOpen}
        onClose={() => setIsAddCommodityOpen(false)}
        onCreated={() =>
          queryClient.invalidateQueries({ queryKey: referencePriceKeys.all })
        }
      />
    </div>
  );
};

/* ───────────────────────── Sub-components ───────────────────────── */

/** The nudge: how many commodities are priced, and why the rest matter. */
const Coverage = ({
  total,
  unpriced,
  scheduledOnly,
}: {
  total: number;
  unpriced: number;
  scheduledOnly: number;
}) => {
  const priced = Math.max(total - unpriced, 0);
  const pct = total > 0 ? Math.round((priced / total) * 100) : 0;
  const allPriced = unpriced === 0;

  return (
    <div
      className={clsx(
        "relative overflow-hidden rounded-2xl border p-4 sm:p-5",
        allPriced
          ? "border-brand-100 bg-gradient-to-br from-brand-50 via-white to-white"
          : "border-warning-200 bg-gradient-to-br from-warning-50 via-white to-white",
      )}
    >
      <span
        aria-hidden
        className={clsx(
          "pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full",
          allPriced
            ? "bg-[radial-gradient(circle,var(--color-brand-100)_0%,transparent_68%)]"
            : "bg-[radial-gradient(circle,var(--color-warning-100)_0%,transparent_68%)]",
        )}
      />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={clsx(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              allPriced
                ? "bg-gradient-to-br from-brand-500 to-brand-700 shadow-[0_6px_16px_-6px_rgba(23,112,90,0.55)]"
                : "bg-gradient-to-br from-warning-400 to-warning-600 shadow-[0_6px_16px_-6px_rgba(220,104,3,0.55)]",
            )}
          >
            {allPriced ? (
              <TickCircle size={20} color="#fff" />
            ) : (
              <Warning2 size={20} color="#fff" />
            )}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-sm font-semibold text-gray-900">
              {allPriced
                ? total === 1
                  ? "Your commodity has a price"
                  : `All ${total} commodities have a price`
                : unpricedNudge(unpriced)}
            </p>
            <p className="text-sm text-gray-600">
              {allPriced
                ? "Pledges, liens and stock all carry a value."
                : scheduledOnly === 0
                  ? "Set a price for each to fill in their values."
                  : scheduledOnly === unpriced
                    ? unpriced === 1
                      ? "It has a price scheduled, and gets its value when that starts."
                      : "Each has a price scheduled, and gets its value when that starts."
                    : `${scheduledOnly} of them ${scheduledOnly === 1 ? "has" : "have"} a price scheduled. Set a price for the rest.`}
            </p>
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-col gap-1.5 sm:w-52">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-medium text-gray-600">Priced</span>
            <span className="tabular-nums text-gray-600">
              <span className="text-sm font-semibold text-gray-900">
                <CountUp value={priced} />
              </span>{" "}
              of {total}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Commodities with a price"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            className="h-2 overflow-hidden rounded-full bg-gray-200/70"
          >
            <div
              className="h-full origin-left rounded-full bg-gradient-to-r from-brand-400 to-brand-600 animate-[bar-grow_0.8s_cubic-bezier(0.22,1,0.36,1)_both] motion-reduce:animate-none"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * One commodity. The name is the row's button (stretched over the row) and
 * opens the detail; the action button sits above it.
 */
const PriceRow = ({
  item,
  index,
  onOpen,
  onSetPrice,
}: {
  item: ReferencePriceItem;
  index: number;
  onOpen: (item: ReferencePriceItem) => void;
  onSetPrice: (item: ReferencePriceItem) => void;
}) => {
  const current = item.current;
  const next = item.next ?? null;
  return (
    <li
      className="group relative flex items-start gap-3 px-4 py-3.5 transition-colors animate-fade-up hover:bg-brand-25 sm:items-center sm:px-5"
      style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}
    >
      <CommodityMark name={item.name} priced={Boolean(current)} />

      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-col sm:w-[34%] sm:shrink-0">
          <button
            type="button"
            onClick={() => onOpen(item)}
            aria-label={`${item.name}: price history`}
            className="min-w-0 cursor-pointer truncate text-left text-sm font-semibold text-gray-900 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand-600/40"
          >
            {item.name}
          </button>
          {item.code && (
            <span className="truncate font-mono text-xs text-gray-500">
              {item.code}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {current ? (
            <>
              <span className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-[15px] font-semibold tabular-nums text-gray-900 [overflow-wrap:anywhere]">
                  {formatPrice(current.pricePerUnit, current.currency)}
                </span>
                <span className="text-sm text-gray-500">
                  per {unitLabel(current.unit)}
                </span>
              </span>
              <span className="text-xs text-gray-500">
                Since {formatDate(current.effectiveFrom)} · set by{" "}
                {current.setBy.name}
              </span>
              {next && <NextPrice price={next} />}
            </>
          ) : next ? (
            <>
              <StatusBadge tone="warning" label="No price yet" className="w-fit" />
              <NextPrice price={next} first />
            </>
          ) : (
            <>
              <StatusBadge tone="warning" label="No price" className="w-fit" />
              <span className="text-xs text-gray-500">
                Pledges and liens on it show no value
              </span>
            </>
          )}
        </div>

        <div className="relative z-10 shrink-0">
          <Button
            variant={current ? "default" : "primary"}
            size="xs"
            onClick={() => onSetPrice(item)}
            aria-label={`${current ? "Change price" : "Set price"} for ${item.name}`}
            leftSection={
              current ? (
                <Edit2 size={14} color="currentColor" />
              ) : (
                <Add size={14} color="currentColor" />
              )
            }
          >
            {current ? "Change price" : "Set price"}
          </Button>
        </div>
      </div>

      <ArrowRight2
        aria-hidden
        size={16}
        color={gray[400]}
        className="mt-2.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 sm:mt-0"
      />
    </li>
  );
};

/** "Changes to ₦480,000 per MT on 1 Oct, in 7 days." */
const NextPrice = ({
  price,
  first,
}: {
  price: ReferencePrice;
  first?: boolean;
}) => (
  <span className="mt-0.5 flex items-start gap-1.5 text-xs text-info-700">
    <Clock
      size={14}
      color={semantic.info[700]}
      className="mt-px shrink-0"
    />
    <span className="min-w-0">
      {first ? "" : "Changes to "}
      <span className="font-semibold tabular-nums">
        {priceWithUnit(price.pricePerUnit, price.unit, price.currency)}
      </span>
      {first ? " from " : " on "}
      {formatDate(price.effectiveFrom)},{" "}
      {relativeDays(daysFromToday(price.effectiveFrom))}
    </span>
  </span>
);

const LoadingState = () => (
  <div className="flex flex-col gap-4" aria-busy="true">
    <Skeleton height={88} radius="lg" />
    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 border-b border-gray-100 px-4 py-4 last:border-b-0 sm:px-5"
        >
          <Skeleton height={36} width={36} radius="md" />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex flex-col gap-1.5 sm:w-[34%]">
              <Skeleton height={12} width="60%" radius="sm" />
              <Skeleton height={10} width="30%" radius="sm" />
            </div>
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton height={14} width="45%" radius="sm" />
              <Skeleton height={10} width="60%" radius="sm" />
            </div>
          </div>
          <Skeleton
            height={28}
            width={104}
            radius="md"
            className="hidden sm:block"
          />
        </div>
      ))}
    </div>
  </div>
);
