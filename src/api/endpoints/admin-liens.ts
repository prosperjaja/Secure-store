import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import {
  AdminLienDetail,
  AdminLienItem,
  AdminLienListParams,
} from "../types/admin-liens";
import { ApiResponse, Paginated } from "../types/common";

/**
 * Global admin lien search, across every organisation (GLOBAL_ADMIN only).
 * Force-release stays on `adminFinancierRoutes` in ./collateral.
 */
export const adminLienRoutes = {
  list: (params?: AdminLienListParams) =>
    api.get<ApiResponse<Paginated<AdminLienItem>>>("/admin/liens", {
      params: sanitizeParams(params),
    }),

  detail: (id: string) =>
    api.get<ApiResponse<AdminLienDetail>>(`/admin/liens/${id}`),
};
