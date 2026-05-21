"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { gradingRoutes } from "../../api";
import { UpdateGradingParameterPayload } from "../../api/types/grading";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { gradingParametersKey } from "./use-grading-parameters";
import { GRADING_COMMODITIES_KEY } from "./use-grading-commodities";

export const useUpdateGradingParameter = (commodityId?: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      parameterId,
      payload,
    }: {
      parameterId: string;
      payload: UpdateGradingParameterPayload;
    }) => {
      const { data } = await gradingRoutes.updateParameter(parameterId, payload);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: gradingParametersKey(commodityId),
      });
      queryClient.invalidateQueries({ queryKey: GRADING_COMMODITIES_KEY });
      notifySuccess(data, "Parameter updated");
    },
    onError: (error) => notifyError(error, "Could not update parameter"),
  });
};
