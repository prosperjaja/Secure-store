import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import {
  CancelTradeResponse,
  CreateTradePayload,
  CreateTradeResponse,
  SettleTradePayload,
  SettleTradeResponse,
  TradeDetail,
  TradeListing,
} from "../types/trades";
import { withIdempotencyKey } from "../../lib/idempotency";

export const tradeRoutes = {
  /** Open listings in the organisation (a manager: their warehouses'). */
  listings: () => api.get<ApiResponse<TradeListing[]>>("/trades/listings"),

  /** Client only. Managers list through `wmRoutes.createClientTrade`. */
  create: (data: CreateTradePayload, idempotencyKey?: string) =>
    api.post<ApiResponse<CreateTradeResponse>>(
      "/trades",
      data,
      withIdempotencyKey(idempotencyKey),
    ),

  detail: (id: string) => api.get<ApiResponse<TradeDetail>>(`/trades/${id}`),

  /** Tenant admin. */
  settle: (id: string, data: SettleTradePayload) =>
    api.post<ApiResponse<SettleTradeResponse>>(`/trades/${id}/settle`, data),

  /** The seller delisting their own listing (another client gets 404), or
   *  a tenant admin cancelling any listing. */
  cancel: (id: string) =>
    api.post<ApiResponse<CancelTradeResponse>>(`/trades/${id}/cancel`),
};
