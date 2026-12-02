"use client";

import { useQuery } from "@tanstack/react-query";

import { adminWarehouseRoutes } from "../../api";
import {
  AdminWarehouse,
  AdminWarehouseDetail,
  AdminWarehouseSummary,
  WarehouseCommodityLink,
  WarehouseCommodityRef,
  WarehouseManagerAssignment,
  WarehouseManagerRef,
} from "../../api/types/admin-warehouses";
import { AdminWarehouseReceipt } from "../../api/types/admin-warehouses";
import { useAuth } from "../../contexts/auth-context";

export const adminWarehouseDetailKey = (id?: string | null) =>
  ["admin", "warehouse", id ?? ""] as const;

/**
 * The detail endpoint returns a wrapper shape:
 *   {
 *     warehouse:      {…warehouse fields, managerAssignments[],
 *                      warehouseCommodities[] (each with `commodity`)},
 *     managers:       […],
 *     summary:        {…},
 *     recentReceipts: […]
 *   }
 *
 * Consumers expect a flat AdminWarehouseDetail (extends AdminWarehouse), so
 * we merge `.warehouse` into the root and carry over the relations. The
 * relations nested in `.warehouse` are kept: a top-level key only wins when
 * the response actually has it (FE-16).
 *
 * The bare shape (no nested `.warehouse`) is supported as a fallback in case
 * the backend ever flattens this endpoint to match the list response.
 */
type NestedWarehouse = AdminWarehouse & {
  managerAssignments?: WarehouseManagerAssignment[];
  warehouseCommodities?: WarehouseCommodityLink[];
};

type DetailWrapper = {
  warehouse?: NestedWarehouse;
  managers?: WarehouseManagerRef[];
  managerAssignments?: WarehouseManagerAssignment[];
  warehouseCommodities?: WarehouseCommodityLink[];
  commodities?: WarehouseCommodityRef[];
  summary?: AdminWarehouseSummary;
  recentReceipts?: AdminWarehouseReceipt[];
};

const normaliseDetail = (
  raw: AdminWarehouseDetail | DetailWrapper | undefined
): AdminWarehouseDetail | undefined => {
  if (!raw) return undefined;

  const wrapper = raw as DetailWrapper;
  if (wrapper.warehouse && typeof wrapper.warehouse === "object") {
    const nested = wrapper.warehouse;
    const warehouseCommodities =
      wrapper.warehouseCommodities ?? nested.warehouseCommodities;
    return {
      ...nested,
      managers: wrapper.managers,
      managerAssignments:
        wrapper.managerAssignments ?? nested.managerAssignments,
      warehouseCommodities,
      commodities:
        wrapper.commodities ??
        warehouseCommodities
          ?.map((link) => link.commodity)
          .filter((c): c is WarehouseCommodityRef => Boolean(c?.id)),
      summary: wrapper.summary,
      recentReceipts: wrapper.recentReceipts,
    };
  }

  return raw as AdminWarehouseDetail;
};

export const useAdminWarehouse = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<AdminWarehouseDetail>({
    queryKey: adminWarehouseDetailKey(id),
    queryFn: async () => {
      const { data } = await adminWarehouseRoutes.detail(id as string);
      const normalised = normaliseDetail(
        data.responseData as AdminWarehouseDetail | DetailWrapper
      );
      if (!normalised) {
        throw new Error("Warehouse detail response was empty.");
      }
      return normalised;
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};
