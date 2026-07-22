"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminFinancierRoutes } from "../../api";
import {
  CreateFinancierOrgPayload,
  CreateFinancierUserPayload,
  FinancierOrgAdminItem,
  FinancierUserAdminItem,
} from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";

export const adminFinanciersKey = (status?: "ACTIVE" | "SUSPENDED") =>
  ["admin", "financiers", status ?? "all"] as const;

export const useAdminFinanciers = (status?: "ACTIVE" | "SUSPENDED") => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<FinancierOrgAdminItem>>({
    queryKey: adminFinanciersKey(status),
    queryFn: async () => {
      const { data } = await adminFinancierRoutes.list(
        status ? { status } : undefined,
      );
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};

export const useCreateFinancier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateFinancierOrgPayload) => {
      const { data } = await adminFinancierRoutes.create(payload);
      return data.responseData;
    },
    onSuccess: (res) => {
      notifySuccess(
        `${res?.financierOrg?.name ?? "Financier"} created.`,
        "Financier created",
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "financiers"] });
    },
    onError: (error) => notifyError(error, "Could not create financier"),
  });
};

export const useSuspendFinancier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await adminFinancierRoutes.suspend(id);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Financier suspended.", "Financier updated");
      queryClient.invalidateQueries({ queryKey: ["admin", "financiers"] });
    },
    onError: (error) => notifyError(error, "Could not suspend financier"),
  });
};

export const financierUsersKey = (financierId: string) =>
  ["admin", "financiers", "users", financierId] as const;

export const useFinancierUsers = (financierId?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<FinancierUserAdminItem[]>({
    queryKey: financierUsersKey(financierId ?? ""),
    queryFn: async () => {
      const { data } = await adminFinancierRoutes.users(financierId as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(financierId),
  });
};

export const useCreateFinancierUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      financierId,
      ...payload
    }: CreateFinancierUserPayload & { financierId: string }) => {
      const { data } = await adminFinancierRoutes.createUser(
        financierId,
        payload,
      );
      return data.responseData;
    },
    onSuccess: (_res, vars) => {
      notifySuccess("User invited.", "Financier team updated");
      queryClient.invalidateQueries({
        queryKey: financierUsersKey(vars.financierId),
      });
    },
    onError: (error) => notifyError(error, "Could not invite user"),
  });
};

export const useReactivateFinancier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await adminFinancierRoutes.reactivate(id);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Financier reactivated.", "Financier updated");
      queryClient.invalidateQueries({ queryKey: ["admin", "financiers"] });
    },
    onError: (error) => notifyError(error, "Could not reactivate financier"),
  });
};
