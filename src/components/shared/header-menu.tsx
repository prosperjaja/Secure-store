"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu } from "@mantine/core";
import {
  ArrowDown2,
  LogoutCurve,
  Notification,
  ShieldTick,
  TickCircle,
  UserEdit,
} from "iconsax-reactjs";

import { useAuth } from "../../contexts/auth-context";
import { getRoleDisplayName, getUserFullName } from "../../types/auth";
import { PersonAvatar } from "./person-avatar";
import { RoleBadge, useRoleSwitch } from "./role-switcher";
import { brand, gray, semantic } from "../ui/tokens";

const LINKS = [
  {
    href: "/settings?tab=profile",
    label: "Profile",
    hint: "Name, photo and contact details",
    icon: UserEdit,
  },
  {
    href: "/settings?tab=security",
    label: "Security",
    hint: "Password, PIN and two-factor",
    icon: ShieldTick,
  },
  {
    href: "/settings?tab=notifications",
    label: "Notifications",
    hint: "Choose what you hear about",
    icon: Notification,
  },
];

export const HeaderMenu = () => {
  const { user, logout } = useAuth();
  const router = useRouter();
  const { roles, switchTo } = useRoleSwitch();

  if (!user) return null;
  const name = getUserFullName(user);

  const handleLogout = () => {
    logout();
    router.push("/sign-in");
  };

  return (
    <Menu
      position="bottom-end"
      width={296}
      offset={8}
      radius="lg"
      transitionProps={{ transition: "pop-top-right", duration: 160 }}
      classNames={{ dropdown: "!p-0 !overflow-hidden" }}
    >
      <Menu.Target>
        <button
          type="button"
          aria-label="Account menu"
          className="group flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 transition-colors hover:bg-gray-100 data-[expanded=true]:bg-gray-100"
        >
          <PersonAvatar src={user.profilePhotoUrl} name={name} size={32} />
          <span className="hidden max-w-[140px] truncate text-sm font-medium text-gray-800 md:block">
            {name}
          </span>
          <ArrowDown2
            size={14}
            color={gray[500]}
            className="hidden transition-transform duration-200 group-data-[expanded=true]:rotate-180 md:block"
          />
        </button>
      </Menu.Target>

      <Menu.Dropdown>
        {/* Identity header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-gold-50 px-4 py-4">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-brand-100/60 blur-2xl"
          />
          <div className="relative flex items-center gap-3">
            <PersonAvatar
              src={user.profilePhotoUrl}
              name={name}
              size={44}
              className="ring-2 ring-white shadow-sm"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900">
                {name}
              </p>
              <p className="truncate text-xs text-gray-500">{user.email}</p>
              <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-brand-800 ring-1 ring-inset ring-brand-200">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                {getRoleDisplayName(user.role)}
              </span>
            </div>
          </div>
        </div>

        <div className="p-1.5">
          {LINKS.map((l) => (
            <Menu.Item
              key={l.href}
              component={Link}
              href={l.href}
              className="!rounded-xl !px-2.5 !py-2"
              leftSection={
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50">
                  <l.icon size={18} color={brand[700]} />
                </span>
              }
            >
              <span className="block text-sm font-medium text-gray-900">
                {l.label}
              </span>
              <span className="block text-xs text-gray-500">{l.hint}</span>
            </Menu.Item>
          ))}
        </div>

        {/* The header's role chip is hidden on phones; switch here. */}
        {roles.length > 1 && (
          <div className="border-t border-gray-100 p-1.5 sm:hidden">
            <Menu.Label>Act as</Menu.Label>
            {roles.map((r) => (
              <Menu.Item
                key={r}
                onClick={() => switchTo(r)}
                className="!rounded-xl !px-2.5 !py-2"
                leftSection={<RoleBadge role={r} size={28} />}
                rightSection={
                  r === user.role ? (
                    <TickCircle size={16} color={brand[600]} variant="Bold" />
                  ) : null
                }
              >
                <span className="block text-sm font-medium text-gray-900">
                  {getRoleDisplayName(r)}
                </span>
              </Menu.Item>
            ))}
          </div>
        )}

        <div className="border-t border-gray-100 p-1.5">
          <Menu.Item
            onClick={handleLogout}
            className="!rounded-xl !px-2.5 !py-2 hover:!bg-danger-50"
            leftSection={
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-danger-50">
                <LogoutCurve size={18} color={semantic.danger[700]} />
              </span>
            }
          >
            <span className="block text-sm font-medium text-danger-700">
              Sign out
            </span>
            <span className="block text-xs text-gray-500">
              End your session on this device
            </span>
          </Menu.Item>
        </div>
      </Menu.Dropdown>
    </Menu>
  );
};
