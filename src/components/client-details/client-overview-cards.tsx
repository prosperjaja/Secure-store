"use client";

import { Box1, CloseCircle, Lock1, Receipt1 } from "iconsax-reactjs";

import { StatCard, StatGrid } from "../ui/stat-card";
import { brand } from "../ui/tokens";
import { formatQty } from "../../lib/format";

interface ClientOverviewCardsProps {
  activeReceipt: number;
  totalReceipt: number;
  underLien: number;
  cancelled: number;
  loading?: boolean;
}

export const ClientOverviewCards = ({
  activeReceipt,
  totalReceipt,
  underLien,
  cancelled,
  loading,
}: ClientOverviewCardsProps) => (
  <StatGrid columns={4}>
    <StatCard
      label="Active receipts"
      icon={<Receipt1 size={16} color={brand[700]} />}
      value={formatQty(activeReceipt)}
      caption="currently active"
      loading={loading}
    />
    <StatCard
      label="Total receipts"
      icon={<Box1 size={16} color={brand[700]} />}
      value={formatQty(totalReceipt)}
      caption="issued to this client"
      loading={loading}
    />
    <StatCard
      label="Under lien"
      icon={<Lock1 size={16} color={brand[700]} />}
      value={formatQty(underLien)}
      caption="pledged or held against a loan"
      loading={loading}
    />
    <StatCard
      label="Cancelled"
      icon={<CloseCircle size={16} color={brand[700]} />}
      value={formatQty(cancelled)}
      caption="voided or cancelled"
      loading={loading}
    />
  </StatGrid>
);
