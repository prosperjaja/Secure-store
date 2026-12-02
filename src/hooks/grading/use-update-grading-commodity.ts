"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { gradingRoutes } from "../../api";
import { UpdateGradingCommodityPayload } from "../../api/types/grading";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { GRADING_COMMODITIES_KEY } from "./use-grading-commodities";

export const useUpdateGradingCommodity = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateGradingCommodityPayload;
    }) => {
      const { data } = await gradingRoutes.updateCommodity(id, payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GRADING_COMMODITIES_KEY });
      notifySuccess("Commodity updated.", "Saved");
    },
    // COMMODITY_UNIT_LOCKED / COMMODITY_GRADES_LOCKED have their own copy.
    onError: (error) => notifyError(error, "Couldn't update the commodity"),
  });
};
