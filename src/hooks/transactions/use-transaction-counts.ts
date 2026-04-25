"use client";

import { useQueries } from "@tanstack/react-query";
import { transactionRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

interface TypeCount {
  key: string;
  type?: string;
}

const TYPES: TypeCount[] = [
  { key: "all" },
  { key: "withdrawal", type: "WITHDRAWAL" },
  { key: "deposit", type: "DEPOSIT" },
  { key: "pledge", type: "PLEDGE" },
];

/**
 * Fans out four lightweight `/transactions?limit=1&type=…` calls in parallel
 * just to pull `pagination.total` for the summary cards. Backend doesn't have
 * a dedicated stats endpoint, so this is the cheapest way to surface counts.
 */
export const useTransactionCounts = () => {
  const { isAuthenticated } = useAuth();

  const queries = useQueries({
    queries: TYPES.map(({ key, type }) => ({
      queryKey: ["transactions", "counts", key],
      queryFn: async () => {
        const { data } = await transactionRoutes.list({ type, limit: 1 });
        return data.responseData.pagination.total;
      },
      enabled: isAuthenticated,
    })),
  });

  return {
    isLoading: queries.some((q) => q.isLoading),
    counts: {
      all: queries[0].data ?? 0,
      withdrawal: queries[1].data ?? 0,
      deposit: queries[2].data ?? 0,
      pledge: queries[3].data ?? 0,
    },
  };
};
