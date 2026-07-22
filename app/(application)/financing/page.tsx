"use client";

import { PledgeFinancing } from "@/src/components/pledge-financing";

/**
 * Client collateral-financing hub. Renders unconditionally — no role branch,
 * so there's no legacy flash while the auth context hydrates on refresh.
 */
export default function FinancingPage() {
  return <PledgeFinancing />;
}
