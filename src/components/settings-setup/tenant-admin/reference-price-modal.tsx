"use client";

import { useMemo, useRef, useState } from "react";
import { Modal, NumberInput } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { AxiosError } from "axios";
import clsx from "clsx";
import { ArrowRight, Calendar, InfoCircle } from "iconsax-reactjs";

import { ModalFooter, ModalHeader, numberInputClassNames } from "./panel-parts";
import {
  ChangeChip,
  byStartDesc,
  formatDay,
  formatPct,
  formatPrice,
  parseTypedDay,
  priceChangePct,
  priceWithUnit,
  todayIso,
  unitLabel,
  unitName,
  utcDay,
} from "./reference-price-parts";
import { Notice } from "../../shared/collateral-ui";
import { Button } from "../../ui/mantine/button";
import { gray, semantic } from "../../ui/tokens";
import { API_ERR } from "../../../api/types/common";
import {
  MeasurementUnit,
  REFERENCE_PRICE_CURRENCY,
  REFERENCE_PRICE_LIMITS,
  ReferencePriceItem,
  SetReferencePricePayload,
} from "../../../api/types/reference-prices";
import { useCancelReferencePrice } from "../../../hooks/reference-prices/use-cancel-reference-price";
import { useReferencePriceDetail } from "../../../hooks/reference-prices/use-reference-price-detail";
import { useSetReferencePrice } from "../../../hooks/reference-prices/use-set-reference-price";
import { ErrorBody, messageForCode, titleForCode } from "../../../lib/error-copy";
import { formatDate } from "../../../lib/format";
import { errorCode, notifySuccess } from "../../../lib/notifications";
import { NumberInputValue, parseNumberInput } from "../../../lib/number-input";

type Props = {
  /** The commodity to price. Null closes the modal. */
  item: ReferencePriceItem | null;
  onClose: () => void;
};

/** A change this big is more often a slip (wrong unit, extra zero). */
const BIG_CHANGE_PCT = 50;

const hasAtMostTwoDecimals = (n: number) => /^\d+(\.\d{1,2})?$/.test(String(n));

/**
 * Set or change one commodity's reference price. The unit is the
 * commodity's own and the currency is naira; the start date is optional.
 * A new price adds a row, so earlier prices (and the pledges valued with
 * them) are untouched.
 */
