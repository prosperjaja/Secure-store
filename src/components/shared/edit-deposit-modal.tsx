"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, NumberInput, Select, TextInput, Textarea } from "@mantine/core";
import { Calendar, Edit2, InfoCircle, Lock, ShieldTick } from "iconsax-reactjs";

import { EditDepositPayload } from "../../api/types/wm";
import {
  EditorRole,
  evaluateDepositEdit,
  isFieldAllowed,
} from "../../lib/edit-permissions";

/**
 * Intentionally loose so multiple receipt shapes (WM detail, admin row,
 * client-side row) can all satisfy this without re-mapping at every call
 * site. The modal only reads the few fields it needs and falls back to
 * blank state when something's missing.
 */
export interface DepositReceiptLike {
  id?: string;
  receiptId?: string;
  receiptNumber?: string | null;
  status?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
  commodityId?: string | null;
  commodity?: unknown;
  commodityName?: string | null;
  warehouseId?: string | null;
  warehouse?: unknown;
  grade?: string | number | null;
  dateOfDeposit?: string | null;
  depositDate?: string | null;
  [key: string]: unknown;
}

interface Props {
  opened: boolean;
  onClose: () => void;
  receipt: DepositReceiptLike | null;
  role: EditorRole;
  /** Optional option lists — when present we render real selects instead of free text inputs. */
  commodityOptions?: { value: string; label: string }[];
  warehouseOptions?: { value: string; label: string }[];
  isSubmitting?: boolean;
  /** Called with the diff payload. Caller fires the mutation + handles toast. */
  onSubmit: (payload: EditDepositPayload) => void;
}

