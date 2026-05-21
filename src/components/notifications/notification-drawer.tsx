"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { Skeleton } from "@mantine/core";
import {
  CloseCircle,
  Notification,
  NotificationBing,
  TickCircle,
} from "iconsax-reactjs";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

import { useNotifications } from "../../hooks/notifications/use-notifications";
import { useMarkNotificationRead } from "../../hooks/notifications/use-mark-notification-read";
import { useMarkAllNotificationsRead } from "../../hooks/notifications/use-mark-all-notifications-read";
import { useDrawerContext } from "../providers/drawer-provider";
import { AppNotification } from "../../api/types/notifications";
import { EmptyState } from "../shared/empty-state";
import { formatRelativeTime } from "./relative-time";

type Tab = "all" | "unread";

/** Map the backend's `relatedEntityType` to the in-app route. `null` means
 *  the notification is still marked-read on click but doesn't navigate. */
const deepLinkFor = (n: AppNotification): string | null => {
  const id = n.relatedEntityId;
  if (!id) return null;
  switch (n.relatedEntityType) {
    case "receipt":
      return `/receipt-management?receipt=${encodeURIComponent(id)}`;
    case "withdrawal":
      return `/withdrawal-management?id=${encodeURIComponent(id)}`;
    case "loan":
      return `/loan?id=${encodeURIComponent(id)}`;
    case "trade":
      return `/trade-commodity?id=${encodeURIComponent(id)}`;
    case "client":
      return `/clients/${encodeURIComponent(id)}`;
    default:
      return null;
  }
};

const NotificationItem = ({
  notification,
  onActivate,
}: {
  notification: AppNotification;
  onActivate: (notification: AppNotification) => void;
}) => {
  const isUnread = !notification.isRead;

  return (
    <motion.button
      type="button"
      onClick={() => onActivate(notification)}
      variants={{
        hidden: { opacity: 0, y: 6 },
        show: { opacity: 1, y: 0 },
      }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ x: 2 }}
      className={clsx(
        "relative w-full text-left flex items-start gap-3 p-3.5 rounded-xl transition-colors overflow-hidden",
        isUnread
          ? "bg-gradient-to-br from-[#F4F3FF] via-white to-[#EEF2FF] border border-[#E0DDFF] hover:border-[#7a4cff]/30 cursor-pointer"
          : "bg-white border border-gray-100 hover:bg-[#FAFAFB]"
      )}
    >
      {isUnread && (
        <span
          aria-hidden
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-7 w-1 rounded-r-full bg-gradient-to-b from-[#3850d9] to-[#7a4cff]"
        />
      )}
      <span
        className={clsx(
          "flex-shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-xl",
          isUnread
            ? "bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] text-white shadow-[0_6px_16px_-6px_rgba(74,58,255,0.5)]"
            : "bg-gray-100 text-[#667085]"
        )}
      >
        <Notification size={16} variant={isUnread ? "Bold" : "Linear"} />
      </span>

      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <span
            className={clsx(
              "text-sm leading-snug tracking-tight",
              isUnread
                ? "font-bold text-[#101828]"
                : "font-semibold text-[#344054]"
            )}
          >
            {notification.title}
          </span>
          {isUnread && (
            <span className="relative mt-1.5 flex h-2 w-2 flex-shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#7a4cff] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gradient-to-br from-[#3850d9] to-[#7a4cff]" />
            </span>
          )}
        </div>
        <p className="text-xs text-[#475467] leading-relaxed">
          {notification.message}
        </p>
        <span className="text-[10px] font-semibold text-[#98A2B3] uppercase tracking-wider">
          {formatRelativeTime(notification.createdAt)}
        </span>
      </div>
    </motion.button>
  );
};

export const NotificationDrawer = () => {
  const { closeDrawer } = useDrawerContext();
  const router = useRouter();
  // Full feed — page 1, 20 rows. Bell handles its own polled unread query.
  const { data, isLoading, isError } = useNotifications({ page: 1, limit: 20 });
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const [tab, setTab] = useState<Tab>("all");

  const list = useMemo(() => data?.items ?? [], [data]);
  const unreadCount = data?.meta.unreadCount ?? 0;

  const filtered = useMemo(
    () => (tab === "unread" ? list.filter((n) => !n.isRead) : list),
    [list, tab]
  );

  const TABS: { value: Tab; label: string; count: number }[] = [
    { value: "all", label: "All", count: data?.meta.total ?? list.length },
    { value: "unread", label: "Unread", count: unreadCount },
  ];

  const handleActivate = (n: AppNotification) => {
    if (!n.isRead) markRead.mutate(n.id);
    const href = deepLinkFor(n);
    if (href) {
      closeDrawer();
      router.push(href);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Gradient hero header */}
      <header
        className="relative overflow-hidden p-5 text-white"
        style={{
          backgroundImage:
            "radial-gradient(at 18% 22%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 82% 78%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              <NotificationBing size={20} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold tracking-tight">
                  Notifications
                </h3>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/15 border border-white/25 backdrop-blur tabular-nums">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
                    </span>
                    {unreadCount} new
                  </span>
                )}
              </div>
              <p className="text-xs text-white/75">
                Activity on your receipts, withdrawals and trades.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="p-1.5 rounded-lg bg-white/10 border border-white/15 backdrop-blur hover:bg-white/20 transition-colors cursor-pointer"
            aria-label="Close notifications"
          >
            <CloseCircle size={18} color="#fff" />
          </button>
        </div>
      </header>

      {/* Tabs row */}
      <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-white via-[#FAFAFC] to-[#F4F3FF]/30">
        <div className="flex items-center gap-1 bg-white/80 backdrop-blur border border-gray-200/70 rounded-xl p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {TABS.map((t) => {
            const active = tab === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setTab(t.value)}
                className={clsx(
                  "relative px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5",
                  active ? "text-white" : "text-[#667085] hover:text-[#344054]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="notif-tab-pill"
                    className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{t.label}</span>
                <span
                  className={clsx(
                    "relative z-10 inline-flex items-center justify-center min-w-[18px] h-[16px] px-1 text-[9px] font-bold rounded-full tabular-nums",
                    active
                      ? "bg-white/25 text-white border border-white/30"
                      : "bg-gray-100 text-[#475467] border border-gray-200/60"
                  )}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={unreadCount === 0 || markAll.isPending}
          onClick={() => markAll.mutate()}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#3850d9] hover:bg-[#F4F3FF] px-2 py-1 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <TickCircle size={14} variant="Bold" />
          Mark all as read
        </button>
      </div>

      <div className="flex-1 overflow-auto p-3">
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} height={80} radius="md" />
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
          <motion.div
            key={tab}
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.04 } },
            }}
            className="flex flex-col gap-2"
          >
            {filtered.map((n) => (
              <NotificationItem
                key={n.id}
                notification={n}
                onActivate={handleActivate}
              />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
};
