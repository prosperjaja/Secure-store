"use client";

import { useAuth } from "../contexts/auth-context";
import { UserRole } from "../types/auth";
import { useAdminWarehouseLinks } from "./admin-financiers/use-admin-warehouse-links";
import { usePendingApprovals } from "./admin-receipts/use-pending-approvals";
import { useFinancierPledges } from "./financier/use-financier-pledges";
import { useFinancierReleaseRequests } from "./financier/use-financier-release-requests";
import { useWmWithdrawalsStats } from "./wm/use-wm-withdrawals-stats";

const { WAREHOUSE_MANAGER, TENANT_ADMIN, FINANCIER } = UserRole;

/** Queues catch up on their own, without a reload. */
const QUEUE_REFRESH_MS = 60_000;

/** One item is enough to read a list's total. */
const COUNT_ONLY = { status: "PENDING", page: 1, limit: 1 } as const;

/**
 * How much work waits in each queue, keyed by the nav entry that holds it,
 * for the signed-in role only: another role's queue would answer 403. Only
 * queues the role can act on count (the global admin sees warehouse-link
 * requests but only tenant admins decide them).
 */
export const useNavBadges = (): Record<string, number> => {
  const { user } = useAuth();
  const role = user?.role;
  const live = (...roles: UserRole[]) => ({
    enabled: Boolean(role && roles.includes(role)),
    refetchInterval: QUEUE_REFRESH_MS,
  });

  const approvals = usePendingApprovals(
    { page: 1, limit: 1 },
    live(TENANT_ADMIN),
  );
  const links = useAdminWarehouseLinks(COUNT_ONLY, live(TENANT_ADMIN));
  const pledges = useFinancierPledges(COUNT_ONLY, live(FINANCIER));
  const releases = useFinancierReleaseRequests(COUNT_ONLY, live(FINANCIER));
  const withdrawals = useWmWithdrawalsStats(live(WAREHOUSE_MANAGER));

  switch (role) {
    case TENANT_ADMIN:
      return {
        "/receipt-management": approvals.data?.meta?.total ?? 0,
        "/financiers": links.data?.total ?? 0,
      };
    case FINANCIER:
      return {
        "/pledge-requests":
          (pledges.data?.total ?? 0) + (releases.data?.total ?? 0),
      };
    case WAREHOUSE_MANAGER:
      // Approved and waiting for the manager to hand the goods over.
      return {
        "/withdrawal-management": Number(withdrawals.data?.approved ?? 0),
      };
    default:
      return {};
  }
};
