export interface Financier {
  id: string;
  name: string;
  interestRate: number;
  logoUrl?: string;
  logoColor?: string;
  tenureMinMonths?: number;
  tenureMaxMonths?: number;
  approvalTimeHours?: number;
  maxLtv?: number;
}

export interface PledgeableReceipt {
  id: string;
  receiptNumber: string;
  availableQuantity: number;
  commodity?: string;
  unit?: string;
  warehouse?: string;
  grade?: string;
}

export interface PledgeableReceiptsParams {
  commodity?: string;
}

export interface CalculateLoanPayload {
  receiptId: string;
  amount: number;
  financierId: string;
}

export interface LoanCalculation {
  totalInterest: number;
  monthlyPayment: number;
  tenureMonths?: number;
  estimatedLoanAmount?: number;
  ltvRatio?: number;
}

export interface CreateLoanPayload {
  receiptId: string;
  amount: number;
  financierId: string;
  notes?: string;
  /** Required when the actor has 2FA on. Client-self carries PIN+OTP;
   *  WM on-behalf carries OTP only (PIN omitted — WM doesn't have it). */
  pin?: string;
  otp?: string;
}

export interface LoanRecord {
  id: string;
  status: string;
  amount: number;
}

export type LoanDetail = LoanRecord;

export interface RejectLoanPayload {
  reason?: string;
}

/**
 * PATCH /loans/:id
 *
 * Allowed fields are state-dependent:
 *  - PENDING (admin or non-admin): amount, financierId, notes, editReason.
 *    Server recomputes totalInterest, monthlyPayment, tenureMonths when
 *    amount or financier changes.
 *  - APPROVED / ACTIVE (admin only): notes, editReason only — the other
 *    fields underpin a payment schedule the client has already seen.
 *  - REPAID/DEFAULTED/REJECTED/CANCELLED: rejected for everyone.
 */
export interface EditLoanPayload {
  amount?: number;
  financierId?: string;
  notes?: string;
  editReason?: string;
}

export interface EditLoanResponse {
  id: string;
  reference?: string;
  status: string;
  changedFields?: string[];
  message?: string;
}

export interface RepayLoanPayload {
  /** Optional — defaults to full outstanding balance when omitted. */
  amount?: number;
  reference?: string;
}
