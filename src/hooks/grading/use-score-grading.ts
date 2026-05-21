"use client";

import { useMutation } from "@tanstack/react-query";

import { gradingRoutes } from "../../api";
import {
  ScoreGradingPayload,
  ScoreGradingResponse,
} from "../../api/types/grading";
import { notifyError } from "../../lib/notifications";

export const useScoreGrading = () =>
  useMutation<ScoreGradingResponse, unknown, ScoreGradingPayload>({
    mutationFn: async (payload: ScoreGradingPayload) => {
      const { data } = await gradingRoutes.score(payload);
      return data.responseData;
    },
    onError: (error) => notifyError(error, "Could not compute grade"),
  });
