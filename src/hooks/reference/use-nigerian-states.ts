"use client";

import { useQuery } from "@tanstack/react-query";

import { referenceRoutes } from "../../api";
import { RefNigerianState } from "../../api/types/reference";
import { useAuth } from "../../contexts/auth-context";

export const referenceNigerianStatesKey = [
  "reference",
  "nigerian-states",
] as const;

export const useNigerianStates = () => {
  const { isAuthenticated } = useAuth();
  return useQuery<RefNigerianState[]>({
    queryKey: referenceNigerianStatesKey,
    queryFn: async () => {
      const { data } = await referenceRoutes.nigerianStates();
      return data.responseData?.data ?? [];
    },
    enabled: isAuthenticated,
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
};
