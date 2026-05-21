"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { notificationRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { NOTIFICATIONS_KEY, NotificationsResult } from "./use-notifications";

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await notificationRoutes.markAllRead();
      return data.responseData;
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY });

      const snapshots = queryClient.getQueriesData<NotificationsResult>({
        queryKey: NOTIFICATIONS_KEY,
      });

      snapshots.forEach(([key, value]) => {
        if (!value) return;
        const next: NotificationsResult = {
          items: value.items.map((n) => ({ ...n, isRead: true })),
          meta: { ...value.meta, unreadCount: 0 },
        };
        queryClient.setQueryData(key, next);
      });

      return { snapshots };
    },
    onSuccess: (data) => {
      notifySuccess(
        data?.message ?? "All notifications marked as read.",
        "Inbox cleared"
      );
    },
    onError: (err, _vars, ctx) => {
      ctx?.snapshots.forEach(([key, value]) => {
        if (value) queryClient.setQueryData(key, value);
      });
      notifyError(err, "Couldn't mark all as read");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
};
