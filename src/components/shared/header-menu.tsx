"use client";

import { Avatar, Menu } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { ArrowDown2, LogoutCurve, User } from "iconsax-reactjs";
import Link from "next/link";
import { useAuth } from "../../contexts/auth-context";
import { getUserFullName } from "../../types/auth";
import { useRouter } from "next/navigation";

export const HeaderMenu = () => {
  const [opened, { toggle }] = useDisclosure(false);
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/sign-in");
  };

  // Default values if user is not loaded
  const displayName = user ? getUserFullName(user) : "Guest User";
  const displayEmail = user?.email || "guest@example.com";

  return (
    <Menu
      opened={opened}
      width={240}
      onChange={toggle}
      position="bottom-end"
      offset={8}
      classNames={{
        dropdown:
          "!p-0 !rounded-xl !overflow-hidden !shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25),0_4px_12px_rgba(16,24,40,0.04)] !border !border-gray-100",
        item: "!px-3 !py-2.5 hover:!bg-[#F4F3FF] !rounded-lg !mx-1 !my-0.5 transition-colors",
      }}
      transitionProps={{ transition: "pop", duration: 180 }}
    >
      <Menu.Target>
        <div className="flex items-center gap-2 pl-3 pr-2 py-1.5 cursor-pointer rounded-xl border border-gray-100 bg-white hover:border-[#E0DDFF] hover:bg-gradient-to-br hover:from-[#FBFAFF] hover:to-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <Avatar
            color="indigo"
            size={28}
            radius="xl"
            className="ring-2 ring-white shadow-[0_2px_8px_-2px_rgba(56,80,217,0.4)]"
          >
            {(displayName?.[0] ?? "U").toUpperCase()}
          </Avatar>
          <div className="hidden md:flex flex-col leading-tight">
            <span className="text-[13px] font-semibold text-[#101828] tracking-tight">
              {displayName}
            </span>
            <span className="text-[11px] text-[#667085] truncate max-w-[160px]">
              {displayEmail}
            </span>
          </div>
          <ArrowDown2
            size={14}
            color="#667085"
            className="hidden md:block ml-1"
          />
        </div>
      </Menu.Target>
      <Menu.Dropdown>
        {/* Header band */}
        <div
          className="relative px-4 py-3 text-white overflow-hidden"
          style={{
            backgroundImage:
              "radial-gradient(at 18% 22%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 82% 78%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-12 -right-8 w-32 h-32 rounded-full bg-[#7a4cff]/30 blur-3xl" />
          <div className="relative flex items-center gap-2.5">
            <Avatar size={36} radius="xl" color="indigo">
              {(displayName?.[0] ?? "U").toUpperCase()}
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold tracking-tight truncate">
                {displayName}
              </span>
              <span className="text-[11px] text-white/75 truncate">
                {displayEmail}
              </span>
            </div>
          </div>
        </div>

        <div className="py-1">
          <Menu.Item>
            <Link
              href="/profile"
              className="flex items-center gap-2.5 w-full"
            >
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#F4F3FF] text-[#3850d9]">
                <User size={16} color="currentColor" variant="Bold" />
              </span>
              <span className="text-[13px] font-semibold text-[#101828]">
                Profile
              </span>
            </Link>
          </Menu.Item>
          <Menu.Item onClick={handleLogout}>
            <span className="flex items-center gap-2.5 w-full">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#FEF3F2] text-[#B42318]">
                <LogoutCurve size={16} color="currentColor" variant="Bold" />
              </span>
              <span className="text-[13px] font-semibold text-[#101828]">
                Logout
              </span>
            </span>
          </Menu.Item>
        </div>
      </Menu.Dropdown>
    </Menu>
  );
};
