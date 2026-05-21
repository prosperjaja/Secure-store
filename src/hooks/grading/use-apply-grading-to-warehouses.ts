"use client";

import { useMutation } from "@tanstack/react-query";

import { gradingRoutes } from "../../api";
import { ApplyToWarehousesPayload } from "../../api/types/grading";
import { notifyError, notifySuccess } from "../../lib/notifications";

export const useApplyGradingToWarehouses = () =>
  useMutation({
    mutationFn: async (payload: ApplyToWarehousesPayload) => {
      const { data } = await gradingRoutes.applyToWarehouses(payload);
      return data;
    },
    onSuccess: (data) => notifySuccess(data, "Applied to warehouses"),
    onError: (error) => notifyError(error, "Could not apply to warehouses"),
  });
