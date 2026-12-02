"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { notificationRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import {
  NOTIFICATIONS_KEY,
  patchNotificationCaches,
} from "./use-notifications";

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await notificationRoutes.markAllRead();
      return data.responseData;
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY });

      const snapshots = patchNotificationCaches(queryClient, (page) => ({
        items: page.items.map((n) => ({ ...n, isRead: true })),
        meta: { ...page.meta, unreadCount: 0 },
      }));

      return { snapshots };
    },
    onSuccess: () => {
      notifySuccess("All notifications marked as read.", "Inbox cleared");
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
