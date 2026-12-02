"use client";

import { useMutation } from "@tanstack/react-query";

import { managerRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

/** Emails the manager a link to set a new password (an invite if they've
 *  never signed in). Their password doesn't change until they use it. */
export const useResetManagerPassword = () =>
  useMutation({
    mutationFn: async (id: string) => {
      const { data } = await managerRoutes.resetPassword(id);
      return data;
    },
    onSuccess: (data) => {
      const sentTo = data.responseData?.passwordLink?.sentTo;
      notifySuccess(
        sentTo ? `We emailed the link to ${sentTo}.` : undefined,
        "Link sent"
      );
    },
    onError: (error) => notifyError(error, "Could not send the link"),
  });
