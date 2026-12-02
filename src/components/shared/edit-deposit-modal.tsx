"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, NumberInput, Select, TextInput, Textarea } from "@mantine/core";
import { AxiosError } from "axios";
import { Calendar, Danger, InfoCircle, Lock, ShieldTick } from "iconsax-reactjs";

import { EditDepositPayload } from "../../api/types/wm";
import {
  EditorRole,
  evaluateDepositEdit,
  isFieldAllowed,
} from "../../lib/edit-permissions";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { gray } from "../ui/tokens";
import {
  quantityInputProps,
  quantityPrecisionError,
} from "../../lib/quantity";
import { ModalFooter, ModalHeader, Notice } from "./collateral-ui";
import { formatUnit } from "../../lib/format";
import { API_ERR } from "../../api/types/common";
import { ErrorBody, failingParameterList } from "../../lib/error-copy";
import { errorCode } from "../../lib/notifications";
import { depositDateBounds, depositDateError } from "../../lib/deposit-date";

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
  /**
   * The edit mutation's latest error. A grading refusal
   * (DEPOSIT_FAILS_GRADING) shows here, naming the failing parameters; the
   * hooks leave it out of their toasts.
   */
  error?: unknown;
}

/** The stored measurements, graded again for this edit, fail: say which. */
const gradingIssueOf = (error: unknown): string | null => {
  if (errorCode(error) !== API_ERR.DEPOSIT_FAILS_GRADING) return null;
  const body = ((error as AxiosError).response?.data ?? {}) as ErrorBody;
  const failing = failingParameterList(body.failingParameters);
  const many =
    Array.isArray(body.failingParameters) && body.failingParameters.length > 1;
  return `${
    failing
      ? `${failing} ${many ? "don't" : "doesn't"} meet the grading standard`
      : "The recorded measurements don't meet the grading standard"
  } with this change, so it can't be saved. Keep the commodity and grade as they are, or reject the deposit and record it again with new measurements.`;
};

