"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { notificationRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import { NOTIFICATIONS_KEY, NotificationsResult } from "./use-notifications";

/**
 * Optimistic mark-read. The notifications cache is split across param-keyed
 * slices (bell-poll vs full-feed vs page-2 …) — we walk every slice under
 * the `notifications` prefix and patch each `{ items, meta }` snapshot so
 * the bell badge and any open drawer feel instant.
 */
export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await notificationRoutes.markRead(id);
      return data.responseData;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY });

      const snapshots = queryClient.getQueriesData<NotificationsResult>({
        queryKey: NOTIFICATIONS_KEY,
      });

      snapshots.forEach(([key, value]) => {
        if (!value) return;
        const wasUnread = value.items.some((n) => n.id === id && !n.isRead);
        const next: NotificationsResult = {
          items: value.items.map((n) =>
            n.id === id ? { ...n, isRead: true } : n
          ),
          meta: {
            ...value.meta,
            unreadCount: wasUnread
              ? Math.max(0, (value.meta?.unreadCount ?? 0) - 1)
              : value.meta?.unreadCount ?? 0,
          },
        };
        queryClient.setQueryData(key, next);
      });

      return { snapshots };
    },
    onError: (err, _id, ctx) => {
      ctx?.snapshots.forEach(([key, value]) => {
        if (value) queryClient.setQueryData(key, value);
      });
      notifyError(err, "Couldn't mark as read");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    },
  });
};
