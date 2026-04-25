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

export const tradeRoutes = {
  listings: () => api.get<ApiResponse<TradeListing[]>>("/trades/listings"),

  create: (data: CreateTradePayload) =>
    api.post<ApiResponse<CreateTradeResponse>>("/trades", data),

  detail: (id: string) => api.get<ApiResponse<TradeDetail>>(`/trades/${id}`),

  settle: (id: string, data: SettleTradePayload) =>
    api.post<ApiResponse<SettleTradeResponse>>(`/trades/${id}/settle`, data),

  cancel: (id: string) =>
    api.post<ApiResponse<CancelTradeResponse>>(`/trades/${id}/cancel`),
};
