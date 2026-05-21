"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { gradingRoutes } from "../../api";
import { CreateGradingCommodityPayload } from "../../api/types/grading";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { GRADING_COMMODITIES_KEY } from "./use-grading-commodities";

export const useCreateGradingCommodity = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateGradingCommodityPayload) => {
      const { data } = await gradingRoutes.createCommodity(payload);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: GRADING_COMMODITIES_KEY });
      notifySuccess(data, "Commodity added");
    },
    onError: (error) => notifyError(error, "Could not add commodity"),
  });
};
