"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { CloseButton, Skeleton } from "@mantine/core";
import {
  Bank,
  Notification,
  NotificationBing,
  ShieldSecurity,
  TickCircle,
} from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import { useNotificationFeed } from "../../hooks/notifications/use-notifications";
import { useMarkNotificationRead } from "../../hooks/notifications/use-mark-notification-read";
import { useMarkAllNotificationsRead } from "../../hooks/notifications/use-mark-all-notifications-read";
import { useDrawerContext } from "../providers/drawer-provider";
import { AppNotification } from "../../api/types/notifications";
import { useAuth } from "../../contexts/auth-context";
import { SECURITY_NOTICES, notificationLink } from "../../lib/deep-links";
import { EmptyState } from "../shared/empty-state";
import { formatRelativeTime } from "./relative-time";
import { Button } from "../ui/mantine/button";
import { brand, gray, semantic } from "../ui/tokens";

type Tab = "all" | "unread";

const NotificationItem = ({
  notification,
  onActivate,
}: {
  notification: AppNotification;
  onActivate: (notification: AppNotification) => void;
}) => {
  const isUnread = !notification.isRead;
  // Someone changed where this client's money goes, or their sign-in, PIN,
  // two-factor or email: it must stand out, in case they didn't do it.
  const alert =
    notification.type === "BANK_DETAILS_CHANGED" ||
    notification.type === "CONTACT_EMAIL_CHANGED" ||
    notification.type === "CLIENT_ATTACHED" ||
    SECURITY_NOTICES.has(notification.type ?? "");
  const Icon = alert
    ? ShieldSecurity
    : notification.type === "PAYMENT_ACCOUNT_CHANGED"
      ? Bank
      : Notification;

  return (
    <button
      type="button"
      onClick={() => onActivate(notification)}
      className={clsx(
        "relative flex w-full cursor-pointer items-start gap-3 px-5 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600/30",
        alert
          ? "border-l-4 border-warning-400 bg-warning-50 hover:bg-warning-100/60"
          : isUnread
            ? "bg-brand-25 hover:bg-brand-50"
            : "bg-white hover:bg-gray-50"
      )}
    >
      <span
        className={clsx(
          "inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full",
          alert ? "bg-warning-100" : isUnread ? "bg-brand-100" : "bg-gray-100"
        )}
      >
        <Icon
          size={16}
          color={
            alert ? semantic.warning[700] : isUnread ? brand[700] : gray[500]
          }
          variant={alert || isUnread ? "Bold" : "Linear"}
        />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-start justify-between gap-2">
          <span
            className={clsx(
              "text-sm leading-snug",
              isUnread
                ? "font-semibold text-gray-900"
                : "font-medium text-gray-700"
            )}
          >
            {notification.title}
          </span>
          {isUnread && (
            <span
              aria-label="Unread"
              className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-brand-600"
            />
          )}
        </div>
        <p className="text-sm text-gray-500">{notification.message}</p>
        {alert && (
          <p className="text-sm font-medium text-warning-800">
            Didn&apos;t ask for this change? Contact your warehouse straight
            away.
          </p>
        )}
        <span className="mt-1 text-xs text-gray-500">
          {formatRelativeTime(notification.createdAt)}
        </span>
      </div>
    </button>
  );
};

export const NotificationDrawer = () => {
  const { closeDrawer } = useDrawerContext();
  const router = useRouter();
  const { user } = useAuth();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const [tab, setTab] = useState<Tab>("all");
  // 20 at a time; Unread asks the server, so it isn't limited to what's
  // already loaded.
  const feed = useNotificationFeed(tab === "unread");
  const { data, isLoading, isError } = feed;

  const list = useMemo(
    () => (data?.pages ?? []).flatMap((p) => p.items),
    [data]
  );
  const meta = data?.pages[0]?.meta;
  const unreadCount = meta?.unreadCount ?? 0;

  const TABS: { value: Tab; label: string; count?: number }[] = [
    { value: "all", label: "All", count: tab === "all" ? meta?.total : undefined },
    { value: "unread", label: "Unread", count: unreadCount },
  ];

  const handleActivate = (n: AppNotification) => {
    if (!n.isRead) markRead.mutate(n.id);
    const href = notificationLink(n, user?.role);
    if (href) {
      closeDrawer();
      router.push(href);
    }
  };

  return (
    <div className="flex h-full flex-col bg-white">
      <header className="flex flex-shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-5 py-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-gray-900">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 tabular-nums">
                {unreadCount} new
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500">
            Activity on your receipts, withdrawals and trades.
          </p>
        </div>
        <CloseButton
          onClick={closeDrawer}
          aria-label="Close notifications"
          size="md"
          radius="md"
          className="-mr-1 flex-shrink-0 !text-gray-500 hover:!bg-gray-100 hover:!text-gray-800"
        />
      </header>

      <div className="flex flex-shrink-0 flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-3">
        <div
          role="tablist"
          aria-label="Filter notifications"
          className="inline-flex items-center gap-0.5 rounded-lg bg-gray-100 p-0.5"
        >
          {TABS.map((t) => {
            const active = tab === t.value;
            return (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.value)}
                className={clsx(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30",
                  active
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-800"
                )}
              >
                {t.label}
                {typeof t.count === "number" && (
                  <span
                    className={clsx(
                      "inline-flex min-w-[18px] items-center justify-center rounded px-1 text-[11px] font-medium tabular-nums",
                      active
                        ? "bg-brand-50 text-brand-700"
                        : "bg-gray-200/70 text-gray-600"
                    )}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <Button
          variant="subtle"
          size="xs"
          disabled={unreadCount === 0 || markAll.isPending}
          onClick={() => markAll.mutate()}
          leftSection={<TickCircle size={14} color="currentColor" />}
        >
          Mark all as read
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="flex flex-col divide-y divide-gray-100">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-start gap-3 px-5 py-4">
                <Skeleton height={32} width={32} circle />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton height={12} width="55%" radius="sm" />
                  <Skeleton height={10} width="90%" radius="sm" />
                  <Skeleton height={8} width="25%" radius="sm" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            tone="error"
            title="Couldn't load notifications"
            description="We hit a snag fetching your notifications."
            action={
              <Button
                variant="default"
                size="sm"
                onClick={() => feed.refetch()}
                loading={feed.isRefetching}
              >
                Try again
              </Button>
            }
          />
        ) : list.length === 0 ? (
          <EmptyState
            icon={<NotificationBing size={20} color={gray[500]} />}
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
          <div className="flex flex-col">
            <div role="list" className="flex flex-col divide-y divide-gray-100">
              {list.map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  onActivate={handleActivate}
                />
              ))}
            </div>
            {feed.hasNextPage && (
              <div className="flex justify-center border-t border-gray-100 px-5 py-4">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => feed.fetchNextPage()}
                  loading={feed.isFetchingNextPage}
                >
                  Show more
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
