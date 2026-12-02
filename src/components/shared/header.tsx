"use client";

import Breadcrumbs from "./bread-crumbs";
import { HeaderMenu } from "./header-menu";
import { RoleSwitcher } from "./role-switcher";
import { MobileNav } from "./sidebar";
import { NotificationBell } from "../notifications/notification-bell";
import { CommandPalette } from "./command-palette";

export const Header = () => (
  <header className="flex h-14 w-full shrink-0 items-center justify-between gap-4 border-b border-gray-200 bg-white px-3 sm:px-5 xl:px-6">
    <div className="flex min-w-0 items-center gap-2">
      <MobileNav />
      <Breadcrumbs />
    </div>
    <div className="flex items-center gap-2">
      <CommandPalette />
      <RoleSwitcher />
      <NotificationBell />
      <HeaderMenu />
    </div>
  </header>
);
