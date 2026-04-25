"use client";

import { NotificationBing } from "iconsax-reactjs";

import { useDrawerContext } from "../providers/drawer-provider";
import { useNotifications } from "../../hooks/notifications/use-notifications";
import { NotificationDrawer } from "./notification-drawer";

export const NotificationBell = () => {
  const { openDrawer } = useDrawerContext();
  const { data } = useNotifications();

  const unread = (data ?? []).filter((n) => !n.isRead).length;

  const handleClick = () => {
    openDrawer({
      component: <NotificationDrawer />,
      size: 420,
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Open notifications"
      className="relative p-1 cursor-pointer rounded-md hover:bg-white/40 transition-colors"
    >
      <NotificationBing size={18} color="#172d71" />
      {unread > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#F04438] text-white text-[10px] font-semibold flex items-center justify-center leading-none">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
};
