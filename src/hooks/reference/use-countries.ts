"use client";

import { useQuery } from "@tanstack/react-query";

import { referenceRoutes } from "../../api";
import { RefCountry } from "../../api/types/reference";
import { useAuth } from "../../contexts/auth-context";

export const referenceCountriesKey = ["reference", "countries"] as const;

/** Full ISO 3166-1 list. Static on the backend — cached aggressively. */
export const useCountries = () => {
  const { isAuthenticated } = useAuth();
  return useQuery<RefCountry[]>({
    queryKey: referenceCountriesKey,
    queryFn: async () => {
      const { data } = await referenceRoutes.countries();
      return data.responseData?.data ?? [];
    },
    enabled: isAuthenticated,
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
};
