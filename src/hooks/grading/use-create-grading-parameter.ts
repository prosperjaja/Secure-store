"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { gradingRoutes } from "../../api";
import { CreateGradingParameterPayload } from "../../api/types/grading";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { gradingParametersKey } from "./use-grading-parameters";
import { GRADING_COMMODITIES_KEY } from "./use-grading-commodities";

export const useCreateGradingParameter = (commodityId?: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateGradingParameterPayload) => {
      if (!commodityId) {
        throw new Error("Select a commodity before adding a parameter.");
      }
      const { data } = await gradingRoutes.addParameter(commodityId, payload);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: gradingParametersKey(commodityId),
      });
      // Parameter count on the commodity card may change.
      queryClient.invalidateQueries({ queryKey: GRADING_COMMODITIES_KEY });
      notifySuccess(data, "Parameter added");
    },
    onError: (error) => notifyError(error, "Could not add parameter"),
  });
};
