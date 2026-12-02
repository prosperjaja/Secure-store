"use client";

import {
  InfiniteData,
  QueryClient,
  QueryKey,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";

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

/** The backend sends the text as `body`; screens read `message`. */
export const normalizeNotification = (n: AppNotification): AppNotification => ({
  ...n,
  message: n.message ?? n.body ?? "",
});

const toResult = (raw: {
  data?: AppNotification[];
  meta?: NotificationsListMeta;
} | null | undefined): NotificationsResult =>
  raw
    ? {
        items: Array.isArray(raw.data) ? raw.data.map(normalizeNotification) : [],
        meta: raw.meta ?? { unreadCount: 0 },
      }
    : EMPTY;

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
      return toResult(data.responseData);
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
      return toResult(data.responseData);
    },
    enabled: isAuthenticated,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
};

const FEED_PAGE_SIZE = 20;

/**
 * The drawer's feed, 20 at a time with "Show more". The Unread view asks the
 * server for unread ones, rather than filtering the loaded page.
 */
export const useNotificationFeed = (unreadOnly: boolean) => {
  const { isAuthenticated } = useAuth();
  return useInfiniteQuery({
    queryKey: ["notifications", "feed", { unreadOnly }],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data } = await notificationRoutes.list({
        ...(unreadOnly ? { unreadOnly: true } : {}),
        page: pageParam,
        limit: FEED_PAGE_SIZE,
      });
      return toResult(data.responseData);
    },
    getNextPageParam: (last, _all, lastPage) => {
      const totalPages = last.meta.totalPages ?? 1;
      return lastPage < totalPages ? lastPage + 1 : undefined;
    },
    enabled: isAuthenticated,
    refetchOnWindowFocus: true,
  });
};

type NotificationCache = NotificationsResult | InfiniteData<NotificationsResult>;

/**
 * Patches every cached notification list under the `notifications`
 * prefix, whether a single page (the bell) or the drawer's paged feed.
 * Returns the previous values so a failed change can be rolled back.
 */
export const patchNotificationCaches = (
  queryClient: QueryClient,
  patch: (page: NotificationsResult) => NotificationsResult,
): [QueryKey, NotificationCache | undefined][] => {
  const snapshots = queryClient.getQueriesData<NotificationCache>({
    queryKey: NOTIFICATIONS_KEY,
  });
  snapshots.forEach(([key, value]) => {
    if (!value) return;
    if ("pages" in value) {
      queryClient.setQueryData<InfiniteData<NotificationsResult>>(key, {
        ...value,
        pages: value.pages.map(patch),
      });
    } else if (Array.isArray(value.items)) {
      queryClient.setQueryData<NotificationsResult>(key, patch(value));
    }
  });
  return snapshots;
};
