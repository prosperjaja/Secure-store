"use client";

import { useQuery } from "@tanstack/react-query";
import { notificationRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const NOTIFICATIONS_KEY = ["notifications"] as const;

export const useNotifications = () => {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: async () => {
      const { data } = await notificationRoutes.list();
      return data.responseData;
    },
    enabled: isAuthenticated,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
};