const toNumber = (v: number | string | null | undefined): number | undefined => {
  if (v === null || v === undefined || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
};

const warehouseId = (
  w: unknown,
  fallback?: string | null
): string => {
  if (
    w &&
    typeof w === "object" &&
    "id" in w &&
    typeof (w as { id?: unknown }).id === "string"
  ) {
    return (w as { id: string }).id;
  }
  return fallback ?? "";
};

/**
 * Shared deposit-edit modal — same form for WM and TA, with the
 * permissions matrix driving which fields are interactive. Submits the
 * minimal diff (only changed values) so the server's `changedFields[]`
 * stays accurate and audit rows are precise.
 */
export const EditDepositModal = ({
  opened,
  onClose,
  receipt,
  role,
  commodityOptions,
  warehouseOptions,
  isSubmitting,
  onSubmit,
}: Props) => {
  const decision = useMemo(
    () => evaluateDepositEdit({ status: receipt?.status, role }),
    [receipt?.status, role]
  );

  const initial = useMemo(
    () => ({
      quantity: toNumber(receipt?.quantity) ?? "",
      commodityId: receipt?.commodityId ?? "",
      warehouseId: warehouseId(receipt?.warehouse, receipt?.warehouseId),
      grade: receipt?.grade != null ? String(receipt.grade) : "",
      dateOfDeposit:
        (receipt?.dateOfDeposit ?? receipt?.depositDate ?? "")?.slice(0, 10) ??
        "",
    }),
    [receipt]
  );

  const [quantity, setQuantity] = useState<number | string>(initial.quantity);
  const [commodityId, setCommodityId] = useState<string>(initial.commodityId);
  const [whId, setWhId] = useState<string>(initial.warehouseId);
  const [grade, setGrade] = useState<string>(initial.grade);
  const [dateOfDeposit, setDateOfDeposit] = useState<string>(
    initial.dateOfDeposit
  );
  const [editReason, setEditReason] = useState<string>("");

  // Reset every time the modal opens with a fresh receipt.
  useEffect(() => {
    if (!opened) return;
    setQuantity(initial.quantity);
    setCommodityId(initial.commodityId);
    setWhId(initial.warehouseId);
    setGrade(initial.grade);
    setDateOfDeposit(initial.dateOfDeposit);
    setEditReason("");
  }, [opened, initial]);

  // Compose the diff: only send what actually changed. Server treats an
  // all-identical body as a no-op.
  const diff: EditDepositPayload = useMemo(() => {
    const out: EditDepositPayload = {};
    const qn = toNumber(quantity);
    if (
      qn !== undefined &&
      qn !== toNumber(initial.quantity) &&
      isFieldAllowed(decision, "quantity")
    ) {
      out.quantity = qn;
    }
    if (
      commodityId &&
      commodityId !== initial.commodityId &&
      isFieldAllowed(decision, "commodityId")
    ) {
      out.commodityId = commodityId;
    }
    if (
      whId &&
      whId !== initial.warehouseId &&
      isFieldAllowed(decision, "warehouseId")
    ) {
      out.warehouseId = whId;
    }
    if (
      grade.trim() &&
      grade !== initial.grade &&
      isFieldAllowed(decision, "grade")
    ) {
      out.grade = grade.trim();
    }
    if (
      dateOfDeposit &&
      dateOfDeposit !== initial.dateOfDeposit &&
      isFieldAllowed(decision, "dateOfDeposit")
    ) {
      out.dateOfDeposit = dateOfDeposit;
    }
    if (editReason.trim()) {
      out.editReason = editReason.trim();
    }
    return out;
  }, [
    quantity,
    commodityId,
    whId,
    grade,
    dateOfDeposit,
    editReason,
    initial,
    decision,
  ]);

  // `editReason` must accompany any non-trivial change — pure structural
  // diff with no rationale is a usability footgun (and a poor audit row).
  const hasContentChange =
    "quantity" in diff ||
    "commodityId" in diff ||
    "warehouseId" in diff ||
    "grade" in diff ||
    "dateOfDeposit" in diff;
  const hasNothing = Object.keys(diff).length === 0;
  const missingReason = hasContentChange && !editReason.trim();

  const handleSubmit = () => {
    if (hasNothing || missingReason) return;
    onSubmit(diff);
  };

  if (!receipt) return null;
  const statusLabel = String(receipt.status ?? "").toUpperCase();

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title=""
      size="lg"
      radius="lg"
      padding={0}
      withCloseButton={false}
      centered
    >
      <div className="flex flex-col">
        {/* Header */}
        <div
          className="relative px-6 py-5 text-white overflow-hidden rounded-t-[12px]"
          style={{
            backgroundImage:
              "radial-gradient(at 18% 22%, rgba(74,222,128,0.4) 0%, transparent 55%), radial-gradient(at 82% 78%, rgba(56,80,217,0.6) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#22c55e]/25 blur-3xl" />
          <div className="relative flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              <Edit2 size={20} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                {role === "ADMIN" ? "Admin correction" : "Edit deposit"}
              </span>
              <h2 className="text-lg font-bold tracking-tight">
                {receipt.receiptNumber ?? "Edit deposit"}
              </h2>
              <p className="text-xs text-white/80">
                Status: <span className="font-mono">{statusLabel || "—"}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Permission banner */}
          {!decision.canEdit ? (
            <div className="flex items-start gap-3 rounded-xl border border-[#FEDF89] bg-[#FFFAEB] px-4 py-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#B54708] flex-shrink-0">
                <Lock size={14} color="currentColor" variant="Bold" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#93370D]">
                  Edit not available
                </span>
                <p className="text-xs text-[#7A2E0E] leading-relaxed">
                  {decision.reason}
                </p>
              </div>
            </div>
          ) : statusLabel === "ACTIVE" && role === "ADMIN" ? (
            <div className="flex items-start gap-3 rounded-xl border border-[#B2DDFF] bg-[#EFF8FF] px-4 py-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#175CD3] flex-shrink-0">
                <ShieldTick size={14} color="currentColor" variant="Bold" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#175CD3]">
                  Active receipt — corrections only
                </span>
                <p className="text-xs text-[#1849A9] leading-relaxed">
                  Structural fields (quantity, commodity, warehouse) are locked
                  on a live receipt because changing them would invalidate
                  downstream balance math and the ledger lineage. If those are
                  wrong, reject + refile instead.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] px-4 py-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#067647] flex-shrink-0">
                <InfoCircle size={14} color="currentColor" variant="Bold" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#067647]">
                  Pending approval — full edit
                </span>
                <p className="text-xs text-[#067647]/85 leading-relaxed">
                  This deposit hasn&apos;t been approved yet. Every field below
                  is editable. Your tenant admin sees the diff in the
                  approval queue.
                </p>
              </div>
            </div>
          )}

          {/* Form */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <NumberInput
              label="Quantity"
              placeholder="0"
              value={quantity}
              onChange={(v) => setQuantity(v as number | string)}
              disabled={!isFieldAllowed(decision, "quantity")}
              rightSection={
                receipt.unit ? (
                  <span className="text-[11px] text-[#667085] pr-2 tabular-nums">
                    {receipt.unit}
                  </span>
                ) : undefined
              }
              min={0}
              decimalScale={4}
              classNames={{
                label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                input: "!h-10 !text-sm !text-[#101828] !border-[#D0D5DD]",
              }}
            />

            <TextInput
              label="Grade"
              placeholder={
                isFieldAllowed(decision, "measurements")
                  ? "Leave blank to recompute from measurements"
                  : "—"
              }
              value={grade}
              onChange={(e) => setGrade(e.currentTarget.value)}
              disabled={!isFieldAllowed(decision, "grade")}
              classNames={{
                label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                input: "!h-10 !text-sm !text-[#101828] !border-[#D0D5DD]",
              }}
            />

            {commodityOptions && commodityOptions.length > 0 ? (
              <Select
                label="Commodity"
                placeholder="Pick commodity"
                data={commodityOptions}
                value={commodityId || null}
                onChange={(v) => setCommodityId(v ?? "")}
                disabled={!isFieldAllowed(decision, "commodityId")}
                searchable
                classNames={{
                  label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                  input: "!h-10 !text-sm !text-[#101828] !border-[#D0D5DD]",
                }}
              />
            ) : (
              <TextInput
                label="Commodity ID"
                value={commodityId}
                onChange={(e) => setCommodityId(e.currentTarget.value)}
                disabled={!isFieldAllowed(decision, "commodityId")}
                classNames={{
                  label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                  input:
                    "!h-10 !text-sm !text-[#101828] !border-[#D0D5DD] !font-mono",
                }}
              />
            )}

            {warehouseOptions && warehouseOptions.length > 0 ? (
              <Select
                label="Warehouse"
                placeholder="Pick warehouse"
                data={warehouseOptions}
                value={whId || null}
                onChange={(v) => setWhId(v ?? "")}
                disabled={!isFieldAllowed(decision, "warehouseId")}
                searchable
                classNames={{
                  label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                  input: "!h-10 !text-sm !text-[#101828] !border-[#D0D5DD]",
                }}
              />
            ) : (
              <TextInput
                label="Warehouse ID"
                value={whId}
                onChange={(e) => setWhId(e.currentTarget.value)}
                disabled={!isFieldAllowed(decision, "warehouseId")}
                classNames={{
                  label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                  input:
                    "!h-10 !text-sm !text-[#101828] !border-[#D0D5DD] !font-mono",
                }}
              />
            )}

            <TextInput
              label="Date of deposit"
              type="date"
              value={dateOfDeposit}
              onChange={(e) => setDateOfDeposit(e.currentTarget.value)}
              disabled={!isFieldAllowed(decision, "dateOfDeposit")}
              leftSection={<Calendar size={14} color="#667085" />}
              classNames={{
                label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                input: "!h-10 !text-sm !text-[#101828] !border-[#D0D5DD]",
              }}
            />
          </div>

          {/* Edit reason — required when there's a content change */}
          <Textarea
            label="Reason for edit"
            placeholder="e.g. Client reported revised silo weight after recalibration"
            value={editReason}
            onChange={(e) => setEditReason(e.currentTarget.value)}
            disabled={!decision.canEdit}
            error={
              missingReason
                ? "Add a short rationale — it's stamped on the audit row."
                : undefined
            }
            autosize
            minRows={2}
            maxRows={4}
            classNames={{
              label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
              input:
                "!text-sm !text-[#101828] !border-[#D0D5DD] !rounded-lg",
            }}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-gray-100 bg-[#FAFAFC]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 h-10 rounded-lg text-sm font-semibold text-[#344054] border border-[#D0D5DD] hover:bg-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={
              isSubmitting ||
              !decision.canEdit ||
              hasNothing ||
              missingReason
            }
            className="inline-flex items-center gap-2 px-5 h-10 rounded-lg text-sm font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] hover:opacity-95 cursor-pointer shadow-[0_6px_16px_-6px_rgba(74,58,255,0.5)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting && (
              <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
            )}
            Save changes
          </button>
        </div>
      </div>
    </Modal>
  );
};
