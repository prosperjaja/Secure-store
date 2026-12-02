"use client";

import { useEffect, useMemo, useState } from "react";
import { NumberInput, Select, Skeleton, Textarea } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { TickCircle, Wallet } from "iconsax-reactjs";
import clsx from "clsx";

import { MAX_PAGE_SIZE } from "@/src/api/types/common";
import { ReceiptListItem } from "@/src/api/types/receipts";
import { SecurityErrorBody } from "@/src/api/types/security";
import { useAuth } from "@/src/contexts/auth-context";
import { useReceipts } from "@/src/hooks/receipts/use-receipts";
import { useReceiptEncumbrance } from "@/src/hooks/collateral/use-receipt-encumbrance";
import { useReceiptValuation } from "@/src/hooks/collateral/use-receipt-valuation";
import {
  useCreatePledge,
  useFinanciersForWarehouse,
} from "@/src/hooks/collateral/use-pledges";
import { routeGatedError } from "@/src/lib/security-error";
import {
  quantityInputProps,
  quantityPrecisionError,
  toQuantityString,
} from "@/src/lib/quantity";
import { formatQty, formatUnit } from "../../lib/format";
import {
  TransactionAuthGate,
  clearStaleAuth,
  TransactionAuthValue,
} from "../shared/transaction-auth-gate";
import {
  DrawerShell,
  fieldClasses,
  textareaClasses,
} from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { useDrawerDirty } from "../providers/drawer-provider";
import { brand } from "../ui/tokens";

