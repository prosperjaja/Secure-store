"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { Skeleton } from "@mantine/core";
import { CloseCircle, Notification, TickCircle } from "iconsax-reactjs";

import { useNotifications } from "../../hooks/notifications/use-notifications";
import { useMarkNotificationRead } from "../../hooks/notifications/use-mark-notification-read";
import { useMarkAllNotificationsRead } from "../../hooks/notifications/use-mark-all-notifications-read";
import { useDrawerContext } from "../providers/drawer-provider";
import { AppNotification } from "../../api/types/notifications";
import { EmptyState } from "../shared/empty-state";
import { formatRelativeTime } from "./relative-time";

type Tab = "all" | "unread";

const NotificationItem = ({
  notification,
  onRead,
}: {
  notification: AppNotification;
  onRead: (id: string) => void;
}) => {
  const isUnread = !notification.isRead;

  return (
    <button
      type="button"
      onClick={() => isUnread && onRead(notification.id)}
      className={clsx(
        "w-full text-left flex items-start gap-3 p-4 rounded-lg transition-colors",
        isUnread
          ? "bg-[#F4F3FF] hover:bg-[#EBE9FF] cursor-pointer"
          : "bg-white hover:bg-[#F9FAFB]"
      )}
    >
      <span
        className={clsx(
          "flex-shrink-0 size-9 rounded-full flex items-center justify-center",
          isUnread
            ? "bg-[#4F46E5] text-white"
            : "bg-[#F2F4F7] text-[#667085]"
        )}
      >
        <Notification size={18} variant={isUnread ? "Bold" : "Linear"} />
      </span>

      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <span
            className={clsx(
              "text-sm leading-snug",
              isUnread
                ? "font-semibold text-[#101828]"
                : "font-medium text-[#344054]"
            )}
          >
            {notification.title}
          </span>
          {isUnread && (
            <span className="mt-1 size-2 rounded-full bg-[#4F46E5] flex-shrink-0" />
          )}
        </div>
        <p className="text-xs text-[#667085] leading-relaxed">
          {notification.message}
        </p>
        <span className="text-[11px] text-[#98A2B3]">
          {formatRelativeTime(notification.createdAt)}
        </span>
      </div>
    </button>
  );
};

export const NotificationDrawer = () => {
  const { closeDrawer } = useDrawerContext();
  const { data, isLoading, isError } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const [tab, setTab] = useState<Tab>("all");

  const list = useMemo(() => data ?? [], [data]);
  const unreadCount = useMemo(
    () => list.filter((n) => !n.isRead).length,
    [list]
  );

  const filtered = useMemo(
    () => (tab === "unread" ? list.filter((n) => !n.isRead) : list),
    [list, tab]
  );

  return (
    <div className="flex flex-col h-full bg-white">
      <header className="flex items-start justify-between p-5 border-b border-[#F2F4F7]">
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-[#101828]">
              Notifications
            </h3>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F4F3FF] text-[#4F46E5]">
                {unreadCount} new
              </span>
            )}
          </span>
          <p className="text-xs text-[#667085]">
            Activity on your receipts, withdrawals and trades.
          </p>
        </div>
        <button
          type="button"
          onClick={closeDrawer}
          className="p-1 hover:bg-[#F3F4F6] rounded-md transition-colors"
          aria-label="Close notifications"
        >
          <CloseCircle size={20} color="#667085" />
        </button>
      </header>

      <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-[#F2F4F7]">
        <div className="flex items-center gap-2 bg-[#F9FAFB] rounded-lg p-1">
          <button
            type="button"
            onClick={() => setTab("all")}
            className={clsx(
              "px-3 py-1 text-xs font-medium rounded-md transition-colors",
              tab === "all"
                ? "bg-white text-[#101828] shadow-sm"
                : "text-[#667085]"
            )}
          >
            All ({list.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("unread")}
            className={clsx(
              "px-3 py-1 text-xs font-medium rounded-md transition-colors",
              tab === "unread"
                ? "bg-white text-[#101828] shadow-sm"
                : "text-[#667085]"
            )}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <button
          type="button"
          disabled={unreadCount === 0 || markAll.isPending}
          onClick={() => markAll.mutate()}
          className="flex items-center gap-1.5 text-xs font-medium text-[#4F46E5] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <TickCircle size={14} variant="Bold" />
          Mark all as read
        </button>
      </div>

      <div className="flex-1 overflow-auto p-3">
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} height={72} radius="md" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            tone="error"
            compact
            title="Couldn't load notifications"
            description="We hit a snag fetching your notifications."
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            compact
            title={
              tab === "unread"
                ? "You're all caught up"
                : "No notifications yet"
            }
            description={
              tab === "unread"
                ? "Nothing new to read right now."
                : "You'll see updates about your receipts and trades here."
            }
          />
        ) : (
          <div className="flex flex-col gap-1">
            {filtered.map((n) => (
              <NotificationItem
                key={n.id}
                notification={n}
                onRead={(id) => markRead.mutate(id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
