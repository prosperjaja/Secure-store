"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminGlobalRoutes } from "../../api";
import {
  AddTenantAdminPayload,
  AddTenantAdminResponse,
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
import { extractApiConflict } from "../../lib/api-conflict";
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

/** Conflicts the create form shows on its own inputs. */
export const TENANT_INLINE_CONFLICT_FIELDS: ReadonlySet<string> = new Set([
  "name",
  "slug",
]);

export const useCreateTenant = () => {
  const queryClient = useQueryClient();

  return useMutation<CreateTenantResponse, unknown, CreateTenantPayload>({
    mutationFn: async (payload) => {
      const { data } = await adminGlobalRoutes.createTenant(payload);
      return data.responseData;
    },
    onSuccess: (res) => {
      notifySuccess(`${res.tenant.name} is live.`, "Institution created");
      queryClient.invalidateQueries({ queryKey: TENANTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (error) => {
      // A name/slug clash is rendered inline on the offending input, so a
      // toast on top of it would just be noise. A clash on any other field
      // (e.g. the first admin's email) has no inline slot, so it's a toast.
      const field = extractApiConflict(error)?.field;
      if (field && TENANT_INLINE_CONFLICT_FIELDS.has(field)) return;
      notifyError(error, "Could not create institution");
    },
  });
};

/**
 * Recovery: add another tenant admin to an organisation (its only admin
 * left, or its first admin's email was wrong). The link to set their
 * password goes to `email`; the caller shows where it went.
 */
export const useAddTenantAdmin = () => {
  const queryClient = useQueryClient();

  return useMutation<
    AddTenantAdminResponse,
    unknown,
    AddTenantAdminPayload & { tenantId: string }
  >({
    mutationFn: async ({ tenantId, ...payload }) => {
      const { data } = await adminGlobalRoutes.addTenantAdmin(
        tenantId,
        payload,
      );
      return data.responseData;
    },
    onSuccess: (res) => {
      notifySuccess(
        `${res.user.firstName} ${res.user.lastName} is an admin now.`,
        "Admin added",
      );
      // The roster (and the list's rollups) live under TENANTS_KEY.
      queryClient.invalidateQueries({ queryKey: TENANTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["admin", "activity"] });
    },
    onError: (error) => notifyError(error, "Couldn't add the admin"),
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
