"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import { AppNotification } from "../../api/types/notifications";
import { NOTIFICATIONS_KEY } from "./use-notifications";

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await notificationRoutes.markRead(id);
      return data.responseData;
    },
    // Optimistically flip the unread flag so the bell + drawer feel instant.
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY });
      const prev = queryClient.getQueryData<AppNotification[]>(
        NOTIFICATIONS_KEY
      );
      if (prev) {
        queryClient.setQueryData<AppNotification[]>(
          NOTIFICATIONS_KEY,
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
      }
      return { prev };
    },
    onError: (err, _id, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(NOTIFICATIONS_KEY, ctx.prev);
      }
      notifyError(err, "Couldn't mark as read");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
};
