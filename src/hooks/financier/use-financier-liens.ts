"use client";

import { useQuery } from "@tanstack/react-query";

import { financierRoutes } from "../../api";
import { Lien, LienListParams } from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";

export const financierLiensKey = (params?: LienListParams) =>
  ["financier", "liens", params ?? {}] as const;

export const useFinancierLiens = (params?: LienListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<Lien>>({
    queryKey: financierLiensKey(params),
    queryFn: async () => {
      const { data } = await financierRoutes.liens(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
