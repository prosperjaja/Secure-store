"use client";

import { useMutation } from "@tanstack/react-query";

import { managerRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

export const useResetManagerPassword = () =>
  useMutation({
    mutationFn: async (id: string) => {
      const { data } = await managerRoutes.resetPassword(id);
      return data;
    },
    onSuccess: (data) => notifySuccess(data, "Password reset — credentials issued"),
    onError: (error) => notifyError(error, "Could not reset password"),
  });
