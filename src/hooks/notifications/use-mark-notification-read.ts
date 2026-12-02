"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { notificationRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import {
  NOTIFICATIONS_KEY,
  patchNotificationCaches,
} from "./use-notifications";

/**
 * Optimistic mark-read. The notifications cache is split across slices
 * (the bell's poll, the drawer's paged feed) — every one under the
 * `notifications` prefix is patched, so the bell badge and an open drawer
 * update at once.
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

      const snapshots = patchNotificationCaches(queryClient, (page) => {
        const wasUnread = page.items.some((n) => n.id === id && !n.isRead);
        return {
          items: page.items.map((n) =>
            n.id === id ? { ...n, isRead: true } : n
          ),
          meta: {
            ...page.meta,
            unreadCount: wasUnread
              ? Math.max(0, (page.meta?.unreadCount ?? 0) - 1)
              : page.meta?.unreadCount ?? 0,
          },
        };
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
