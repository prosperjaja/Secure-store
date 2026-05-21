import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  RefBanksResponse,
  RefCountriesResponse,
  RefLgaResponse,
  RefNigerianStatesResponse,
} from "../types/reference";

export const referenceRoutes = {
  countries: () =>
    api.get<ApiResponse<RefCountriesResponse>>("/reference/countries"),

  nigerianStates: () =>
    api.get<ApiResponse<RefNigerianStatesResponse>>(
      "/reference/nigerian-states"
    ),

  /** Either form works on the backend; the query-string form is friendlier
   *  for caches and unusual state names. */
  lgas: (state: string) =>
    api.get<ApiResponse<RefLgaResponse>>("/reference/lgas", {
      params: sanitizeParams({ state }),
    }),

  banks: () => api.get<ApiResponse<RefBanksResponse>>("/reference/banks"),
};
