"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { gradingRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { gradingParametersKey } from "./use-grading-parameters";
import { GRADING_COMMODITIES_KEY } from "./use-grading-commodities";

export const useDeleteGradingParameter = (commodityId?: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (parameterId: string) => {
      const { data } = await gradingRoutes.deleteParameter(parameterId);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: gradingParametersKey(commodityId),
      });
      queryClient.invalidateQueries({ queryKey: GRADING_COMMODITIES_KEY });
      notifySuccess(data, "Parameter removed");
    },
    onError: (error) => notifyError(error, "Could not remove parameter"),
  });
};
