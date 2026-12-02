"use client";

import { useMutation } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { WmClientLookupResponse } from "../../api/types/wm";
import { notifyError } from "../../lib/notifications";

/**
 * Look up an existing tenant client by NIN / BVN / national ID. Modelled
 * as a mutation (not a query) because it's user-triggered — the WM types
 * the identifier and clicks Search. Also gives us structured
 * loading / error / data slots without a keyed cache: successive lookups
 * for different identifiers shouldn't reuse a stale cache entry.
 *
 * The BE holds this to a 200 ms wall-clock floor and 10 lookups/min per
 * WM. A 403 with "Too many lookups" surfaces via the global toast so
 * spam attempts don't slip through silently.
 */
export const useClientLookup = () => {
  // A desk session is tied to one warehouse, which the backend uses by
  // default (batch 2D, AUTH-03).
  const deskSession = Boolean(useAuth().user?.warehouseId);
  return useMutation({
    mutationFn: async ({
      identifier,
      warehouseId,
    }: {
      identifier: string;
      warehouseId?: string;
    }): Promise<WmClientLookupResponse> => {
      const { data } = await wmRoutes.lookupClient(
        identifier,
        deskSession ? undefined : warehouseId
      );
      return data.responseData;
    },
    onError: (error) => notifyError(error, "Lookup failed"),
  });
};