export const ReferencePriceModal = ({ item, onClose }: Props) => {
  const setPrice = useSetReferencePrice();
  const cancelPrice = useCancelReferencePrice();
  const isPending = setPrice.isPending;

  // `shown` outlives `item` so the content doesn't blank out while the
  // modal fades; each new `item` starts a fresh form.
  const [openedFor, setOpenedFor] = useState<ReferencePriceItem | null>(null);
  const [shown, setShown] = useState<ReferencePriceItem | null>(null);
  const [price, setPriceInput] = useState<NumberInputValue>("");
  const [priceBlurred, setPriceBlurred] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [unit, setUnit] = useState("");
  const [unitError, setUnitError] = useState<{
    title: string;
    message: string;
  } | null>(null);
  // PRICE_DATE_IN_PAST: the day passed while the form was open.
  const [serverDayError, setServerDayError] = useState<string | null>(null);
  const priceRef = useRef<HTMLInputElement>(null);

  if (item !== openedFor) {
    setOpenedFor(item);
    if (item) {
      setShown(item);
      setPriceInput("");
      setPriceBlurred(false);
      setDay(null);
      setTouched(false);
      setUnit(item.unit);
      setUnitError(null);
      setServerDayError(null);
    }
  }

  // Fresh current price, plus the scheduled ones this price sits among.
  const detail = useReferencePriceDetail(shown?.commodityId, {
    enabled: Boolean(item),
  });
  const current = detail.data ? detail.data.current : (shown?.current ?? null);
  const scheduled = useMemo(
    () => [...(detail.data?.scheduled ?? [])].sort(byStartDesc).reverse(),
    [detail.data],
  );

  const today = todayIso();
  const amount = parseNumberInput(price);
  // Today means now: the backend reads a date as UTC midnight, which has
  // passed, so only later days are sent.
  const startDay = day && day > today ? day : null;
  const u = unitLabel(unit);

  const sameAsCurrent =
    !startDay &&
    current !== null &&
    amount !== null &&
    Number(current.pricePerUnit) === amount &&
    current.unit === unit;

  // Prices already scheduled for the picked day. Saving replaces them: of
  // two prices with the same start the one set later applies, and the old
  // one is cancelled so the history shows what really applied.
  const clashes = startDay
    ? scheduled.filter((p) => utcDay(p.effectiveFrom) === startDay)
    : [];
  // The one that would apply now: set last.
  const clash = clashes.length ? clashes[clashes.length - 1] : undefined;
  const sameAsClash =
    clash !== undefined &&
    amount !== null &&
    Number(clash.pricePerUnit) === amount &&
    clash.unit === unit;

  const priceError =
    amount === null
      ? "Enter a price."
      : amount <= 0
        ? "Enter a price above zero."
        : amount > REFERENCE_PRICE_LIMITS.maxPrice
          ? `Enter ${formatPrice(REFERENCE_PRICE_LIMITS.maxPrice)} or less.`
          : !hasAtMostTwoDecimals(amount)
            ? "Use at most 2 decimal places."
            : sameAsCurrent
              ? "That's already the current price."
              : sameAsClash
                ? `That price is already scheduled for ${formatDay(startDay as string)}.`
                : null;

  const dayError =
    day && day < today ? "Pick today or a later date." : serverDayError;

  const isValid = !priceError && !dayError;

  // The next scheduled price after this one starts takes over from it.
  const takesOver = scheduled.find((p) =>
    startDay ? utcDay(p.effectiveFrom) > startDay : true,
  );

  // What this price replaces: the one scheduled for the same day, else the
  // latest scheduled one starting before it, else the current one.
  const replacedScheduled = startDay
    ? (clash ??
      [...scheduled].reverse().find((p) => utcDay(p.effectiveFrom) < startDay))
    : undefined;
  const replaced = replacedScheduled ?? current;

  const pct =
    replaced && replaced.unit === unit && amount !== null && !priceError
      ? priceChangePct(replaced.pricePerUnit, amount)
      : null;
  const bigChange = pct !== null && Math.abs(pct) >= BIG_CHANGE_PCT;

  const handleClose = () => {
    if (isPending) return;
    onClose();
  };

  const handleSubmit = () => {
    setTouched(true);
    if (!shown || !isValid || amount === null) return;
    setUnitError(null);

    const payload: SetReferencePricePayload = {
      commodityId: shown.commodityId,
      pricePerUnit: amount,
      unit: unit as MeasurementUnit,
      currency: REFERENCE_PRICE_CURRENCY,
      ...(startDay ? { effectiveFrom: startDay } : {}),
    };

    const replacing = clashes;
    setPrice.mutate(payload, {
      onSuccess: () => {
        const priced = priceWithUnit(amount, unit);
        // The new price applies already; cancelling the one it replaced
        // keeps the history true. A failure there says so in its own toast.
        replacing.forEach((p) => cancelPrice.mutate(p.id));
        if (startDay && clash) {
          notifySuccess(
            `${shown.name} will be ${priced} from ${formatDay(startDay)}, instead of ${formatPrice(clash.pricePerUnit, clash.currency)}.`,
            "Scheduled price replaced",
          );
        } else if (startDay) {
          notifySuccess(
            `${shown.name} will be ${priced} from ${formatDay(startDay)}.${
              current ? "" : " Until then it has no price."
            }`,
            "Price scheduled",
          );
        } else {
          notifySuccess(`${shown.name} is now ${priced}.`, "Price saved");
        }
        onClose();
      },
      onError: (error) => {
        const code = errorCode(error);
        if (code === API_ERR.PRICE_DATE_IN_PAST) {
          setServerDayError(
            messageForCode(code) ?? "Pick today or a later date.",
          );
          return;
        }
        if (code !== API_ERR.PRICE_UNIT_MISMATCH) return;
        const body = ((error as AxiosError).response?.data ?? {}) as ErrorBody;
        // A price typed per the old unit is wrong per the new one (per MT
        // vs per kg is 1,000×), so switch the unit and ask for it afresh.
        if (typeof body.expectedUnit === "string") {
          setUnit(body.expectedUnit);
          setPriceInput("");
          setPriceBlurred(false);
          setTouched(false);
          requestAnimationFrame(() => priceRef.current?.focus());
        }
        setUnitError({
          title: titleForCode(code) ?? "Use the commodity's unit",
          message: messageForCode(code, body) ?? "",
        });
      },
    });
  };

  const showPriceError = touched || priceBlurred;

  return (
    <Modal
      opened={Boolean(item)}
      onClose={handleClose}
      withCloseButton={false}
      centered
      size="lg"
      radius="lg"
      padding={0}
      closeOnClickOutside={!isPending}
      closeOnEscape={!isPending}
    >
      {shown && (
        <>
          <ModalHeader
            title={
              current
                ? `Change the price of ${shown.name}`
                : `Set a price for ${shown.name}`
            }
            description={`${shown.name} is counted in ${unitName(unit)}, so its price is per ${u}.`}
            onClose={handleClose}
            closeDisabled={isPending}
          />

          <div className="flex flex-col gap-5 px-5 py-5 sm:px-6">
            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <NumberInput
                label={`Price per ${u}`}
                withAsterisk
                description="In naira, up to 2 decimal places."
                placeholder="0.00"
                value={price}
                onChange={(v) => setPriceInput(v)}
                onBlur={() => setPriceBlurred(true)}
                error={showPriceError ? (priceError ?? undefined) : undefined}
                min={0}
                max={REFERENCE_PRICE_LIMITS.maxPrice}
                decimalScale={REFERENCE_PRICE_LIMITS.maxDecimals}
                allowNegative={false}
                thousandSeparator=","
                hideControls
                inputMode="decimal"
                leftSection={
                  <span className="text-sm font-medium text-gray-500">₦</span>
                }
                leftSectionPointerEvents="none"
                rightSection={
                  <span className="whitespace-nowrap pr-3 text-xs font-medium text-gray-500">
                    per {u}
                  </span>
                }
                rightSectionWidth={u.length > 3 ? 76 : 64}
                rightSectionPointerEvents="none"
                classNames={numberInputClassNames}
                ref={priceRef}
                data-autofocus
              />
              <DateInput
                label="Effective from"
                description="Leave blank to apply it now."
                placeholder="Now"
                value={day}
                onChange={(v) => {
                  setDay(v);
                  setServerDayError(null);
                }}
                error={dayError ?? undefined}
                minDate={today}
                valueFormat="DD/MM/YYYY"
                dateParser={parseTypedDay}
                clearable
                firstDayOfWeek={1}
                leftSection={<Calendar size={16} color={gray[500]} />}
                leftSectionPointerEvents="none"
                popoverProps={{
                  withinPortal: true,
                  shadow: "md",
                  radius: "md",
                  position: "bottom-start",
                }}
              />
            </div>

            {unitError && (
              <Notice tone="danger" title={unitError.title}>
                {unitError.message} The form now uses {u}.
              </Notice>
            )}

            {clash && startDay && (
              <Notice
                tone="warning"
                icon={<InfoCircle size={16} color={semantic.warning[700]} />}
              >
                {priceWithUnit(clash.pricePerUnit, clash.unit, clash.currency)}{" "}
                is already scheduled for {formatDay(startDay)}. Saving replaces
                it, and that price is cancelled.
              </Notice>
            )}

            {takesOver && (
              <Notice
                tone="info"
                icon={<InfoCircle size={16} color={semantic.info[700]} />}
              >
                {priceWithUnit(
                  takesOver.pricePerUnit,
                  takesOver.unit,
                  takesOver.currency,
                )}{" "}
                is set to start on {formatDate(takesOver.effectiveFrom)}, and
                will replace this price then.
              </Notice>
            )}

            <Comparison
              current={
                replaced
                  ? {
                      label: replacedScheduled ? "Scheduled" : "Current",
                      value: formatPrice(
                        replaced.pricePerUnit,
                        replaced.currency,
                      ),
                      unit: unitLabel(replaced.unit),
                      since: `${replacedScheduled ? "From" : "Since"} ${formatDate(replaced.effectiveFrom)}`,
                    }
                  : null
              }
              next={amount !== null && !priceError ? formatPrice(amount) : null}
              unit={u}
              starts={startDay ? `from ${formatDay(startDay)}` : "from now"}
              pct={pct}
            />

            {bigChange && pct !== null && (
              <p className="-mt-2 flex items-start gap-2 text-[13px] text-warning-700">
                <InfoCircle
                  size={16}
                  color={semantic.warning[700]}
                  className="mt-px shrink-0"
                />
                <span>
                  That&apos;s {formatPct(pct, false)}{" "}
                  {pct > 0 ? "higher" : "lower"} than the price it replaces.
                  Check it&apos;s the price per {u}.
                </span>
              </p>
            )}

            <p className="flex items-start gap-2 text-[13px] text-gray-500">
              <InfoCircle
                size={16}
                color={gray[400]}
                className="mt-px shrink-0"
              />
              <span>
                Earlier prices stay on record, so pledges already valued keep
                their value. Lien and stock values use the new price once it
                starts.
              </span>
            </p>
          </div>

          {/* Pinned, so the actions stay in reach when a phone scrolls. */}
          <div className="sticky bottom-0 z-10 bg-white">
            <ModalFooter>
              <Button
                variant="default"
                onClick={handleClose}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleSubmit}
                loading={isPending}
                disabled={touched && !isValid}
              >
                {startDay
                  ? clash
                    ? "Replace scheduled price"
                    : "Schedule price"
                  : "Save price"}
              </Button>
            </ModalFooter>
          </div>
        </>
      )}
    </Modal>
  );
};

