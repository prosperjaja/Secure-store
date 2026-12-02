import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import {
  CancelReferencePriceResponse,
  ReferencePrice,
  ReferencePriceDetail,
  ReferencePriceList,
  SetReferencePricePayload,
} from "../types/reference-prices";

/** Tenant admin reference prices (batch 2D §1). */
export const referencePriceRoutes = {
  /** Every commodity with its current price, and how many have none. */
  list: () =>
    api.get<ApiResponse<ReferencePriceList>>("/admin/reference-prices"),

  /** One commodity: current price, scheduled prices and history. */
  detail: (commodityId: string) =>
    api.get<ApiResponse<ReferencePriceDetail>>("/admin/reference-prices", {
      params: { commodityId },
    }),

  /** Adds a price from `effectiveFrom` (now when left out). */
  set: (payload: SetReferencePricePayload) =>
    api.put<ApiResponse<ReferencePrice>>("/admin/reference-prices", payload),

  /** Cancels a scheduled price before it starts. Audited. */
  cancel: (priceId: string) =>
    api.delete<ApiResponse<CancelReferencePriceResponse>>(
      `/admin/reference-prices/${priceId}`,
    ),
};