const toNumber = (v: number | string | null | undefined): number | undefined => {
  if (v === null || v === undefined || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/** A ref's name: the string itself, or an object's `name`. */
const nameOf = (v: unknown): string | null =>
  typeof v === "string"
    ? v
    : v &&
        typeof v === "object" &&
        typeof (v as { name?: unknown }).name === "string"
      ? (v as { name: string }).name
      : null;

/** An option's value by its label, for refs that carry only a name. */
const byLabel = (
  options: { value: string; label: string }[] | undefined,
  label: string | null
) =>
  (label && options?.find((o) => o.label === label)?.value) || "";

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

/** A ref's id when it's an object with one, else "". */
const refId = (v: unknown): string => warehouseId(v);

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
  error,
}: Props) => {
  const decision = useMemo(
    () => evaluateDepositEdit({ status: receipt?.status, role }),
    [receipt?.status, role]
  );

  const commodityName =
    receipt?.commodityName ?? nameOf(receipt?.commodity) ?? null;
  const warehouseName = nameOf(receipt?.warehouse);

  const initial = useMemo(
    () => ({
      quantity: toNumber(receipt?.quantity) ?? "",
      // Some receipt shapes carry only names: match them to an option.
      commodityId:
        receipt?.commodityId ||
        refId(receipt?.commodity) ||
        byLabel(commodityOptions, commodityName),
      warehouseId:
        warehouseId(receipt?.warehouse, receipt?.warehouseId) ||
        byLabel(warehouseOptions, warehouseName),
      grade: receipt?.grade != null ? String(receipt.grade) : "",
      dateOfDeposit:
        (receipt?.dateOfDeposit ?? receipt?.depositDate ?? "")?.slice(0, 10) ??
        "",
    }),
    [receipt, commodityOptions, warehouseOptions, commodityName, warehouseName]
  );

  const [quantity, setQuantity] = useState<number | string>(initial.quantity);
  const [commodityId, setCommodityId] = useState<string>(initial.commodityId);
  const [whId, setWhId] = useState<string>(initial.warehouseId);
  const [grade, setGrade] = useState<string>(initial.grade);
  const [dateOfDeposit, setDateOfDeposit] = useState<string>(
    initial.dateOfDeposit
  );
  const [editReason, setEditReason] = useState<string>("");
  // A grading refusal from the last save, until the form changes or the
  // modal opens afresh. An error from before this opening isn't shown.
  const [gradingIssue, setGradingIssue] = useState<string | null>(null);
  const [seenError, setSeenError] = useState<unknown>(error);
  if (error !== seenError) {
    setSeenError(error);
    setGradingIssue(error ? gradingIssueOf(error) : null);
  }

  // Reset every time the modal opens with a fresh receipt.
  useEffect(() => {
    if (!opened) return;
    setQuantity(initial.quantity);
    setCommodityId(initial.commodityId);
    setWhId(initial.warehouseId);
    setGrade(initial.grade);
    setDateOfDeposit(initial.dateOfDeposit);
    setEditReason("");
    setGradingIssue(null);
  }, [opened, initial]);

  // Changing the edit answers the refusal.
  useEffect(() => {
    setGradingIssue(null);
  }, [quantity, commodityId, whId, grade, dateOfDeposit]);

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
  // At most 3 decimal places; bags and units whole (400 otherwise).
  const quantityError =
    "quantity" in diff
      ? quantityPrecisionError(diff.quantity ?? null, receipt?.unit)
      : null;

  // A changed date must fall in the deposit window (R-04); an older date
  // already on the receipt can stay as it is.
  const dateBounds = depositDateBounds();
  const dateError =
    "dateOfDeposit" in diff ? depositDateError(diff.dateOfDeposit) : null;

  const handleSubmit = () => {
    if (hasNothing || missingReason || quantityError || dateError) return;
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
        <ModalHeader
          eyebrow={role === "ADMIN" ? "Admin correction" : "Edit deposit"}
          title={receipt.receiptNumber ?? "Edit deposit"}
          description={
            <span className="inline-flex items-center gap-2">
              Status
              {statusLabel ? (
                <StatusBadge status={statusLabel} />
              ) : (
                <span>—</span>
              )}
            </span>
          }
          onClose={onClose}
          closeDisabled={isSubmitting}
        />

        <div className="flex flex-col gap-4 p-5">
          {gradingIssue && (
            <Notice
              tone="danger"
              icon={<Danger size={16} color="currentColor" variant="Bold" />}
              title="Doesn't meet the grading standard"
            >
              {gradingIssue}
            </Notice>
          )}

          {/* Permission banner */}
          {!decision.canEdit ? (
            <Notice
              tone="warning"
              icon={<Lock size={16} color="currentColor" variant="Bold" />}
              title="Edit not available"
            >
              {decision.reason}
            </Notice>
          ) : statusLabel === "ACTIVE" && role === "ADMIN" ? (
            <Notice
              tone="info"
              icon={<ShieldTick size={16} color="currentColor" variant="Bold" />}
              title="Active receipt: corrections only"
            >
              Structural fields (quantity, commodity, warehouse) are locked on
              a live receipt because changing them would invalidate downstream
              balance math and the ledger lineage. If those are wrong, reject
              and refile instead.
            </Notice>
          ) : (
            <Notice
              tone="success"
              icon={<InfoCircle size={16} color="currentColor" variant="Bold" />}
              title="Pending approval: full edit"
            >
              This deposit hasn&apos;t been approved yet. Every field below is
              editable. Your tenant admin sees the diff in the approval queue.
            </Notice>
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
                  <span className="pr-2 text-xs text-gray-500 tabular-nums">
                    {formatUnit(receipt.unit)}
                  </span>
                ) : undefined
              }
              min={0}
              {...quantityInputProps(receipt.unit)}
              error={quantityError ?? undefined}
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
              />
            ) : (
              // No list to pick from: show the name, never an id.
              <TextInput
                label="Commodity"
                value={commodityName ?? "—"}
                readOnly
                disabled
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
              />
            ) : (
              <TextInput
                label="Warehouse"
                value={warehouseName ?? "—"}
                readOnly
                disabled
              />
            )}

            <TextInput
              label="Date of deposit"
              type="date"
              value={dateOfDeposit}
              onChange={(e) => setDateOfDeposit(e.currentTarget.value)}
              disabled={!isFieldAllowed(decision, "dateOfDeposit")}
              min={dateBounds.min}
              max={dateBounds.max}
              error={dateError ?? undefined}
              leftSection={<Calendar size={16} color={gray[500]} />}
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
          />
        </div>

        <ModalFooter>
          <Button variant="default" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            loading={isSubmitting}
            disabled={
              isSubmitting ||
              !decision.canEdit ||
              hasNothing ||
              missingReason ||
              Boolean(quantityError) ||
              Boolean(dateError)
            }
          >
            Save changes
          </Button>
        </ModalFooter>
      </div>
    </Modal>
  );
};
