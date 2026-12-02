"use client";

import Link from "next/link";
import { ArrowRight2, TruckFast } from "iconsax-reactjs";

import { useWmWithdrawalsStats } from "../../hooks/wm/use-wm-withdrawals-stats";

/**
 * What's waiting on the manager right now: withdrawals the tenant admin
 * approved, whose goods the desk still has to hand over. Only shows when
 * there's something to do, and keeps itself current.
 */
export const DispatchQueueCard = () => {
  const stats = useWmWithdrawalsStats({ refetchInterval: 60_000 });
  const waiting = Number(stats.data?.approved ?? 0);
  if (!waiting) return null;

  return (
    <Link
      href="/withdrawal-management?tab=approved"
      className="animate-fade-up group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-gold-200 bg-gradient-to-r from-gold-50 via-white to-white p-4 shadow-xs transition-shadow hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:p-5"
    >
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 shadow-sm">
        <TruckFast size={22} color="#fff" variant="Bold" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-base font-semibold tracking-tight text-gray-900">
          {waiting === 1
            ? "1 withdrawal is ready to dispatch"
            : `${waiting.toLocaleString()} withdrawals are ready to dispatch`}
        </span>
        <span className="text-sm text-gray-500">
          The tenant admin approved {waiting === 1 ? "it" : "them"}. Hand the
          goods over, then mark {waiting === 1 ? "it" : "each one"} dispatched.
        </span>
      </span>
      <span className="hidden shrink-0 items-center gap-1 text-sm font-medium text-brand-700 sm:inline-flex">
        Open the queue
        <ArrowRight2
          size={16}
          color="currentColor"
          className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </span>
    </Link>
  );
};
