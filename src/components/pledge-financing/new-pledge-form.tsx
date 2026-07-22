"use client";

import { useEffect, useMemo, useState } from "react";
import { NumberInput, Select, Skeleton, Textarea } from "@mantine/core";
import { Bank, ReceiptItem, TickCircle, Wallet } from "iconsax-reactjs";
import clsx from "clsx";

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
import { extractSecurityError } from "@/src/lib/security-error";
import { notifyError } from "@/src/lib/notifications";
import { formatUnit } from "../request-withdrawal/fee-utils";
import {
  TransactionAuthGate,
  TransactionAuthValue,
} from "../shared/transaction-auth-gate";
import {
  ActionButton,
  DrawerShell,
  SectionCard,
  fieldClasses,
  textareaClasses,
} from "../shared/collateral-ui";

type NewPledgeFormProps = {
  onClose: () => void;
};

const DEAD_STATUSES = new Set(["WITHDRAWN", "CANCELLED", "EXPIRED", "TRADED"]);

/** Receipts worth offering in the picker: alive and with volume left. */
const isPledgeCandidate = (r: ReceiptListItem) =>
  !DEAD_STATUSES.has((r.status ?? "").toUpperCase()) &&
  Number(r.quantityAvailable ?? 0) > 0;

/**
 * Drawer content: the client's pledge flow. Pick a receipt, pick one of the
 * financiers serving that warehouse, set the quantity, send. Valuation is
 * computed server-side from reference prices — no amount is typed here.
 */
