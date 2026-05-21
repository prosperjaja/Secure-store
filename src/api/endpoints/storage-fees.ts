import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  CreateStorageFeePolicyPayload,
  StorageFeeListParams,
  StorageFeePolicy,
  UpdateStorageFeePolicyPayload,
} from "../types/storage-fees";

export const storageFeeRoutes = {
  list: (params?: StorageFeeListParams) =>
    api.get<ApiResponse<StorageFeePolicy[] | { data: StorageFeePolicy[] }>>(
      "/admin/storage-fees",
      { params: sanitizeParams(params) }
    ),

  create: (data: CreateStorageFeePolicyPayload) =>
    api.post<ApiResponse<StorageFeePolicy>>("/admin/storage-fees", data),

  update: (id: string, data: UpdateStorageFeePolicyPayload) =>
    api.patch<ApiResponse<StorageFeePolicy>>(`/admin/storage-fees/${id}`, data),

  activate: (id: string) =>
    api.post<ApiResponse<StorageFeePolicy>>(
      `/admin/storage-fees/${id}/activate`
    ),

  deactivate: (id: string) =>
    api.post<ApiResponse<StorageFeePolicy>>(
      `/admin/storage-fees/${id}/deactivate`
    ),
};
