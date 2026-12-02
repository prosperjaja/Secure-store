"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { NotificationBing } from "iconsax-reactjs";

import { useDrawerContext } from "../providers/drawer-provider";
import { useUnreadNotifications } from "../../hooks/notifications/use-notifications";
import { NotificationDrawer } from "./notification-drawer";
import { gray } from "../ui/tokens";

/**
 * The queues a notification usually announces a change to. Only lists on
 * screen refetch; the rest are refreshed when next opened.
 */
const QUEUE_KEYS = [
  ["admin", "receipts"],
  ["admin", "warehouse-links"],
  ["financier", "pledges"],
  ["financier", "release-requests"],
  ["financier", "liens"],
  ["wm", "withdrawals"],
  ["wm", "dashboard"],
  ["pledges"],
  ["me"],
] as const;

export const NotificationBell = () => {
  const { openDrawer } = useDrawerContext();
  const queryClient = useQueryClient();
  // Backend ships the count directly on `meta.unreadCount`; the hook polls
  // every 30s so the badge stays current.
  const { data } = useUnreadNotifications();
  const unread = data?.meta.unreadCount ?? 0;

  // Something new arrived: the queue it's about is probably out of date,
  // so lists and navigation counts catch up now, not at their next poll.
  const previous = useRef<number | null>(null);
  useEffect(() => {
    if (!data) return;
    if (previous.current !== null && unread > previous.current) {
      QUEUE_KEYS.forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      );
    }
    previous.current = unread;
  }, [data, unread, queryClient]);

  return (
    <button
      type="button"
      onClick={() =>
        openDrawer({
          title: "Notifications",
          component: <NotificationDrawer />,
          size: 460,
        })
      }
      aria-label={
        unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
      }
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-gray-100"
    >
      <NotificationBing size={20} color={gray[600]} />
      {unread > 0 && (
        <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white tabular-nums">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
};
