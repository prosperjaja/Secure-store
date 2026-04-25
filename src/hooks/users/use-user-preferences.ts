"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { userRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { UserPreferences } from "../../api/types/users";

export const USER_PREFERENCES_KEY = ["users", "me", "preferences"] as const;

export const useUserPreferences = () => {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: USER_PREFERENCES_KEY,
    queryFn: async () => {
      const { data } = await userRoutes.getPreferences();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};

export const useUpdateUserPreferences = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<UserPreferences>) => {
      const { data } = await userRoutes.updatePreferences(payload);
      return data.responseData;
    },
    onSuccess: (data) => {
      notifySuccess("Preferences updated.", "Saved");
      queryClient.setQueryData(USER_PREFERENCES_KEY, data);
    },
    onError: (err) => notifyError(err, "Couldn't update preferences"),
  });
};
