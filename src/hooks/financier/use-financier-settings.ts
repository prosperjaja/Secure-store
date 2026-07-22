"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { financierRoutes } from "../../api";
import {
  FinancierSettings,
  UpdateFinancierSettingsPayload,
} from "../../api/types/collateral";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";

export const financierSettingsKey = ["financier", "settings"] as const;

export const useFinancierSettings = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<FinancierSettings>({
    queryKey: financierSettingsKey,
    queryFn: async () => {
      const { data } = await financierRoutes.settings();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};

export const useUpdateFinancierSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateFinancierSettingsPayload) => {
      const { data } = await financierRoutes.updateSettings(payload);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Settings updated. New pledges will use the updated expiry window.",
        "Settings saved",
      );
      queryClient.invalidateQueries({ queryKey: financierSettingsKey });
    },
    onError: (error) => notifyError(error, "Could not update settings"),
  });
};
