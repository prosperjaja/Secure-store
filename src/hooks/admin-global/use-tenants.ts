"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminGlobalRoutes } from "../../api";
import {
  CreateTenantPayload,
  CreateTenantResponse,
  TenantAdminItem,
  TenantDetail,
  TenantListParams,
  TenantManagerItem,
  TenantWarehouseItem,
} from "../../api/types/admin-global";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";
import { isFieldConflict } from "../../lib/api-conflict";
import { notifyError, notifySuccess } from "../../lib/notifications";

export const TENANTS_KEY = ["admin", "tenants"] as const;
export const tenantsKey = (params?: TenantListParams) =>
  [...TENANTS_KEY, params ?? {}] as const;
export const tenantDetailKey = (id: string) =>
  [...TENANTS_KEY, "detail", id] as const;
export const tenantManagersKey = (id: string) =>
  [...TENANTS_KEY, "managers", id] as const;
export const tenantWarehousesKey = (id: string) =>
  [...TENANTS_KEY, "warehouses", id] as const;

export const useTenants = (params?: TenantListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<TenantAdminItem>>({
    queryKey: tenantsKey(params),
    queryFn: async () => {
      const { data } = await adminGlobalRoutes.tenants(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};

export const useTenantDetail = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<TenantDetail>({
    queryKey: tenantDetailKey(id ?? ""),
    queryFn: async () => {
      const { data } = await adminGlobalRoutes.tenantDetail(id as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
  });
};

export const useTenantManagers = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<TenantManagerItem[]>({
    queryKey: tenantManagersKey(id ?? ""),
    queryFn: async () => {
      const { data } = await adminGlobalRoutes.tenantManagers(id as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
  });
};

export const useTenantWarehouses = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<TenantWarehouseItem[]>({
    queryKey: tenantWarehousesKey(id ?? ""),
    queryFn: async () => {
      const { data } = await adminGlobalRoutes.tenantWarehouses(id as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
  });
};

export const useCreateTenant = () => {
  const queryClient = useQueryClient();

  return useMutation<CreateTenantResponse, unknown, CreateTenantPayload>({
    mutationFn: async (payload) => {
      const { data } = await adminGlobalRoutes.createTenant(payload);
      return data.responseData;
    },
    onSuccess: (res) => {
      notifySuccess(
        `${res.tenant.name} is live. Share the one-time credentials with their admin.`,
        "Institution created",
      );
      queryClient.invalidateQueries({ queryKey: TENANTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (error) => {
      // A name/slug clash is rendered inline on the offending input, so a
      // toast on top of it would just be noise.
      if (isFieldConflict(error)) return;
      notifyError(error, "Could not create institution");
    },
  });
};

export const useSuspendTenant = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) => {
      const { data } = await adminGlobalRoutes.suspendTenant(id, { reason });
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Institution suspended.", "Status updated");
      queryClient.invalidateQueries({ queryKey: TENANTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (error) => notifyError(error, "Could not suspend institution"),
  });
};

export const useReactivateTenant = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await adminGlobalRoutes.reactivateTenant(id);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Institution reactivated.", "Status updated");
      queryClient.invalidateQueries({ queryKey: TENANTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (error) => notifyError(error, "Could not reactivate institution"),
  });
};
