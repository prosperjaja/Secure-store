import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import {
  PaymentDestinationInput,
  PaymentSettings,
  UpdatePaymentSettingsPayload,
} from "../types/payment-settings";

/** Withdrawal payment settings, for tenant admins (FEAT-02). Every write
 *  returns the full settings. */
export const paymentSettingsRoutes = {
  get: () => api.get<ApiResponse<PaymentSettings>>("/admin/payment-settings"),

  /** The handling fee and/or the organisation's account; `destination:
   *  null` removes the account. */
  update: (data: UpdatePaymentSettingsPayload) =>
    api.put<ApiResponse<PaymentSettings>>("/admin/payment-settings", data),

  /** Give one warehouse its own account. */
  setWarehouse: (warehouseId: string, data: PaymentDestinationInput) =>
    api.put<ApiResponse<PaymentSettings>>(
      `/admin/payment-settings/warehouses/${warehouseId}`,
      data
    ),

  /** Put one warehouse back on the organisation's account. */
  resetWarehouse: (warehouseId: string) =>
    api.delete<ApiResponse<PaymentSettings>>(
      `/admin/payment-settings/warehouses/${warehouseId}`
    ),
};
