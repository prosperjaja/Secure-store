"use client";

import { ClientDashboardCards } from "./client-dashboard-cards";
import { ClientDashboardCharts } from "./client-dashboard-charts";
import { ClientDashboardTable } from "./client-dashboard-table";
import { QuickActions } from "./quick-actions";
import { Page, PageHeader } from "../ui/page";
import { useAuth } from "../../contexts/auth-context";
import { useMeDashboard } from "../../hooks/me/use-me-dashboard";
import { formatGreeting } from "../../lib/greeting";
import { formatQty } from "../../lib/format";
import { SecureAccountCard } from "../shared/secure-account-card";

const formatToday = () =>
  new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

export const ClientDashboard = () => {
  const { user } = useAuth();
  const { data } = useMeDashboard();
  const status = data?.systemStatus;
  const hasTotals =
    typeof status?.totalDeposits === "number" ||
    typeof status?.totalWithdrawals === "number";

  return (
    <Page>
      <PageHeader
        eyebrow={formatToday()}
        title={formatGreeting(user?.firstName)}
        description="Your stored commodities, receipts and requests at a glance."
        actions={<QuickActions />}
        meta={
          hasTotals ? (
            <>
              <span className="tabular-nums">
                <span className="font-medium text-gray-700">
                  {formatQty(status?.totalDeposits ?? 0)}
                </span>{" "}
                deposits
              </span>
              <span aria-hidden className="text-gray-300">
                ·
              </span>
              <span className="tabular-nums">
                <span className="font-medium text-gray-700">
                  {formatQty(status?.totalWithdrawals ?? 0)}
                </span>{" "}
                withdrawals
              </span>
            </>
          ) : undefined
        }
      />

      <SecureAccountCard />

      <ClientDashboardCards />
      <ClientDashboardCharts />
      <ClientDashboardTable />
    </Page>
  );
};
