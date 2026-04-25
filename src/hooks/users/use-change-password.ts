"use client";

import { useMutation } from "@tanstack/react-query";
import { userRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { ChangePasswordPayload } from "../../api/types/users";

export const useChangePassword = () =>
  useMutation({
    mutationFn: async (payload: ChangePasswordPayload) => {
      const { data } = await userRoutes.changePassword(payload);
      return data.responseData;
    },
    onSuccess: (data) => {
      notifySuccess(data?.message ?? "Password updated.", "Password changed");
    },
    onError: (err) => notifyError(err, "Couldn't change password"),
  });
