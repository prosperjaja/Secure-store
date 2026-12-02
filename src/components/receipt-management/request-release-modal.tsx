"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, NumberInput, Select, Skeleton, Textarea } from "@mantine/core";
import { AxiosError } from "axios";

import { EncumbranceLien } from "@/src/api/types/collateral";
import { API_ERR } from "@/src/api/types/common";
import { useReceiptEncumbrance } from "@/src/hooks/collateral/use-receipt-encumbrance";
import { useCreateReleaseRequest } from "@/src/hooks/collateral/use-release-requests";
import { EmptyState } from "../shared/empty-state";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { fieldClasses, textareaClasses } from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { formatDate, formatQty } from "../../lib/format";
import {
  quantityInputProps,
  quantityPrecisionError,
  toQuantityString,
} from "../../lib/quantity";

/** BE `CreateReleaseRequestDto.lines`: at most 20, each lien once. */
const MAX_RELEASE_LINES = 20;

/** Inline copy for a line the backend refused (the body names `lienId`). */
const lineErrorFor = (
  code: string | undefined,
  available: string | undefined,
  unit: string
): string | null => {
  const left = available ? `${formatQty(available)} ${unit}`.trim() : null;
  switch (code) {
    case API_ERR.RELEASE_ALREADY_PENDING:
      return left
        ? `Part of this lien is already in a pending request. ${left} left to request.`
        : "Part of this lien is already in a pending request.";
    case API_ERR.QUANTITY_EXCEEDS_LIEN:
      return left ? `Only ${left} left on this lien.` : "More than is left on this lien.";
    case API_ERR.LIEN_NOT_ACTIVE:
    case API_ERR.LIEN_NOT_FOUND:
      return "This lien has changed and can't be released.";
    default:
      return null;
  }
};

type RequestReleaseModalProps = {
  receiptId: string | null;
  opened: boolean;
  onClose: () => void;
};

/**
 * Client-initiated release request: pick which of this receipt's active liens
 * to release (per-lien quantity), a requested date and an optional note.
 * One request targets one financier — if liens are held by several, the
 * client picks which financier to send to.
 */
