"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { AppNotification } from "../../api/types/notifications";
import { NOTIFICATIONS_KEY } from "./use-notifications";

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await notificationRoutes.markAllRead();
      return data.responseData;
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY });
      const prev = queryClient.getQueryData<AppNotification[]>(
        NOTIFICATIONS_KEY
      );
      if (prev) {
        queryClient.setQueryData<AppNotification[]>(
          NOTIFICATIONS_KEY,
          prev.map((n) => ({ ...n, isRead: true }))
        );
      }
      return { prev };
    },
    onSuccess: (data) => {
      notifySuccess(
        data?.message ?? "All notifications marked as read.",
        "Inbox cleared"
      );
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(NOTIFICATIONS_KEY, ctx.prev);
      }
      notifyError(err, "Couldn't mark all as read");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
};
