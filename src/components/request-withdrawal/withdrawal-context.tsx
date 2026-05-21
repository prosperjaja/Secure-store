"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import {
  CalculateWithdrawalResponse,
  EligibleReceipt,
  WithdrawalPrefill,
  WithdrawalRecord,
} from "../../api/types/withdrawals";

export interface WithdrawalFormValues {
  /** Cascading selectors for client-self flow: warehouse → commodity → receipt. */
  warehouseId: string | null;
  commodityId: string | null;
  receiptId: string | null;
  reason: string;
  quantity: number | "";
  /** ISO date string (YYYY-MM-DD) as returned by Mantine's DateInput in v8 */
  plannedDate: string | null;
}

interface WithdrawalContextValue {
  /** When set, the flow runs on behalf of this client via WM endpoints. */
  onBehalfClientId?: string;

  // step state
  currentStep: 1 | 2 | 3 | 4;
  goToStep: (step: 1 | 2 | 3 | 4) => void;
  next: () => void;
  back: () => void;

  // form + server state
  form: WithdrawalFormValues;
  setForm: React.Dispatch<React.SetStateAction<WithdrawalFormValues>>;

  prefill: WithdrawalPrefill | null;
  setPrefill: (p: WithdrawalPrefill | null) => void;

  selectedReceipt: EligibleReceipt | null;
  setSelectedReceipt: (r: EligibleReceipt | null) => void;

  calculation: CalculateWithdrawalResponse | null;
  setCalculation: (c: CalculateWithdrawalResponse | null) => void;

  withdrawal: WithdrawalRecord | null;
  setWithdrawal: (w: WithdrawalRecord | null) => void;

  reset: () => void;
}

const DEFAULT_FORM: WithdrawalFormValues = {
  warehouseId: null,
  commodityId: null,
  receiptId: null,
  reason: "",
  quantity: "",
  plannedDate: null,
};

const WithdrawalContext = createContext<WithdrawalContextValue | undefined>(
  undefined
);

export const WithdrawalProvider = ({
  children,
  onBehalfClientId,
}: {
  children: React.ReactNode;
  onBehalfClientId?: string;
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [form, setForm] = useState<WithdrawalFormValues>(DEFAULT_FORM);
  const [prefill, setPrefill] = useState<WithdrawalPrefill | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<EligibleReceipt | null>(
    null
  );
  const [calculation, setCalculation] =
    useState<CalculateWithdrawalResponse | null>(null);
  const [withdrawal, setWithdrawal] = useState<WithdrawalRecord | null>(null);

  const value = useMemo<WithdrawalContextValue>(
    () => ({
      onBehalfClientId,
      currentStep,
      goToStep: setCurrentStep,
      next: () =>
        setCurrentStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s)),
      back: () =>
        setCurrentStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s)),
      form,
      setForm,
      prefill,
      setPrefill,
      selectedReceipt,
      setSelectedReceipt,
      calculation,
      setCalculation,
      withdrawal,
      setWithdrawal,
      reset: () => {
        setCurrentStep(1);
        setForm(DEFAULT_FORM);
        setPrefill(null);
        setSelectedReceipt(null);
        setCalculation(null);
        setWithdrawal(null);
      },
    }),
    [
      onBehalfClientId,
      currentStep,
      form,
      prefill,
      selectedReceipt,
      calculation,
      withdrawal,
    ]
  );

  return (
    <WithdrawalContext.Provider value={value}>
      {children}
    </WithdrawalContext.Provider>
  );
};

export const useWithdrawal = () => {
  const ctx = useContext(WithdrawalContext);
  if (!ctx) {
    throw new Error("useWithdrawal must be used inside WithdrawalProvider");
  }
  return ctx;
};