export const RequestReleaseModal = ({
  receiptId,
  opened,
  onClose,
}: RequestReleaseModalProps) => {
  const { data, isLoading, isError } = useReceiptEncumbrance(
    opened ? receiptId : null,
  );
  const createRequest = useCreateReleaseRequest();

  const [financierId, setFinancierId] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [requestedDate, setRequestedDate] = useState("");
  const [note, setNote] = useState("");
  // Per-lien errors from the last submit, keyed by lien id.
  const [lineErrors, setLineErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!opened) {
      setFinancierId(null);
      setQuantities({});
      setRequestedDate("");
      setNote("");
      setLineErrors({});
    }
  }, [opened]);

  const activeLiens = useMemo(
    () =>
      (data?.liens ?? []).filter(
        (l) => l.status === "ACTIVE" || l.status === "PARTIALLY_RELEASED",
      ),
    [data],
  );

  const financierOptions = useMemo(() => {
    const seen = new Map<string, string>();
    activeLiens.forEach((l) => seen.set(l.financier.id, l.financier.name));
    return Array.from(seen, ([value, label]) => ({ value, label }));
  }, [activeLiens]);

  // Auto-select when there's only one financier holding liens.
  useEffect(() => {
    if (opened && financierOptions.length === 1 && !financierId) {
      setFinancierId(financierOptions[0].value);
    }
  }, [opened, financierOptions, financierId]);

  const selectableLiens = useMemo(
    () => activeLiens.filter((l) => l.financier.id === financierId),
    [activeLiens, financierId],
  );

  const lines = useMemo(
    () =>
      selectableLiens
        .map((lien) => ({
          lienId: lien.id,
          quantity: quantities[lien.id]?.trim() ?? "",
        }))
        .filter((l) => l.quantity && Number(l.quantity) > 0),
    [selectableLiens, quantities],
  );

  const overLimit = selectableLiens.some((lien) => {
    const q = Number(quantities[lien.id] ?? 0);
    return q > Number(lien.quantity);
  });
  const rawUnit = data?.encumbrance.unit;
  const unit = formatUnit(rawUnit);
  const hasPrecisionError = lines.some((l) =>
    Boolean(quantityPrecisionError(l.quantity, rawUnit))
  );
  // A client releasing more than 20 liens from one bank sends two requests.
  const atLineCap = lines.length >= MAX_RELEASE_LINES;

  const canSubmit =
    Boolean(financierId) &&
    lines.length > 0 &&
    lines.length <= MAX_RELEASE_LINES &&
    Boolean(requestedDate) &&
    !overLimit &&
    !hasPrecisionError;

  const submit = () => {
    if (!financierId || !canSubmit) return;
    setLineErrors({});
    createRequest.mutate(
      {
        financierId,
        requestedDate,
        note: note.trim() || undefined,
        lines: lines.map((l) => ({
          lienId: l.lienId,
          quantity: toQuantityString(l.quantity),
        })),
      },
      {
        onSuccess: onClose,
        // The hook toasts; a refusal that names a lien also shows on that
        // line, next to the refreshed amounts.
        onError: (err) => {
          const body =
            err instanceof AxiosError
              ? (err.response?.data as
                  | { code?: string; lienId?: string; available?: string }
                  | undefined)
              : undefined;
          const message = lineErrorFor(body?.code, body?.available, unit);
          if (body?.lienId && message) {
            const lienId = body.lienId;
            setLineErrors({ [lienId]: message });
            // The line may be scrolled out of view in a long list.
            requestAnimationFrame(() =>
              document
                .getElementById(`release-line-${lienId}`)
                ?.scrollIntoView({ block: "center", behavior: "smooth" })
            );
          }
        },
      },
    );
  };

  // The encumbrance response's `quantity` is the lien's remaining amount.
  const maxFor = (lien: EncumbranceLien) => Number(lien.quantity);

  return (
    <Modal
      opened={opened}
      onClose={createRequest.isPending ? () => undefined : onClose}
      centered
      radius="lg"
      size="md"
      title={
        <div className="flex flex-col">
          <span className="text-base font-semibold text-gray-900">
            Request release
          </span>
          <span className="text-sm font-normal text-gray-500">
            Ask your financier to lift a lien on this receipt
          </span>
        </div>
      }
      classNames={{
        header: "!border-b !border-gray-100",
        body: "!pt-4",
      }}
    >
      {isLoading ? (
        <div className="flex flex-col gap-3 py-2">
          <Skeleton height={56} radius="md" />
          <Skeleton height={80} radius="md" />
          <Skeleton height={40} radius="md" />
        </div>
      ) : isError ? (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load lien details"
          description="The lien breakdown for this receipt failed to load."
        />
      ) : activeLiens.length === 0 ? (
        <EmptyState
          compact
          title="No active liens"
          description="This receipt has no lien to release."
        />
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-500">
            Your financier is notified and can approve or reject the request.
            You can follow and cancel it under Financing › Release requests.
          </p>

          {financierOptions.length > 1 && (
            <Select
              label="Financier"
              withAsterisk
              placeholder="Select which financier to request from"
              data={financierOptions}
              value={financierId}
              onChange={setFinancierId}
              classNames={fieldClasses}
            />
          )}

          {financierId && (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-gray-700">
                Quantity to release
              </span>
              {selectableLiens.length > MAX_RELEASE_LINES && (
                <p className="text-xs text-gray-500">
                  A request can release up to {MAX_RELEASE_LINES} liens. Send
                  the rest in another request.
                </p>
              )}
              {selectableLiens.map((lien) => {
                const value = quantities[lien.id] ?? "";
                const lineError =
                  lineErrors[lien.id] ??
                  (Number(value || 0) > maxFor(lien)
                    ? `Max ${formatQty(maxFor(lien))}`
                    : quantityPrecisionError(value, rawUnit));
                const picked = value.trim() !== "" && Number(value) > 0;
                return (
                  <div
                    key={lien.id}
                    id={`release-line-${lien.id}`}
                    className={`flex flex-col gap-2 rounded-lg border bg-white p-3.5 ${
                      lineError ? "border-danger-200" : "border-gray-200"
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate text-sm font-medium text-gray-900">
                          {lien.financier.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          <span className="font-medium text-gray-900 tabular-nums">
                            {formatQty(lien.quantity)} {unit}
                          </span>{" "}
                          under lien since {formatDate(lien.placedAt)}
                        </span>
                      </div>
                      <NumberInput
                        w={140}
                        min={0}
                        max={maxFor(lien)}
                        placeholder="0"
                        hideControls
                        {...quantityInputProps(rawUnit)}
                        // Once 20 liens are picked, the rest wait for another request.
                        disabled={atLineCap && !picked}
                        value={value}
                        onChange={(v) => {
                          setQuantities((prev) => ({
                            ...prev,
                            [lien.id]: v === "" ? "" : String(v),
                          }));
                          if (lineErrors[lien.id]) {
                            setLineErrors((prev) => {
                              const next = { ...prev };
                              delete next[lien.id];
                              return next;
                            });
                          }
                        }}
                        // Red border here; the message runs full width below.
                        error={Boolean(lineError)}
                        aria-describedby={
                          lineError ? `release-line-error-${lien.id}` : undefined
                        }
                        rightSection={
                          <span className="pr-2 text-xs font-medium text-gray-500">
                            {unit}
                          </span>
                        }
                        classNames={fieldClasses}
                      />
                    </div>
                    {lineError && (
                      <p
                        id={`release-line-error-${lien.id}`}
                        className="text-xs text-danger-700"
                      >
                        {lineError}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="release-requested-date"
              className="text-sm font-medium text-gray-700"
            >
              Requested release date{" "}
              <span className="text-danger-600">*</span>
            </label>
            <input
              id="release-requested-date"
              type="date"
              value={requestedDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setRequestedDate(e.target.value)}
              className="h-10 rounded-lg border border-gray-200 px-3 text-sm text-gray-900 bg-white outline-none transition-shadow focus:border-brand-300 focus:ring-4 focus:ring-brand-600/10"
            />
          </div>

          <Textarea
            label="Note (optional)"
            placeholder="Anything your financier should know…"
            minRows={2}
            value={note}
            onChange={(e) => setNote(e.currentTarget.value)}
            classNames={textareaClasses}
          />

          <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4">
            <Button
              variant="default"
              onClick={onClose}
              disabled={createRequest.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={submit}
              disabled={!canSubmit}
              loading={createRequest.isPending}
            >
              Send request
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};
