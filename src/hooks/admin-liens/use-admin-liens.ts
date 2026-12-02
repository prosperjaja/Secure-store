"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";

import { adminFinancierRoutes } from "../../api";
import { adminLienRoutes } from "../../api/endpoints/admin-liens";
import {
  AdminLienDetail,
  AdminLienItem,
  AdminLienListParams,
} from "../../api/types/admin-liens";
import { FinancierOrgStatus } from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";
import { useTenants } from "../admin-global/use-tenants";

/** Everything the lien search caches. Invalidate after a force-release. */
export const ADMIN_LIENS_KEY = ["admin", "liens"] as const;
export const adminLiensKey = (params?: AdminLienListParams) =>
  [...ADMIN_LIENS_KEY, "list", params ?? {}] as const;
export const adminLienKey = (id: string) =>
  [...ADMIN_LIENS_KEY, "detail", id] as const;

/** Liens in every organisation (GLOBAL_ADMIN). Keeps the last page on
 *  screen while the next one loads. */
export const useAdminLiens = (params?: AdminLienListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<AdminLienItem>>({
    queryKey: adminLiensKey(params),
    queryFn: async () => {
      const { data } = await adminLienRoutes.list(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
    placeholderData: (prev) => prev,
  });
};

/** One lien, with its parties and any force-release record. */
export const useAdminLien = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<AdminLienDetail>({
    queryKey: adminLienKey(id ?? ""),
    queryFn: async () => {
      const { data } = await adminLienRoutes.detail(id as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
    // A lien that doesn't exist won't appear on a retry.
    retry: (count, error) =>
      !(error instanceof AxiosError && error.response?.status === 404) &&
      count < 2,
  });
};

/**
 * `/admin/financiers` pages at 20 by default; the filter wants every bank
 * (the backend caps a page at 100). `adminFinancierRoutes.list` only types
 * `status`, but it forwards every param it's given.
 */
const ALL_BANKS: { status?: FinancierOrgStatus } & { limit: number } = {
  limit: 100,
};

const byName = (a: { label: string }, b: { label: string }) =>
  a.label.localeCompare(b.label);

/**
 * Options for the bank and organisation filters, sorted by name. Empty
 * until they load (the filter hides itself rather than show a dead menu).
 */
export const useLienFilterOptions = () => {
  const { isAuthenticated } = useAuth();

  const banksQuery = useQuery({
    queryKey: [...ADMIN_LIENS_KEY, "options", "banks"],
    queryFn: async () => {
      const { data } = await adminFinancierRoutes.list(ALL_BANKS);
      return data.responseData;
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
  });
  const orgsQuery = useTenants({ limit: 100 });

  const banks = useMemo(
    () =>
      (banksQuery.data?.items ?? [])
        .map((b) => ({ value: b.id, label: b.name }))
        .sort(byName),
    [banksQuery.data],
  );
  const organisations = useMemo(
    () =>
      (orgsQuery.data?.items ?? [])
        .map((t) => ({ value: t.id, label: t.name }))
        .sort(byName),
    [orgsQuery.data],
  );

  return { banks, organisations };
};
