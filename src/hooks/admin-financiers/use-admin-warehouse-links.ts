"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { adminFinancierRoutes } from "../../api";
import {
  AdminWarehouseLink,
  WarehouseLinkStatus,
} from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";

export type AdminWarehouseLinksParams = {
  status?: WarehouseLinkStatus;
  page?: number;
  limit?: number;
  /** One bank's links only, for its "Linked warehouses" (R-17). */
  financierOrgId?: string;
  /** Every word must match the bank, the warehouse or its code. */
  search?: string;
};

export const adminWarehouseLinksKey = (params?: AdminWarehouseLinksParams) =>
  ["admin", "warehouse-links", "list", params ?? {}] as const;

export const useAdminWarehouseLinks = (
  params?: AdminWarehouseLinksParams,
  options?: { enabled?: boolean; refetchInterval?: number },
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<AdminWarehouseLink>>({
    queryKey: adminWarehouseLinksKey(params),
    queryFn: async () => {
      const { data } = await adminFinancierRoutes.warehouseLinks(params);
      return data.responseData;
    },
    enabled: isAuthenticated && (options?.enabled ?? true),
    refetchInterval: options?.refetchInterval,
    placeholderData: keepPreviousData,
  });
};

export const useApproveWarehouseLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await adminFinancierRoutes.approveWarehouseLink(id);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Onboarding approved — the financier can now receive pledges from this warehouse.",
        "Onboarding approved",
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "warehouse-links"] });
    },
    onError: (error) => notifyError(error, "Could not approve onboarding"),
  });
};

export const useRejectWarehouseLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { data } = await adminFinancierRoutes.rejectWarehouseLink(id, {
        reason,
      });
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Onboarding rejected.", "Onboarding updated");
      queryClient.invalidateQueries({ queryKey: ["admin", "warehouse-links"] });
    },
    onError: (error) => notifyError(error, "Could not reject onboarding"),
  });
};
