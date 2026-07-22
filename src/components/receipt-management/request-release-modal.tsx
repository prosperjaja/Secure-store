"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, NumberInput, Select, Skeleton, Textarea } from "@mantine/core";
import { Unlock } from "iconsax-reactjs";

import { EncumbranceLien } from "@/src/api/types/collateral";
import { useReceiptEncumbrance } from "@/src/hooks/collateral/use-receipt-encumbrance";
import { useCreateReleaseRequest } from "@/src/hooks/collateral/use-release-requests";
import { EmptyState } from "../shared/empty-state";
import { formatUnit } from "../request-withdrawal/fee-utils";
import {
  ActionButton,
  fieldClasses,
  textareaClasses,
} from "../shared/collateral-ui";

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

  useEffect(() => {
    if (!opened) {
      setFinancierId(null);
      setQuantities({});
      setRequestedDate("");
      setNote("");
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

  const canSubmit =
    Boolean(financierId) &&
    lines.length > 0 &&
    Boolean(requestedDate) &&
    !overLimit;

  const submit = () => {
    if (!financierId || !canSubmit) return;
    createRequest.mutate(
      {
        financierId,
        requestedDate,
        note: note.trim() || undefined,
        lines,
      },
      { onSuccess: onClose },
    );
  };

  // The encumbrance response's `quantity` is the lien's remaining amount.
  const maxFor = (lien: EncumbranceLien) => Number(lien.quantity);
  const unit = formatUnit(data?.encumbrance.unit);

  return (
    <Modal
      opened={opened}
      onClose={createRequest.isPending ? () => undefined : onClose}
      centered
      radius="lg"
      size="md"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#FFFAEB] border border-[#FEDF89]">
            <Unlock size={17} color="#B54708" variant="Bold" />
          </span>
          <span className="text-base font-semibold tracking-tight text-[#101828]">
            Request Release
          </span>
        </div>
      }
      classNames={{
        header: "!border-b !border-gray-100 !pb-3",
        body: "!pt-4",
        content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]",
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
          <p className="text-sm text-[#667085] leading-relaxed">
            Ask your financier to lift the lien on this receipt. They&apos;ll
            be notified and can approve or reject the request.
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
              <span className="text-[12px] font-semibold text-[#344054]">
                Quantity to release
              </span>
              {selectableLiens.map((lien) => (
                <div
                  key={lien.id}
                  className="rounded-xl border border-gray-100 bg-white p-3.5 flex items-center justify-between gap-3 hover:border-[#FEDF89] transition-colors"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-sm font-semibold text-[#101828] truncate">
                      {lien.financier.name}
                    </span>
                    <span className="text-xs text-[#667085]">
                      Under lien:{" "}
                      <span className="font-semibold text-[#B42318] tabular-nums">
                        {lien.quantity} {unit}
                      </span>{" "}
                      · since{" "}
                      {new Date(lien.placedAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <NumberInput
                    w={140}
                    min={0}
                    max={maxFor(lien)}
                    placeholder="0"
                    hideControls
                    value={quantities[lien.id] ?? ""}
                    onChange={(v) =>
                      setQuantities((prev) => ({
                        ...prev,
                        [lien.id]: v === "" ? "" : String(v),
                      }))
                    }
                    error={
                      Number(quantities[lien.id] ?? 0) > maxFor(lien)
                        ? `Max ${maxFor(lien)}`
                        : undefined
                    }
                    rightSection={
                      <span className="text-xs font-semibold text-[#667085] pr-2">
                        {unit}
                      </span>
                    }
                    classNames={fieldClasses}
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label className="text-[12px] font-semibold text-[#344054]">
              Requested release date{" "}
              <span className="text-[#D92D20]">*</span>
            </label>
            <input
              type="date"
              value={requestedDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setRequestedDate(e.target.value)}
              className="h-10 rounded-lg border border-[#E4E7EC] px-3 text-sm text-[#101828] bg-white outline-none transition-shadow focus:border-[#7a4cff] focus:ring-2 focus:ring-[#7a4cff]/15"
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

          <div className="flex items-center justify-end gap-3 pt-1">
            <ActionButton
              variant="subtle"
              onClick={onClose}
              disabled={createRequest.isPending}
            >
              Cancel
            </ActionButton>
            <ActionButton
              variant="primary"
              onClick={submit}
              disabled={!canSubmit || createRequest.isPending}
            >
              {createRequest.isPending ? "Sending…" : "Send Request"}
            </ActionButton>
          </div>
        </div>
      )}
    </Modal>
  );
};
