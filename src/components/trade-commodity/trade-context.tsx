"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import { CreateTradeResponse } from "../../api/types/trades";
import { ReceiptListItem } from "../../api/types/receipts";

export type TradeStep = 1 | 2 | 3 | 4;

export interface DemoMarketplace {
  id: string;
  name: string;
  description: string;
  tradingFee: string;
  settlementTime: string;
  minimumListing: string;
  paymentMethod: string;
}

/**
 * Backend doesn't model marketplaces — we surface a single, demo-only
 * exchange so the user has context about where their listing goes.
 */
export const DEFAULT_MARKETPLACE: DemoMarketplace = {
  id: "ewhr",
  name: "E-WHR Exchange",
  description: "Leading commodity exchange platform",
  tradingFee: "2.5% per trade",
  settlementTime: "24–48 hrs",
  minimumListing: "10 MT",
  paymentMethod: "Bank transfer",
};

interface TradeContextValue {
  /** When set, the flow runs on behalf of this client via WM endpoints. */
  onBehalfClientId?: string;

  currentStep: TradeStep;
  goToStep: (step: TradeStep) => void;
  next: () => void;
  back: () => void;

  marketplace: DemoMarketplace | null;
  setMarketplace: (m: DemoMarketplace | null) => void;

  receipt: ReceiptListItem | null;
  setReceipt: (r: ReceiptListItem | null) => void;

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
  const [marketplace, setMarketplace] = useState<DemoMarketplace | null>(
    DEFAULT_MARKETPLACE
  );
  const [receipt, setReceipt] = useState<ReceiptListItem | null>(null);
  const [trade, setTrade] = useState<CreateTradeResponse | null>(null);

  const value = useMemo<TradeContextValue>(
    () => ({
      onBehalfClientId,
      currentStep,
      goToStep: setCurrentStep,
      next: () => setCurrentStep((s) => (s < 4 ? ((s + 1) as TradeStep) : s)),
      back: () => setCurrentStep((s) => (s > 1 ? ((s - 1) as TradeStep) : s)),
      marketplace,
      setMarketplace,
      receipt,
      setReceipt,
      trade,
      setTrade,
      reset: () => {
        setCurrentStep(1);
        setMarketplace(DEFAULT_MARKETPLACE);
        setReceipt(null);
        setTrade(null);
      },
    }),
    [onBehalfClientId, currentStep, marketplace, receipt, trade]
  );

  return <TradeContext.Provider value={value}>{children}</TradeContext.Provider>;
};

export const useTrade = () => {
  const ctx = useContext(TradeContext);
  if (!ctx) throw new Error("useTrade must be used inside TradeProvider");
  return ctx;
};
