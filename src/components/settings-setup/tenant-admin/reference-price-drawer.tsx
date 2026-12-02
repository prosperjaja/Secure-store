"use client";

import { useMemo } from "react";
import { Skeleton } from "@mantine/core";
import clsx from "clsx";
import { Add, Clock, Edit2, Tag2, Warning2 } from "iconsax-reactjs";

import {
  ChangeChip,
  byStartDesc,
  daysFromToday,
  formatPrice,
  priceChangePct,
  priceWithUnit,
  relativeDays,
  sameStart,
  unitLabel,
  unitName,
} from "./reference-price-parts";
import { DrawerShell } from "../../shared/collateral-ui";
import { EmptyState } from "../../shared/empty-state";
import { Button } from "../../ui/mantine/button";
import { StatusBadge } from "../../ui/status-badge";
import { gray, semantic } from "../../ui/tokens";
import {
  REFERENCE_PRICE_HISTORY_CAP,
  ReferencePrice,
  ReferencePriceItem,
} from "../../../api/types/reference-prices";
import { useReferencePriceDetail } from "../../../hooks/reference-prices/use-reference-price-detail";
import { formatDate, formatDateTime } from "../../../lib/format";

type Props = {
  /** The row that was opened; the drawer loads the rest. */
  item: ReferencePriceItem;
  onClose: () => void;
  /** Opens the set-price modal (owned by the panel, above this drawer). */
  onSetPrice: (item: ReferencePriceItem) => void;
  /** Asks to cancel a scheduled price (the panel owns the dialog). */
  onCancelScheduled: (price: ReferencePrice, commodityName: string) => void;
};

type Entry = {
  price: ReferencePrice;
  kind: "scheduled" | "current" | "past";
  /** When the next price took (or takes) over; null for the latest. */
  until: string | null;
  /** Change from the price before it, in the same unit. */
  changePct: number | null;
};

/** Every price on one line of time, latest start first. */
const buildTimeline = (
  scheduled: ReferencePrice[],
  history: ReferencePrice[],
  currentId: string | undefined,
): Entry[] => {
  const scheduledIds = new Set(scheduled.map((p) => p.id));
  const all = [...scheduled, ...history].sort(byStartDesc);
  return all.map((price, i) => {
    const before = all[i + 1];
    return {
      price,
      kind: scheduledIds.has(price.id)
        ? "scheduled"
        : price.id === currentId
          ? "current"
          : "past",
      until: i > 0 ? all[i - 1].effectiveFrom : null,
      changePct:
        before && before.unit === price.unit
          ? priceChangePct(before.pricePerUnit, price.pricePerUnit)
          : null,
    };
  });
};

const periodOf = ({ price, kind, until }: Entry) => {
  const from = formatDate(price.effectiveFrom);
  // A price set later for the same moment applies instead of this one.
  if (until && sameStart(until, price.effectiveFrom)) {
    return kind === "scheduled"
      ? `Won't apply: a price set later starts at the same time, ${from}`
      : `${from} · replaced the same day`;
  }
  if (kind === "scheduled") {
    const starts = `Starts ${from}, ${relativeDays(daysFromToday(price.effectiveFrom))}`;
    return until ? `${starts} · until ${formatDate(until)}` : starts;
  }
  if (kind === "current") {
    const since = `Since ${formatDateTime(price.effectiveFrom)}`;
    return until ? `${since} · until ${formatDate(until)}` : since;
  }
  const to = until ? formatDate(until) : null;
  if (!to) return `From ${from}`;
  return to === from ? `${from} · replaced the same day` : `${from} – ${to}`;
};

const setterOf = (price: ReferencePrice) => {
  const setOn = formatDate(price.createdAt);
  return setOn === formatDate(price.effectiveFrom)
    ? `Set by ${price.setBy.name}`
    : `Set by ${price.setBy.name} on ${setOn}`;
};

/**
 * One commodity's prices: what applies now, what's scheduled, and every
 * earlier price with who set it. Opened from a row of the panel.
 */
