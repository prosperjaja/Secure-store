"use client";

import { IoMailOutline } from "react-icons/io5";

import Breadcrumbs from "./bread-crumbs";
import { HeaderMenu } from "./header-menu";
import { RoleSwitcher } from "./role-switcher";
import { NotificationBell } from "../notifications/notification-bell";

export const Header = () => {
  return (
    <header className="relative w-full px-4 py-3 flex items-center gap-5 justify-between bg-white/70 backdrop-blur-xl border-b border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <Breadcrumbs />
      <div className="flex items-center gap-3">
        <RoleSwitcher />
        <button
          type="button"
          aria-label="Open mailbox"
          className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#172d71] hover:bg-[#F4F3FF] hover:text-[#5925DC] transition-colors duration-150 cursor-pointer"
        >
          <IoMailOutline size={18} color="currentColor" />
        </button>
        <NotificationBell />
        <HeaderMenu />
      </div>
    </header>
  );
};
