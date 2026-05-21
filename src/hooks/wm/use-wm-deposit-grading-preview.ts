"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmDepositPreviewGradingResponse } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmDepositGradingPreviewKey = (
  commodityId: string | null | undefined,
  measurements: Record<string, number>
) =>
  [
    "wm",
    "deposits",
    "preview-grading",
    commodityId ?? null,
    measurements,
  ] as const;

/**
 * Live grading preview for a candidate deposit. Backend shares the same
 * `scoreSample` code path as `createDeposit`, so preview and submit can
 * never disagree. We key on `(commodityId, measurements)` so the cache hit
 * is exact — typing a new value re-fires the request; flipping back to a
 * previously-seen set returns instantly.
 *
 * `enabled` requires a commodity and at least one non-NaN measurement —
 * the backend 400s on empty bodies.
 */
export const useWmDepositGradingPreview = (
  commodityId: string | null | undefined,
  measurements: Record<string, number>
) => {
  const { isAuthenticated } = useAuth();

  const hasMeasurements = Object.keys(measurements).length > 0;

  return useQuery<WmDepositPreviewGradingResponse>({
    queryKey: wmDepositGradingPreviewKey(commodityId, measurements),
    queryFn: async () => {
      const { data } = await wmRoutes.previewDepositGrading({
        commodityId: commodityId as string,
        measurements,
      });
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(commodityId) && hasMeasurements,
    staleTime: 60_000,
    // Don't blow up the form if the preview fails — the review screen falls
    // back to a "preview unavailable" state and the WM can still submit.
    retry: 1,
  });
};
