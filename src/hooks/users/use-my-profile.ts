"use client";

import { useQuery } from "@tanstack/react-query";
import { userRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const MY_PROFILE_KEY = ["users", "me"] as const;

export const useMyProfile = () => {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: MY_PROFILE_KEY,
    queryFn: async () => {
      const { data } = await userRoutes.me();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
