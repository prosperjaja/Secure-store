"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import {
  Financier,
  LoanCalculation,
  LoanRecord,
  PledgeableReceipt,
} from "../../api/types/loans";

export type LoanStep = 1 | 2 | 3 | 4 | 5;

export interface PledgeItem {
  receipt: PledgeableReceipt;
  amount: number | "";
}

interface LoanContextValue {
  /** When set, the flow runs on behalf of this client via WM endpoints. */
  onBehalfClientId?: string;

  currentStep: LoanStep;
  goToStep: (step: LoanStep) => void;
  next: () => void;
  back: () => void;

  financier: Financier | null;
  setFinancier: (f: Financier | null) => void;

  pledges: PledgeItem[];
  toggleReceipt: (r: PledgeableReceipt) => void;
  updateAmount: (receiptId: string, amount: number | "") => void;
  removePledge: (receiptId: string) => void;

  notes: string;
  setNotes: (v: string) => void;

  /** calculate responses keyed by receiptId */
  calculations: Record<string, LoanCalculation>;
  setCalculations: (c: Record<string, LoanCalculation>) => void;

  loans: LoanRecord[];
  setLoans: (l: LoanRecord[]) => void;

  reset: () => void;
}

const LoanContext = createContext<LoanContextValue | undefined>(undefined);

export const LoanProvider = ({
  children,
  onBehalfClientId,
}: {
  children: React.ReactNode;
  onBehalfClientId?: string;
}) => {
  const [currentStep, setCurrentStep] = useState<LoanStep>(1);
  const [financier, setFinancier] = useState<Financier | null>(null);
  const [pledges, setPledges] = useState<PledgeItem[]>([]);
  const [notes, setNotes] = useState("");
  const [calculations, setCalculations] = useState<
    Record<string, LoanCalculation>
  >({});
  const [loans, setLoans] = useState<LoanRecord[]>([]);

  const value = useMemo<LoanContextValue>(
    () => ({
      onBehalfClientId,
      currentStep,
      goToStep: setCurrentStep,
      next: () =>
        setCurrentStep((s) => (s < 5 ? ((s + 1) as LoanStep) : s)),
      back: () =>
        setCurrentStep((s) => (s > 1 ? ((s - 1) as LoanStep) : s)),

      financier,
      setFinancier,

      pledges,
      toggleReceipt: (r) =>
        setPledges((prev) =>
          prev.some((p) => p.receipt.id === r.id)
            ? prev.filter((p) => p.receipt.id !== r.id)
            : [...prev, { receipt: r, amount: "" }]
        ),
      updateAmount: (receiptId, amount) =>
        setPledges((prev) =>
          prev.map((p) =>
            p.receipt.id === receiptId ? { ...p, amount } : p
          )
        ),
      removePledge: (receiptId) =>
        setPledges((prev) => prev.filter((p) => p.receipt.id !== receiptId)),

      notes,
      setNotes,

      calculations,
      setCalculations,

      loans,
      setLoans,

      reset: () => {
        setCurrentStep(1);
        setFinancier(null);
        setPledges([]);
        setNotes("");
        setCalculations({});
        setLoans([]);
      },
    }),
    [
      onBehalfClientId,
      currentStep,
      financier,
      pledges,
      notes,
      calculations,
      loans,
    ]
  );

  return <LoanContext.Provider value={value}>{children}</LoanContext.Provider>;
};

export const useLoan = () => {
  const ctx = useContext(LoanContext);
  if (!ctx) throw new Error("useLoan must be used inside LoanProvider");
  return ctx;
};
