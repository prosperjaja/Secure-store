"use client";

import { useQuery } from "@tanstack/react-query";

import { notificationRoutes } from "../../api";
import {
  AppNotification,
  NotificationsListMeta,
  NotificationsListParams,
} from "../../api/types/notifications";
import { useAuth } from "../../contexts/auth-context";

export const notificationsKey = (params?: NotificationsListParams) =>
  ["notifications", params ?? {}] as const;

/** Cache prefix used for cross-cutting invalidation (mark-read / mark-all). */
export const NOTIFICATIONS_KEY = ["notifications"] as const;

export interface NotificationsResult {
  items: AppNotification[];
  meta: NotificationsListMeta;
}

const EMPTY: NotificationsResult = { items: [], meta: { unreadCount: 0 } };

/**
 * Generic notifications query — bell + drawer both go through here.
 *
 * Returns a normalised `{ items, meta }` shape; `meta.unreadCount` is
 * always populated by the backend so consumers don't need to filter
 * client-side.
 */
export const useNotifications = (params?: NotificationsListParams) => {
  const { isAuthenticated } = useAuth();
  return useQuery<NotificationsResult>({
    queryKey: notificationsKey(params),
    queryFn: async () => {
      const { data } = await notificationRoutes.list(params);
      const raw = data.responseData;
      if (!raw) return EMPTY;
      return {
        items: Array.isArray(raw.data) ? raw.data : [],
        meta: raw.meta ?? { unreadCount: 0 },
      };
    },
    enabled: isAuthenticated,
    refetchOnWindowFocus: true,
  });
};

/** Bell convenience — unread-only, 10 rows, polled every 30s per spec. */
export const useUnreadNotifications = () => {
  const { isAuthenticated } = useAuth();
  return useQuery<NotificationsResult>({
    queryKey: notificationsKey({ unreadOnly: true, limit: 10 }),
    queryFn: async () => {
      const { data } = await notificationRoutes.list({
        unreadOnly: true,
        limit: 10,
      });
      const raw = data.responseData;
      if (!raw) return EMPTY;
      return {
        items: Array.isArray(raw.data) ? raw.data : [],
        meta: raw.meta ?? { unreadCount: 0 },
      };
    },
    enabled: isAuthenticated,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
};
