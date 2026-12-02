"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { adminFinancierRoutes } from "../../api";
import {
  CreateFinancierOrgPayload,
  CreateFinancierUserPayload,
  FinancierOrgAdminItem,
  FinancierOrgStatus,
  FinancierUserAdminItem,
  UpdateFinancierOrgPayload,
} from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";

export type AdminFinanciersParams = {
  status?: FinancierOrgStatus;
  search?: string;
  page?: number;
  limit?: number;
};

export const adminFinanciersKey = (params?: AdminFinanciersParams) =>
  ["admin", "financiers", "list", params ?? {}] as const;

/** Banks, a page at a time; `search` runs on the server. */
export const useAdminFinanciers = (params?: AdminFinanciersParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<FinancierOrgAdminItem>>({
    queryKey: adminFinanciersKey(params),
    queryFn: async () => {
      const { data } = await adminFinancierRoutes.list(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
    placeholderData: keepPreviousData,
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

/**
 * Complete or correct an institution's KYC after onboarding — the path for
 * attaching a licence document to an org created without one.
 */
export const useUpdateFinancier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateFinancierOrgPayload;
    }) => {
      const { data } = await adminFinancierRoutes.update(id, payload);
      return data.responseData;
    },
    onSuccess: (org) => {
      notifySuccess(
        `${org?.name ?? "Financier"} updated.`,
        "Details saved",
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "financiers"] });
    },
    onError: (error) => notifyError(error, "Could not update financier"),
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

/**
 * Terminal offboard (GLOBAL_ADMIN). Refused by the BE while the financier
 * still holds active liens — that 409 surfaces through the shared error
 * toast with the server's own message.
 */
export const useOffboardFinancier = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { data } = await adminFinancierRoutes.offboard(id, { reason });
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Financier offboarded — they can no longer receive pledges.",
        "Relationship closed",
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "financiers"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (error) => notifyError(error, "Could not offboard financier"),
  });
};
