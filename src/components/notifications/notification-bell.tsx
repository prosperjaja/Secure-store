"use client";

import { NotificationBing } from "iconsax-reactjs";
import { motion } from "framer-motion";

import { useDrawerContext } from "../providers/drawer-provider";
import { useUnreadNotifications } from "../../hooks/notifications/use-notifications";
import { NotificationDrawer } from "./notification-drawer";

export const NotificationBell = () => {
  const { openDrawer } = useDrawerContext();
  // Backend ships the count directly on `meta.unreadCount` — no client-side
  // filtering. Polled every 30s by the hook so the badge stays current.
  const { data } = useUnreadNotifications();
  const unread = data?.meta.unreadCount ?? 0;
  const hasUnread = unread > 0;

  const handleClick = () => {
    openDrawer({
      component: <NotificationDrawer />,
      size: 460,
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Open notifications"
      className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#172d71] hover:bg-[#F4F3FF] hover:text-[#5925DC] transition-colors duration-150 cursor-pointer"
    >
      <motion.span
        animate={hasUnread ? { rotate: [0, -8, 8, -6, 6, 0] } : { rotate: 0 }}
        transition={{
          duration: 0.8,
          repeat: hasUnread ? Infinity : 0,
          repeatDelay: 4,
          ease: "easeInOut",
        }}
        className="inline-flex"
      >
        <NotificationBing
          size={18}
          color="currentColor"
          variant={hasUnread ? "Bold" : "Linear"}
        />
      </motion.span>
      {hasUnread && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-gradient-to-br from-[#F04438] to-[#D92D20] text-white text-[10px] font-bold flex items-center justify-center leading-none ring-2 ring-white shadow-[0_2px_6px_-1px_rgba(240,68,56,0.5)]">
          <span className="absolute inset-0 rounded-full bg-[#F04438] animate-ping opacity-50" />
          <span className="relative tabular-nums">
            {unread > 99 ? "99+" : unread}
          </span>
        </span>
      )}
    </button>
  );
};