export const ReferencePriceDrawer = ({
  item,
  onClose,
  onSetPrice,
  onCancelScheduled,
}: Props) => {
  const detail = useReferencePriceDetail(item.commodityId);
  const data = detail.data;

  const commodity = data?.commodity ?? {
    id: item.commodityId,
    name: item.name,
    code: item.code,
    unit: item.unit,
  };
  const current = data ? data.current : item.current;
  const scheduled = useMemo(() => data?.scheduled ?? [], [data]);
  const history = useMemo(() => data?.history ?? [], [data]);

  const entries = useMemo(
    () => buildTimeline(scheduled, history, current?.id),
    [scheduled, history, current?.id],
  );
  // The soonest scheduled price is the next change.
  const next = scheduled.length
    ? [...scheduled].sort(byStartDesc)[scheduled.length - 1]
    : null;
  const previous = history.find((p) => p.id !== current?.id) ?? null;
  const changeFromPrevious =
    current && previous && previous.unit === current.unit
      ? priceChangePct(previous.pricePerUnit, current.pricePerUnit)
      : null;
  const capped =
    scheduled.length + history.length >= REFERENCE_PRICE_HISTORY_CAP;

  // The panel's modal gets the freshest price, not the row as first opened.
  const setPrice = () =>
    onSetPrice({
      commodityId: commodity.id,
      name: commodity.name,
      code: commodity.code,
      unit: commodity.unit,
      current,
    });

  return (
    <DrawerShell
      eyebrow="Reference price"
      title={commodity.name}
      subtitle={
        commodity.code
          ? `${commodity.code} · counted in ${unitName(commodity.unit)}`
          : `Counted in ${unitName(commodity.unit)}`
      }
      icon={<Tag2 size={20} color="currentColor" />}
      onClose={onClose}
      footer={
        <>
          <Button variant="default" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            onClick={setPrice}
            leftSection={
              current ? (
                <Edit2 size={16} color="currentColor" />
              ) : (
                <Add size={16} color="currentColor" />
              )
            }
          >
            {current ? "Change price" : "Set price"}
          </Button>
        </>
      }
    >
      {detail.isPending ? (
        <DrawerSkeleton />
      ) : detail.isError && !data ? (
        <section className="rounded-2xl border border-gray-200/80 bg-white shadow-xs">
          <EmptyState
            tone="error"
            title="Couldn't load this commodity's prices"
            description="Something went wrong talking to the server."
            action={
              <Button
                variant="default"
                size="sm"
                onClick={() => detail.refetch()}
                loading={detail.isFetching}
              >
                Try again
              </Button>
            }
          />
        </section>
      ) : (
        <>
          {current ? (
            <section className="relative overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 shadow-xs animate-fade-up">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-[radial-gradient(circle,var(--color-brand-100)_0%,transparent_68%)]"
              />
              <div className="relative flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-gray-600">
                    Current price
                  </span>
                  <StatusBadge tone="success" label="In effect" />
                </div>
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-3xl font-semibold leading-none tracking-tight text-gray-900 tabular-nums [overflow-wrap:anywhere]">
                    {formatPrice(current.pricePerUnit, current.currency)}
                  </span>
                  <span className="text-sm font-medium text-gray-500">
                    per {unitLabel(current.unit)}
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  Since {formatDateTime(current.effectiveFrom)} · set by{" "}
                  {current.setBy.name}
                </p>
                {changeFromPrevious !== null && previous && (
                  <p className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                    <ChangeChip pct={changeFromPrevious} />
                    on the previous{" "}
                    {formatPrice(previous.pricePerUnit, previous.currency)}
                  </p>
                )}
                {next && <NextChange price={next} />}
              </div>
            </section>
          ) : (
            <section className="relative overflow-hidden rounded-2xl border border-warning-200 bg-gradient-to-br from-warning-50 to-white p-5 animate-fade-up">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-warning-400 to-warning-600 shadow-[0_6px_16px_-6px_rgba(220,104,3,0.55)]">
                  <Warning2 size={20} color="#fff" />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-sm font-semibold text-gray-900">
                    No price yet
                  </h3>
                  <p className="text-sm text-gray-600">
                    {next
                      ? `Until ${formatDate(next.effectiveFrom)}, pledges and liens on ${commodity.name} show no value.`
                      : `Pledges and liens on ${commodity.name} show no value until it has one.`}
                  </p>
                </div>
              </div>
              {next && (
                <div className="mt-3">
                  <NextChange price={next} first />
                </div>
              )}
            </section>
          )}

          <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-xs animate-fade-up [animation-delay:70ms]">
            <header className="mb-4 flex flex-col gap-0.5">
              <h3 className="text-sm font-semibold text-gray-900">
                Price history
              </h3>
              <p className="text-sm text-gray-500">
                Earlier prices stay on record, so pledges already valued keep
                their value.
              </p>
            </header>
            {entries.length === 0 ? (
              <EmptyState
                compact
                icon={<Clock size={20} color={gray[500]} />}
                title="No prices yet"
                description={`Prices you set for ${commodity.name} show here, with who set them and when.`}
              />
            ) : (
              <ol className="flex flex-col">
                {entries.map((entry, i) => (
                  <TimelineRow
                    key={entry.price.id}
                    entry={entry}
                    last={i === entries.length - 1}
                    onCancel={() =>
                      onCancelScheduled(entry.price, commodity.name)
                    }
                  />
                ))}
              </ol>
            )}
            {capped && (
              <p className="mt-4 text-xs text-gray-500">
                Showing the latest {REFERENCE_PRICE_HISTORY_CAP} prices.
              </p>
            )}
          </section>
        </>
      )}
    </DrawerShell>
  );
};

