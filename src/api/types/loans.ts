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

export interface RepayLoanPayload {
  /** Optional — defaults to full outstanding balance when omitted. */
  amount?: number;
  reference?: string;
}
