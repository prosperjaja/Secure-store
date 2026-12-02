"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import { CreateTradeResponse } from "../../api/types/trades";
import { NumberInputValue } from "../../lib/number-input";

export type TradeStep = 1 | 2 | 3;

/** A receipt that can be listed. The whole quantity goes on sale. */
export interface TradeableReceipt {
  id: string;
  receiptNumber: string;
  commodity: string;
  quantity: number;
  unit?: string;
  warehouse?: string;
}

interface TradeContextValue {
  /** When set, the flow runs on behalf of this client via WM endpoints. */
  onBehalfClientId?: string;

  currentStep: TradeStep;
  goToStep: (step: TradeStep) => void;
  next: () => void;
  back: () => void;

  receipt: TradeableReceipt | null;
  setReceipt: (r: TradeableReceipt | null) => void;

  /** Asking price per unit, as typed (see lib/number-input). */
  price: NumberInputValue;
  setPrice: (p: NumberInputValue) => void;

  trade: CreateTradeResponse | null;
  setTrade: (t: CreateTradeResponse | null) => void;

  reset: () => void;
}

const TradeContext = createContext<TradeContextValue | undefined>(undefined);

export const TradeProvider = ({
  children,
  onBehalfClientId,
}: {
  children: React.ReactNode;
  onBehalfClientId?: string;
}) => {
  const [currentStep, setCurrentStep] = useState<TradeStep>(1);
  const [receipt, setReceipt] = useState<TradeableReceipt | null>(null);
  const [price, setPrice] = useState<NumberInputValue>("");
  const [trade, setTrade] = useState<CreateTradeResponse | null>(null);

  const value = useMemo<TradeContextValue>(
    () => ({
      onBehalfClientId,
      currentStep,
      goToStep: setCurrentStep,
      next: () => setCurrentStep((s) => (s < 3 ? ((s + 1) as TradeStep) : s)),
      back: () => setCurrentStep((s) => (s > 1 ? ((s - 1) as TradeStep) : s)),
      receipt,
      setReceipt,
      price,
      setPrice,
      trade,
      setTrade,
      reset: () => {
        setCurrentStep(1);
        setReceipt(null);
        setPrice("");
        setTrade(null);
      },
    }),
    [onBehalfClientId, currentStep, receipt, price, trade]
  );

  return <TradeContext.Provider value={value}>{children}</TradeContext.Provider>;
};

export const useTrade = () => {
  const ctx = useContext(TradeContext);
  if (!ctx) throw new Error("useTrade must be used inside TradeProvider");
  return ctx;
};
