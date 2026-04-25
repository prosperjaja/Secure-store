"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { UpdateUserPayload } from "../../api/types/users";
import { MY_PROFILE_KEY } from "./use-my-profile";
import { ME_QUERY_KEY } from "../auth/use-me";

export const useUpdateMyProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateUserPayload) => {
      const { data } = await userRoutes.updateMe(payload);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Profile updated.", "Saved");
      queryClient.invalidateQueries({ queryKey: MY_PROFILE_KEY });
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
    onError: (err) => notifyError(err, "Couldn't update profile"),
  });
};
