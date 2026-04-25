"use client";

import { useQuery } from "@tanstack/react-query";
import { loanRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const FINANCIERS_KEY = ["loans", "financiers"] as const;

export const useFinanciers = () => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: FINANCIERS_KEY,
    queryFn: async () => {
      const { data } = await loanRoutes.financiers();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
