import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import { CreateTradePayload, TradeListing } from "../types/trades";

export const tradeRoutes = {
  listings: () => api.get<ApiResponse<TradeListing[]>>("/trades/listings"),

  create: (data: CreateTradePayload) =>
    api.post<ApiResponse<TradeListing>>("/trades", data),

  detail: (id: string) => api.get<ApiResponse<TradeListing>>(`/trades/${id}`),
};