export const NewPledgeForm = ({ onClose }: NewPledgeFormProps) => {
  const { user } = useAuth();
  const receiptsQuery = useReceipts({ limit: 100 });
  const createPledge = useCreatePledge();

  const [receipt, setReceipt] = useState<ReceiptListItem | null>(null);
  const [financierId, setFinancierId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<string>("");
  const [note, setNote] = useState("");
  const [authValue, setAuthValue] = useState<TransactionAuthValue>({
    pin: "",
    otp: "",
  });
  const [authError, setAuthError] = useState<SecurityErrorBody | null>(null);

  const twoFactorEnabled = Boolean(user?.twoFactorEnabled);

  const encumbranceQuery = useReceiptEncumbrance(receipt?.id ?? null);
  const encumbrance = encumbranceQuery.data?.encumbrance;
  const financiers = useFinanciersForWarehouse(receipt?.warehouseId ?? null);
  const valuationQuery = useReceiptValuation(receipt?.id ?? null);
  const pricePerUnit = Number(valuationQuery.data?.pricePerUnit ?? NaN);
  const hasPrice = Number.isFinite(pricePerUnit) && pricePerUnit > 0;

  const candidates = useMemo(
    () => (receiptsQuery.data?.items ?? []).filter(isPledgeCandidate),
    [receiptsQuery.data],
  );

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

  /** Search across receipt number, commodity and warehouse — not just the
   *  visible label — so 200+ receipts stay findable. */
  const filterReceipts = ({
    options,
    search,
  }: {
    options: unknown;
    search: string;
  }) => {
    const q = search.trim().toLowerCase();
    const opts = options as { value: string; label: string }[];
    if (!q) return opts;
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

  const available = Number(encumbrance?.available ?? 0);
  const qty = Number(quantity);
  const overLimit = qty > available;
  const detailsReady =
    Boolean(receipt && financierId) && quantity !== "" && qty > 0 && !overLimit;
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
        quantity: String(quantity),
        note: note.trim() || undefined,
        ...(twoFactorEnabled
          ? { pin: authValue.pin, otp: authValue.otp }
          : {}),
      },
      {
        onSuccess: onClose,
        onError: (err) => {
          const sec = extractSecurityError(err);
          if (sec) setAuthError(sec);
          else notifyError(err, "Could not send pledge");
        },
      },
    );
  };

  return (
    <DrawerShell
      eyebrow="Collateral financing"
      title="New pledge"
      subtitle="Pledge part of a receipt's free volume to a financier. If they accept, a lien is placed until they release it."
      icon={<Wallet size={20} color="#fff" variant="Bold" />}
      onClose={onClose}
      closeDisabled={createPledge.isPending}
      footer={
        <>
          <ActionButton
            variant="subtle"
            onClick={onClose}
            disabled={createPledge.isPending}
          >
            Cancel
          </ActionButton>
          <ActionButton
            variant="primary"
            onClick={submit}
            disabled={!canSubmit || createPledge.isPending}
          >
            {createPledge.isPending ? "Sending…" : "Send Pledge"}
          </ActionButton>
        </>
      }
    >
      {/* 1 — Receipt */}
      <SectionCard
        icon={<ReceiptItem size={16} color="currentColor" variant="Bold" />}
        iconColor="#5925DC"
        iconBg="bg-[#F4F3FF]"
        tint="bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]"
        ring="ring-[#E0DDFF]/60"
        title="Receipt"
        subtitle="Which receipt is backing this pledge?"
      >
        {receiptsQuery.isLoading ? (
          <Skeleton height={42} radius="md" />
        ) : candidates.length === 0 ? (
          <p className="text-sm text-[#667085]">
            No pledgeable receipts — deposit commodities first; once a receipt
            is issued you can pledge it here.
          </p>
        ) : (
          <>
            <Select
              label="Receipt"
              withAsterisk
              placeholder={`Search ${candidates.length} receipt${candidates.length === 1 ? "" : "s"} by number, commodity or warehouse…`}
              searchable
              clearable
              limit={30}
              nothingFoundMessage="No matching receipts"
              data={receiptOptions}
              filter={filterReceipts}
              value={receipt?.id ?? null}
              onChange={selectReceipt}
              renderOption={({ option }) => {
                const r = candidateById.get(option.value);
                if (!r) return option.label;
                return (
                  <div className="flex items-center gap-2.5 w-full py-0.5">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#F4F3FF] flex-shrink-0">
                      <ReceiptItem size={13} color="#5925DC" variant="Bold" />
                    </span>
                    <span className="flex flex-col min-w-0 flex-1">
                      <span className="text-sm font-semibold text-[#101828] font-mono tracking-wide truncate">
                        {r.receiptNumber}
                      </span>
                      <span className="text-[11px] text-[#667085] truncate">
                        {[
                          r.commodityName ?? r.commodity,
                          r.warehouse ?? r.warehouseName,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-[#067647] tabular-nums whitespace-nowrap shrink-0">
                      {Number(r.quantityAvailable ?? 0).toLocaleString()}{" "}
                      {formatUnit(r.unit)} free
                    </span>
                  </div>
                );
              }}
              classNames={{
                ...fieldClasses,
                input: `${fieldClasses.input} font-mono tracking-wide`,
              }}
            />

            {receipt && (
              <div className="flex items-center gap-3 rounded-xl border border-[#7a4cff] ring-2 ring-[#7a4cff]/15 bg-white px-3.5 py-3">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-[#7a4cff] to-[#5925DC] flex-shrink-0">
                  <ReceiptItem size={16} color="#fff" variant="Bold" />
                </span>
                <span className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <span className="text-sm font-semibold text-[#101828] font-mono tracking-wide truncate">
                    {receipt.receiptNumber}
                  </span>
                  <span className="text-xs text-[#667085] truncate">
                    {[
                      receipt.commodityName ?? receipt.commodity,
                      receipt.warehouse ?? receipt.warehouseName,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-[#067647] tabular-nums whitespace-nowrap">
                    {Number(receipt.quantityAvailable ?? 0).toLocaleString()}{" "}
                    {formatUnit(receipt.unit)} free
                  </span>
                  <TickCircle size={16} color="#7a4cff" variant="Bold" />
                </span>
              </div>
            )}
          </>
        )}
      </SectionCard>

      {/* 2 — Financier */}
      {receipt && (
        <SectionCard
          icon={<Bank size={16} color="currentColor" variant="Bold" />}
          iconColor="#175CD3"
          iconBg="bg-[#EFF8FF]"
          tint="bg-[radial-gradient(120%_120%_at_100%_0%,#EFF8FF_0%,#FFFFFF_55%)]"
          ring="ring-[#B2DDFF]/40"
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
            <p className="text-sm text-[#667085]">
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
                    onClick={() => setFinancierId(f.id)}
                    className={clsx(
                      "flex items-center gap-3 rounded-xl border bg-white px-3.5 py-3 text-left transition-all cursor-pointer",
                      isSelected
                        ? "border-[#175CD3] ring-2 ring-[#175CD3]/15 shadow-[0_4px_12px_-6px_rgba(23,92,211,0.3)]"
                        : "border-gray-100 hover:border-[#B2DDFF]",
                    )}
                  >
                    <span
                      className={clsx(
                        "inline-flex items-center justify-center w-9 h-9 rounded-lg flex-shrink-0 transition-colors",
                        isSelected
                          ? "bg-gradient-to-br from-[#53B1FD] to-[#175CD3]"
                          : "bg-[#EFF8FF]",
                      )}
                    >
                      <Bank
                        size={16}
                        color={isSelected ? "#fff" : "#175CD3"}
                        variant="Bold"
                      />
                    </span>
                    <span className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <span className="text-sm font-semibold text-[#101828] truncate">
                        {f.name}
                      </span>
                      <span className="text-xs text-[#667085]">
                        Accepting pledges from this warehouse
                      </span>
                    </span>
                    {isSelected && (
                      <TickCircle size={16} color="#175CD3" variant="Bold" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </SectionCard>
      )}

      {/* 3 — Details */}
      {receipt && financierId && (
        <SectionCard
          icon={<Wallet size={16} color="currentColor" variant="Bold" />}
          iconColor="#B54708"
          iconBg="bg-[#FFFAEB]"
          tint="bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)]"
          ring="ring-[#FEDF89]/50"
          title="Pledge details"
          subtitle="How much of the free volume are you pledging?"
        >
          {encumbranceQuery.isLoading ? (
            <Skeleton height={42} radius="md" />
          ) : encumbrance ? (
            <div className="rounded-xl border border-gray-100 bg-white divide-y divide-gray-100">
              <div className="px-4 py-2.5 flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                  Available to pledge
                </span>
                <span className="text-sm font-bold text-[#B54708] tabular-nums">
                  {encumbrance.available} {formatUnit(encumbrance.unit)}
                </span>
              </div>
              {hasPrice && (
                <div className="px-4 py-2.5 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                    Market price today
                  </span>
                  <span className="text-sm font-semibold text-[#101828] tabular-nums">
                    ₦{pricePerUnit.toLocaleString()} /{" "}
                    {formatUnit(valuationQuery.data?.unit)}
                  </span>
                </div>
              )}
            </div>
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
            error={
              overLimit ? `Maximum ${encumbrance?.available ?? 0}` : undefined
            }
            rightSection={
              <span className="text-xs font-semibold text-[#667085] pr-2">
                {formatUnit(encumbrance?.unit)}
              </span>
            }
            classNames={fieldClasses}
          />

          {hasPrice && qty > 0 && !overLimit && (
            <div className="rounded-xl ring-1 ring-[#E0DDFF]/60 bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)] px-4 py-3 flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#5925DC] uppercase tracking-wider">
                Estimated market worth
              </span>
              <span className="text-base font-bold text-[#5925DC] tabular-nums">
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
              value={authValue}
              onChange={(next) => {
                setAuthValue(next);
                if (authError) setAuthError(null);
              }}
              serverError={authError}
            />
          )}
        </SectionCard>
      )}
    </DrawerShell>
  );
};
