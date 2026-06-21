"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminWarehouseRoutes } from "../../api";
import { SetWarehouseCredentialsPayload } from "../../api/types/admin-warehouses";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { adminWarehouseDetailKey } from "./use-admin-warehouse";

/**
 * Sets or rotates the warehouse's shared sign-in credentials. The
 * response contains the plaintext password — surface it ONCE via the
 * reveal modal. Subsequent reads of the warehouse never return it again.
 */
export const useSetWarehouseCredentials = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: SetWarehouseCredentialsPayload;
    }) => {
      const { data } = await adminWarehouseRoutes.setCredentials(id, payload);
      return data.responseData;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: adminWarehouseDetailKey(variables.id),
      });
      notifySuccess(
        "Warehouse credentials set. Share them securely.",
        "Credentials updated"
      );
    },
    onError: (error) =>
      notifyError(error, "Couldn't set warehouse credentials"),
  });
};

/**
 * Out-of-band password rotation. Same one-time reveal as set/change.
 * Useful when the prior team's credential may have leaked.
 */
export const useResetWarehousePassword = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await adminWarehouseRoutes.resetCredentialsPassword(id);
      return data.responseData;
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({
        queryKey: adminWarehouseDetailKey(id),
      });
      notifySuccess(
        "Warehouse password reset. Share the new one securely.",
        "Password rotated"
      );
    },
    onError: (error) =>
      notifyError(error, "Couldn't reset warehouse password"),
  });
};
