/**
 * Edit-permissions matrix — mirrors the server's gating so the UI can
 * decide whether to show the "Edit" affordance and which fields to render
 * editable without round-tripping. The server is still the source of
 * truth (every PATCH gets re-checked), but this lets us avoid offering an
 * action that the user can't perform.
 *
 * Pattern: `evaluateXyzEdit({ state, role }) → { canEdit, allowedFields,
 * reason }`. UI calls this once with the entity's current status and the
 * viewer's posture and uses the returned bundle to render.
 *
 * `reason` is the explanatory tooltip for *why* edit is blocked, so a
 * disabled affordance can explain itself instead of just being inert.
 */

export type EditorRole = "WM" | "ADMIN" | "CLIENT";

export interface EditDecision<F extends string = string> {
  canEdit: boolean;
  allowedFields: readonly F[];
  /** Human-readable rationale when `canEdit` is false. */
  reason?: string;
}

const isAdmin = (role: EditorRole) => role === "ADMIN";

/* ─────────────────────────── Deposits ───────────────────────────── */

export type DepositField =
  | "quantity"
  | "commodityId"
  | "warehouseId"
  | "grade"
  | "dateOfDeposit"
  | "measurements"
  | "editReason";

const DEPOSIT_ALL_FIELDS = [
  "quantity",
  "commodityId",
  "warehouseId",
  "grade",
  "dateOfDeposit",
  "measurements",
  "editReason",
] as const;

const DEPOSIT_ACTIVE_FIELDS_ADMIN = [
  "grade",
  "dateOfDeposit",
  "measurements",
  "editReason",
] as const;

/**
 * `status` here is the raw receipt status string from the backend. We
 * tolerate unknown strings (treat them as non-editable) rather than
 * narrowing to a union — the server still enforces.
 */
export const evaluateDepositEdit = ({
  status,
  role,
}: {
  status: string | null | undefined;
  role: EditorRole;
}): EditDecision<DepositField> => {
  const s = (status ?? "").toUpperCase();

  if (s === "PENDING_APPROVAL") {
    return {
      canEdit: true,
      allowedFields: DEPOSIT_ALL_FIELDS,
    };
  }

  if (s === "ACTIVE") {
    if (!isAdmin(role)) {
      return {
        canEdit: false,
        allowedFields: [],
        reason:
          "This deposit is already approved — only a tenant admin can correct it now.",
      };
    }
    return {
      canEdit: true,
      allowedFields: DEPOSIT_ACTIVE_FIELDS_ADMIN,
    };
  }

  if (s.startsWith("HELD_")) {
    return {
      canEdit: false,
      allowedFields: [],
      reason:
        "There's an in-flight transaction on this receipt — release it first.",
    };
  }

  if (s === "SPLIT") {
    return {
      canEdit: false,
      allowedFields: [],
      reason: "This is a superseded internal node — edit the active child instead.",
    };
  }

  if (
    s === "WITHDRAWN" ||
    s === "TRADED_OUT" ||
    s === "SEIZED" ||
    s === "EXPIRED" ||
    s === "CANCELLED"
  ) {
    return {
      canEdit: false,
      allowedFields: [],
      reason: "This deposit is in a terminal state. Corrections need a different ticket.",
    };
  }

  return {
    canEdit: false,
    allowedFields: [],
    reason: "This deposit isn't in an editable state.",
  };
};

/* ────────────────────────── Withdrawals ─────────────────────────── */

export type WithdrawalField = "reason" | "plannedDate" | "editReason";

const WITHDRAWAL_ALL_FIELDS = [
  "reason",
  "plannedDate",
  "editReason",
] as const;

export const evaluateWithdrawalEdit = ({
  status,
  role,
}: {
  status: string | null | undefined;
  role: EditorRole;
}): EditDecision<WithdrawalField> => {
  const s = (status ?? "").toUpperCase();

  if (s === "PENDING_PAYMENT") {
    return { canEdit: true, allowedFields: WITHDRAWAL_ALL_FIELDS };
  }
  if (s === "PAID_PENDING_APPROVAL" || s === "APPROVED") {
    if (!isAdmin(role)) {
      return {
        canEdit: false,
        allowedFields: [],
        reason:
          s === "APPROVED"
            ? "This withdrawal is already approved — ask your tenant admin to correct it."
            : "Payment is in review — only a tenant admin can change the request now.",
      };
    }
    return { canEdit: true, allowedFields: WITHDRAWAL_ALL_FIELDS };
  }
  if (s === "COMPLETED") {
    return {
      canEdit: false,
      allowedFields: [],
      reason: "This withdrawal is completed — corrections need a different ticket.",
    };
  }
  if (s === "REJECTED") {
    return {
      canEdit: false,
      allowedFields: [],
      reason: "Rejected withdrawals can't be edited. Refile a new request instead.",
    };
  }
  return {
    canEdit: false,
    allowedFields: [],
    reason: "This withdrawal isn't in an editable state.",
  };
};

/* ──────────────────────────── Loans ─────────────────────────────── */

export type LoanField = "amount" | "financierId" | "notes" | "editReason";

const LOAN_PENDING_FIELDS = [
  "amount",
  "financierId",
  "notes",
  "editReason",
] as const;

const LOAN_ADMIN_LOCKED_FIELDS = ["notes", "editReason"] as const;

export const evaluateLoanEdit = ({
  status,
  role,
}: {
  status: string | null | undefined;
  role: EditorRole;
}): EditDecision<LoanField> => {
  const s = (status ?? "").toUpperCase();

  if (s === "PENDING") {
    return { canEdit: true, allowedFields: LOAN_PENDING_FIELDS };
  }
  if (s === "APPROVED" || s === "ACTIVE") {
    if (!isAdmin(role)) {
      return {
        canEdit: false,
        allowedFields: [],
        reason:
          s === "ACTIVE"
            ? "Active loans can only be annotated by a tenant admin."
            : "The loan is approved — only a tenant admin can edit notes now.",
      };
    }
    return { canEdit: true, allowedFields: LOAN_ADMIN_LOCKED_FIELDS };
  }
  if (
    s === "REPAID" ||
    s === "DEFAULTED" ||
    s === "REJECTED" ||
    s === "CANCELLED"
  ) {
    return {
      canEdit: false,
      allowedFields: [],
      reason: "This loan is in a terminal state. Corrections need a different ticket.",
    };
  }
  return {
    canEdit: false,
    allowedFields: [],
    reason: "This loan isn't in an editable state.",
  };
};

/* ───────────────────────── Field probes ─────────────────────────── */

/**
 * Cheap predicate the modals use to gray out individual inputs without
 * pulling the whole decision again. Returns `true` only when the field
 * is in the allow-list — preserves the "show but disable" pattern for
 * locked fields (so the user understands what changed) without enabling
 * them.
 */
export const isFieldAllowed = <F extends string>(
  decision: EditDecision<F>,
  field: F
): boolean => decision.allowedFields.includes(field);
