"use client";

import { useRouter } from "next/navigation";
import { DocumentText, Wallet } from "iconsax-reactjs";

import { useAuth } from "../../contexts/auth-context";
import { useFinancierDashboard } from "../../hooks/financier/use-financier-dashboard";
import { formatGreeting } from "../../lib/greeting";
import { Button } from "../ui/mantine/button";
import { Page, PageHeader } from "../ui/page";
import { gray } from "../ui/tokens";
import { ExposureBreakdown } from "./exposure-breakdown";
import { OverviewStatCards } from "./overview-stat-cards";
import { PendingQueuesCard } from "./pending-queues-card";
import { RecentActivity } from "./recent-activity";

export const FinancierDashboard = () => {
  const { user } = useAuth();
  const router = useRouter();
  const greeting = formatGreeting(user?.firstName);
  const { data: summary, isLoading } = useFinancierDashboard();

  return (
    <Page>
      <PageHeader
        eyebrow="Financier"
        title={greeting}
        description="Your live collateral position: pledges, liens and warehouse coverage."
        actions={
          <>
            <Button
              variant="default"
              size="md"
              onClick={() => router.push("/lien-operations")}
              leftSection={<DocumentText size={16} color={gray[600]} />}
            >
              Lien portfolio
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => router.push("/pledge-requests")}
              leftSection={<Wallet size={16} color="#fff" />}
            >
              Review pledges
            </Button>
          </>
        }
      />

      <OverviewStatCards summary={summary} loading={isLoading} />

      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <PendingQueuesCard />
        </div>
        <div className="min-w-0">
          <ExposureBreakdown summary={summary} loading={isLoading} />
        </div>
      </div>

      <RecentActivity items={summary?.recentActivity} loading={isLoading} />
    </Page>
  );
};
