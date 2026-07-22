"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminFinancierRoutes } from "../../api";
import {
  AdminWarehouseLink,
  WarehouseLinkStatus,
} from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";

export const adminWarehouseLinksKey = (status?: WarehouseLinkStatus) =>
  ["admin", "warehouse-links", status ?? "all"] as const;

export const useAdminWarehouseLinks = (status?: WarehouseLinkStatus) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<AdminWarehouseLink>>({
    queryKey: adminWarehouseLinksKey(status),
    queryFn: async () => {
      const { data } = await adminFinancierRoutes.warehouseLinks(
        status ? { status } : undefined,
      );
      return data.responseData;
    },
    enabled: isAuthenticated,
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