/** One numbered section of the drawer form. */
const Step = ({
  n,
  title,
  subtitle,
  children,
}: {
  n: number;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
    <div className="flex items-start gap-3">
      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white tabular-nums">
        {n}
      </span>
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
      </div>
    </div>
    {children}
  </section>
);

const receiptMeta = (r: ReceiptListItem) =>
  [r.commodityName ?? r.commodity, r.warehouse ?? r.warehouseName]
    .filter(Boolean)
    .join(" · ");

type NewPledgeFormProps = {
  onClose: () => void;
};

/** Receipts worth offering in the picker. A pledge must come from an
 *  active, approved receipt with volume left (batch 2C:
 *  RECEIPT_NOT_PLEDGEABLE otherwise). The list already asks for only
 *  those; this stays as a safety net. */
const isPledgeCandidate = (r: ReceiptListItem) =>
  (r.status ?? "").toUpperCase() === "ACTIVE" &&
  ["", "APPROVED"].includes((r.approvalStatus ?? "").toUpperCase()) &&
  Number(r.quantityAvailable ?? 0) > 0;

/**
 * Drawer content: the client's pledge flow. Pick a receipt, pick one of the
 * financiers serving that warehouse, set the quantity, send. Valuation is
 * computed server-side from reference prices — no amount is typed here.
 */
export const NewPledgeForm = ({ onClose }: NewPledgeFormProps) => {
  const { user } = useAuth();
  const [receipt, setReceipt] = useState<ReceiptListItem | null>(null);
  // Only the receipts a pledge can be made from (R-74), searched on the
  // server: every word must match the receipt number, the commodity or the
  // warehouse, so any receipt can be found, not just the newest 100. Once
  // one is picked the box shows its number, which isn't a search.
  const [receiptSearch, setReceiptSearch] = useState("");
  const typedReceipt = receiptSearch.trim();
  const receiptQuery =
    typedReceipt === receipt?.receiptNumber ? "" : typedReceipt;
  const [debouncedReceiptQuery] = useDebouncedValue(receiptQuery, 300);
  const receiptsQuery = useReceipts({
    pledgeable: true,
    limit: MAX_PAGE_SIZE,
    ...(debouncedReceiptQuery ? { search: debouncedReceiptQuery } : {}),
  });
  const searchingReceipts =
    receiptQuery !== debouncedReceiptQuery || receiptsQuery.isPlaceholderData;
  const createPledge = useCreatePledge();

  const [financierId, setFinancierId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<string>("");
  const [note, setNote] = useState("");
  const [authValue, setAuthValue] = useState<TransactionAuthValue>({
    pin: "",
    otp: "",
  });
  const [authError, setAuthError] = useState<SecurityErrorBody | null>(null);
  // A typed quantity or note would be lost on a stray click outside.
  const askClose =
    useDrawerDirty(quantity.trim() !== "" || note.trim() !== "") ?? onClose;

  const twoFactorEnabled = Boolean(user?.twoFactorEnabled);

  const encumbranceQuery = useReceiptEncumbrance(receipt?.id ?? null);
  const encumbrance = encumbranceQuery.data?.encumbrance;
  const financiers = useFinanciersForWarehouse(receipt?.warehouseId ?? null);
  const valuationQuery = useReceiptValuation(receipt?.id ?? null);
  const pricePerUnit = Number(valuationQuery.data?.pricePerUnit ?? NaN);
  const hasPrice = Number.isFinite(pricePerUnit) && pricePerUnit > 0;

  // The picked receipt stays listed when a search doesn't return it, or
  // the field would go blank.
  const candidates = useMemo(() => {
    const found = (receiptsQuery.data?.items ?? []).filter(isPledgeCandidate);
    return receipt && !found.some((r) => r.id === receipt.id)
      ? [receipt, ...found]
      : found;
  }, [receiptsQuery.data, receipt]);

  const candidateById = useMemo(
    () => new Map(candidates.map((r) => [r.id, r])),
    [candidates],
  );

  const receiptOptions = useMemo(
    () =>
      candidates.map((r) => ({
        value: r.id,
        label: r.receiptNumber ?? r.id,
      })),
    [candidates],
  );

  /** While a search is on its way, narrow the last results by receipt
   *  number, commodity and warehouse; otherwise show the server's matches. */
  const filterReceipts = ({
    options,
    search,
  }: {
    options: unknown;
    search: string;
  }) => {
    const q = search.trim().toLowerCase();
    const opts = options as { value: string; label: string }[];
    if (!q || !searchingReceipts) return opts;
    return opts.filter((o) => {
      const r = candidateById.get(o.value);
      return [
        r?.receiptNumber,
        r?.commodityName ?? r?.commodity,
        r?.warehouse ?? r?.warehouseName,
      ]
        .filter(Boolean)
        .some((s) => String(s).toLowerCase().includes(q));
    });
  };

  // Changing receipt resets everything downstream of it.
  const selectReceipt = (id: string | null) => {
    setReceipt(id ? (candidateById.get(id) ?? null) : null);
    setFinancierId(null);
    setQuantity("");
  };

  // Auto-select when only one financier serves the warehouse.
  useEffect(() => {
    const options = financiers.data ?? [];
    if (receipt && options.length === 1 && !financierId) {
      setFinancierId(options[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipt, financiers.data]);

  // At most what this receipt itself holds; the encumbrance covers the lot.
  const lotAvailable = Number(encumbrance?.available ?? 0);
  const ownAvailable = Number(receipt?.quantityAvailable ?? receipt?.quantity ?? NaN);
  const available = Number.isFinite(ownAvailable)
    ? Math.min(lotAvailable, ownAvailable)
    : lotAvailable;
  const qty = Number(quantity);
  const overLimit = qty > available;
  const precisionError = quantityPrecisionError(quantity, encumbrance?.unit);
  const detailsReady =
    Boolean(receipt && financierId) &&
    quantity !== "" &&
    qty > 0 &&
    !overLimit &&
    !precisionError;
  const gateSatisfied =
    !twoFactorEnabled ||
    (authValue.pin.length === 4 && authValue.otp.length === 6);
  const canSubmit = detailsReady && gateSatisfied;

  const submit = () => {
    if (!receipt || !financierId || !canSubmit) return;
    setAuthError(null);
    createPledge.mutate(
      {
        receiptId: receipt.id,
        financierId,
        quantity: toQuantityString(quantity),
        note: note.trim() || undefined,
        ...(twoFactorEnabled
          ? { pin: authValue.pin, otp: authValue.otp }
          : {}),
      },
      {
        onSuccess: onClose,
        // Only PIN/OTP codes go to the gate; a pledge the receipt can't
        // take (or any other failure) is a toast (FE-2). A refusal that
        // isn't about the code leaves it usable (batch 2B §6).
        onError: (err) =>
          routeGatedError(err, {
            gateVisible: twoFactorEnabled,
            onSecurityError: (sec) => {
              setAuthError(sec);
              setAuthValue((v) => clearStaleAuth(v, sec.code));
            },
            title: "Could not send pledge",
          }),
      },
    );
  };

  return (
    <DrawerShell
      eyebrow="Collateral financing"
      title="New pledge"
      subtitle="Pledge part of a receipt's free volume to a financier. If they accept, a lien is placed until they release it."
      icon={<Wallet size={20} color="#fff" variant="Bold" />}
      onClose={askClose}
      closeDisabled={createPledge.isPending}
      footer={
        <>
          <Button
            variant="default"
            onClick={askClose}
            disabled={createPledge.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            disabled={!canSubmit}
            loading={createPledge.isPending}
          >
            Send pledge
          </Button>
        </>
      }
    >
      <Step n={1} title="Receipt" subtitle="Which receipt backs this pledge?">
        {receiptsQuery.isLoading ? (
          <Skeleton height={42} radius="md" />
        ) : candidates.length === 0 && !receiptQuery && !searchingReceipts ? (
          <p className="text-sm text-gray-500">
            You have no receipts with free volume to pledge. Once a deposit is
            recorded and its receipt issued, you can pledge it here.
          </p>
        ) : (
          <>
            <Select
              label="Receipt"
              withAsterisk
              placeholder="Search by receipt number, commodity or warehouse…"
              searchable
              searchValue={receiptSearch}
              onSearchChange={setReceiptSearch}
              clearable
              limit={30}
              nothingFoundMessage={
                searchingReceipts ? "Searching…" : "No matching receipts"
              }
              data={receiptOptions}
              filter={filterReceipts}
              value={receipt?.id ?? null}
              onChange={selectReceipt}
              renderOption={({ option }) => {
                const r = candidateById.get(option.value);
                if (!r) return option.label;
                return (
                  <div className="flex w-full items-center gap-3 py-0.5">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-gray-900 tabular-nums">
                        {r.receiptNumber}
                      </span>
                      <span className="truncate text-xs text-gray-500">
                        {receiptMeta(r)}
                      </span>
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-xs text-gray-600 tabular-nums">
                      {formatQty(r.quantityAvailable ?? 0)} {formatUnit(r.unit)} free
                    </span>
                  </div>
                );
              }}
              classNames={fieldClasses}
            />

            {receipt && (
              <div className="flex items-center gap-3 rounded-lg border border-brand-200 bg-brand-25 px-3.5 py-3">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium text-gray-900 tabular-nums">
                    {receipt.receiptNumber}
                  </span>
                  <span className="truncate text-xs text-gray-500">
                    {receiptMeta(receipt)}
                  </span>
                </span>
                <span className="shrink-0 whitespace-nowrap text-xs font-medium text-brand-800 tabular-nums">
                  {formatQty(receipt.quantityAvailable ?? 0)}{" "}
                  {formatUnit(receipt.unit)} free
                </span>
              </div>
            )}
          </>
        )}
      </Step>

      {receipt && (
        <Step
          n={2}
          title="Financier"
          subtitle={`Institutions accepting pledges at ${
            (receipt.warehouse as string | undefined) ??
            receipt.warehouseName ??
            "this warehouse"
          }.`}
        >
          {financiers.isLoading ? (
            <div className="flex flex-col gap-2">
              <Skeleton height={54} radius="md" />
            </div>
          ) : (financiers.data ?? []).length === 0 ? (
            <p className="text-sm text-gray-500">
              No financiers serve this warehouse yet. Once one is onboarded
              and approved, they&apos;ll appear here.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {(financiers.data ?? []).map((f) => {
                const isSelected = financierId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setFinancierId(f.id)}
                    className={clsx(
                      "flex items-center gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30",
                      isSelected
                        ? "border-brand-300 bg-brand-25"
                        : "border-gray-200 bg-white hover:bg-gray-50"
                    )}
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-medium text-gray-900">
                        {f.name}
                      </span>
                      <span className="text-xs text-gray-500">
                        Accepts pledges from this warehouse
                      </span>
                    </span>
                    {isSelected && (
                      <TickCircle size={18} color={brand[600]} variant="Bold" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Step>
      )}

      {receipt && financierId && (
        <Step
          n={3}
          title="Pledge details"
          subtitle="How much of the free volume are you pledging?"
        >
          {encumbranceQuery.isLoading ? (
            <Skeleton height={42} radius="md" />
          ) : encumbrance ? (
            <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between px-4 py-2.5">
                <dt className="text-sm text-gray-500">Available to pledge</dt>
                <dd className="text-sm font-semibold text-gray-900 tabular-nums">
                  {formatQty(available)} {formatUnit(encumbrance.unit)}
                </dd>
              </div>
              {hasPrice && (
                <div className="flex items-center justify-between px-4 py-2.5">
                  <dt className="text-sm text-gray-500">Market price today</dt>
                  <dd className="text-sm font-medium text-gray-900 tabular-nums">
                    ₦{pricePerUnit.toLocaleString()} /{" "}
                    {formatUnit(valuationQuery.data?.unit)}
                  </dd>
                </div>
              )}
            </dl>
          ) : null}

          <NumberInput
            label="Quantity"
            withAsterisk
            min={0}
            max={available || undefined}
            hideControls
            placeholder="0"
            value={quantity}
            onChange={(v) => setQuantity(v === "" ? "" : String(v))}
            {...quantityInputProps(encumbrance?.unit)}
            error={
              overLimit
                ? `Maximum ${formatQty(available)}`
                : (precisionError ?? undefined)
            }
            rightSection={
              <span className="pr-2 text-xs font-medium text-gray-500">
                {formatUnit(encumbrance?.unit)}
              </span>
            }
            classNames={fieldClasses}
          />

          {hasPrice && qty > 0 && !overLimit && (
            <div className="flex items-center justify-between rounded-lg border border-brand-100 bg-brand-25 px-4 py-3">
              <span className="text-sm text-brand-800">Estimated market worth</span>
              <span className="text-base font-semibold text-brand-800 tabular-nums">
                ₦{(qty * pricePerUnit).toLocaleString()}
              </span>
            </div>
          )}

          <Textarea
            label="Note (optional)"
            placeholder="Anything the financier should know…"
            minRows={2}
            value={note}
            onChange={(e) => setNote(e.currentTarget.value)}
            classNames={textareaClasses}
          />

          {twoFactorEnabled && detailsReady && (
            <TransactionAuthGate
              enabled
              mode="client-self"
              purpose="LOAN"
              resourceId={receipt?.id}
              value={authValue}
              onChange={(next) => {
                setAuthValue(next);
                if (authError) setAuthError(null);
              }}
              serverError={authError}
            />
          )}
        </Step>
      )}
    </DrawerShell>
  );
};
