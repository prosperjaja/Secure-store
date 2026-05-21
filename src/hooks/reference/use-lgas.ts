"use client";

import { useQuery } from "@tanstack/react-query";

import { referenceRoutes } from "../../api";
import { RefLgaResponse } from "../../api/types/reference";
import { useAuth } from "../../contexts/auth-context";

export const referenceLgasKey = (state: string | null | undefined) =>
  ["reference", "lgas", state ?? null] as const;

/**
 * LGA list for a given Nigerian state. The backend ships INEC-verified
 * lists for the seeded states (Lagos, Kano, Katsina, FCT) and returns an
 * empty array with provenance `note` for the rest — the caller can
 * surface that as an honest "not yet hydrated" state instead of silently
 * truncating.
 */
export const useLgas = (state: string | null | undefined) => {
  const { isAuthenticated } = useAuth();
  return useQuery<RefLgaResponse>({
    queryKey: referenceLgasKey(state),
    queryFn: async () => {
      const { data } = await referenceRoutes.lgas(state as string);
      return data.responseData ?? { state: state ?? "", data: [] };
    },
    enabled: isAuthenticated && Boolean(state),
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
};