/** "Changes to ₦480,000 per MT on 1 Oct 2026, in 7 days." */
const NextChange = ({
  price,
  first,
}: {
  price: ReferencePrice;
  first?: boolean;
}) => (
  <div className="flex items-start gap-2 rounded-lg bg-info-50 px-3 py-2 text-sm text-info-700">
    <Clock
      size={16}
      color={semantic.info[700]}
      className="mt-0.5 shrink-0"
    />
    <span className="min-w-0">
      {first ? null : "Changes to "}
      <span className="font-semibold tabular-nums">
        {priceWithUnit(price.pricePerUnit, price.unit, price.currency)}
      </span>
      {first ? " starts on " : " on "}
      {formatDate(price.effectiveFrom)},{" "}
      {relativeDays(daysFromToday(price.effectiveFrom))}.
    </span>
  </div>
);

const TimelineRow = ({
  entry,
  last,
  onCancel,
}: {
  entry: Entry;
  last: boolean;
  onCancel: () => void;
}) => {
  const { price, kind, changePct } = entry;
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {!last && (
        <span
          aria-hidden
          className="absolute -bottom-1 left-[7px] top-[19px] w-px bg-gray-200"
        />
      )}
      <span
        aria-hidden
        className={clsx(
          "relative mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2",
          kind === "current" &&
            "border-brand-600 bg-brand-600 ring-4 ring-brand-100",
          kind === "scheduled" && "border-info-500 bg-white",
          kind === "past" && "border-gray-300 bg-white",
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className={clsx(
              "text-sm font-semibold tabular-nums [overflow-wrap:anywhere]",
              kind === "past" ? "text-gray-700" : "text-gray-900",
            )}
          >
            {formatPrice(price.pricePerUnit, price.currency)}
          </span>
          <span className="text-sm text-gray-500">
            per {unitLabel(price.unit)}
          </span>
          {kind === "current" && <StatusBadge tone="success" label="Current" />}
          {kind === "scheduled" && (
            <StatusBadge tone="info" label="Scheduled" />
          )}
          {changePct !== null && <ChangeChip pct={changePct} />}
        </div>
        <p className="text-[13px] text-gray-600">{periodOf(entry)}</p>
        <p className="text-xs text-gray-500">{setterOf(price)}</p>
      </div>
      {/* Only a price that hasn't started can be taken back. */}
      {kind === "scheduled" && (
        <Button
          variant="default"
          size="xs"
          onClick={onCancel}
          aria-label={`Cancel the ${formatPrice(price.pricePerUnit, price.currency)} price from ${formatDate(price.effectiveFrom)}`}
          className="shrink-0 self-start"
        >
          Cancel
        </Button>
      )}
    </li>
  );
};

const DrawerSkeleton = () => (
  <div className="flex flex-col gap-4" aria-busy="true">
    <div className="flex flex-col gap-3 rounded-2xl border border-gray-200/80 bg-white p-5">
      <Skeleton height={12} width={110} radius="sm" />
      <Skeleton height={30} width="55%" radius="sm" />
      <Skeleton height={12} width="70%" radius="sm" />
    </div>
    <div className="flex flex-col gap-5 rounded-2xl border border-gray-200/80 bg-white p-5">
      <Skeleton height={12} width={100} radius="sm" />
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex gap-3">
          <Skeleton height={15} width={15} circle />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton height={13} width="40%" radius="sm" />
            <Skeleton height={11} width="65%" radius="sm" />
          </div>
        </div>
      ))}
    </div>
  </div>
);