/** What the new price replaces → the new price. */
const Comparison = ({
  current,
  next,
  unit,
  starts,
  pct,
}: {
  current: { label: string; value: string; unit: string; since: string } | null;
  next: string | null;
  unit: string;
  starts: string;
  pct: number | null;
}) => (
  <div
    className={clsx(
      "grid items-stretch gap-1.5 rounded-xl border border-gray-200 bg-gray-50 p-1.5 sm:gap-2 sm:p-2",
      current ? "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]" : "grid-cols-1",
    )}
  >
    {current && (
      <>
        <div className="flex min-w-0 flex-col gap-1 rounded-lg px-2.5 py-2.5 sm:px-3">
          <span className="text-xs font-medium text-gray-500">
            {current.label}
          </span>
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-base font-semibold tabular-nums text-gray-700 [overflow-wrap:anywhere]">
              {current.value}
            </span>
            <span className="text-xs text-gray-500">per {current.unit}</span>
          </span>
          <span className="text-xs text-gray-500">{current.since}</span>
        </div>
        <span
          aria-hidden
          className="flex items-center justify-center text-gray-400"
        >
          <ArrowRight size={16} color={gray[400]} />
        </span>
      </>
    )}
    <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-white px-2.5 py-2.5 shadow-xs ring-1 ring-gray-200/80 sm:px-3">
      <span className="text-xs font-medium text-brand-700">
        {current ? "New" : "First price"} · {starts}
      </span>
      <span className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
        <span
          className={clsx(
            "text-base font-semibold tabular-nums [overflow-wrap:anywhere]",
            next ? "text-gray-900" : "text-gray-400",
          )}
        >
          {next ?? "₦—"}
        </span>
        <span className="text-xs text-gray-500">per {unit}</span>
        {pct !== null && <ChangeChip pct={pct} />}
      </span>
    </div>
  </div>
);
