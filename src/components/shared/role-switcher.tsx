"use client";

import clsx from "clsx";
import { Menu, Skeleton } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown2,
  Bank,
  Box1,
  Building,
  ShieldTick,
  TickCircle,
  UserTick,
} from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import { useAuth } from "../../contexts/auth-context";
import { getRoleDisplayName, UserRole } from "../../types/auth";
import { brand } from "../ui/tokens";

/*
 * One colour + icon per persona so the active role is recognisable at a
 * glance. Classes are spelled out so Tailwind can see them.
 *   chip — pill tint, ring and label · hover — tint when switchable
 *   · badge — gradient icon disc
 */
const ROLE_STYLE: Record<
  UserRole,
  { chip: string; hover: string; badge: string; icon: typeof Box1 }
> = {
  [UserRole.CLIENT]: {
    chip: "bg-brand-50 text-brand-800 ring-brand-200",
    hover: "hover:bg-brand-100/70",
    badge: "from-brand-500 to-brand-700",
    icon: Box1,
  },
  [UserRole.WAREHOUSE_MANAGER]: {
    chip: "bg-info-50 text-info-800 ring-info-200",
    hover: "hover:bg-info-100/70",
    badge: "from-info-400 to-info-600",
    icon: Building,
  },
  [UserRole.TENANT_ADMIN]: {
    chip: "bg-gold-50 text-gold-700 ring-gold-200",
    hover: "hover:bg-gold-100/70",
    badge: "from-gold-400 to-gold-600",
    icon: UserTick,
  },
  [UserRole.FINANCIER]: {
    chip: "bg-financed-50 text-financed-700 ring-financed-500/25",
    hover: "hover:bg-financed-50/70",
    badge: "from-financed-500 to-financed-700",
    icon: Bank,
  },
  [UserRole.GLOBAL_ADMIN]: {
    chip: "bg-danger-50 text-danger-700 ring-danger-200",
    hover: "hover:bg-danger-100/70",
    badge: "from-danger-400 to-danger-600",
    icon: ShieldTick,
  },
};

const styleFor = (role: UserRole) =>
  ROLE_STYLE[role] ?? ROLE_STYLE[UserRole.CLIENT];

/** Gradient disc carrying the role's icon. */
export const RoleBadge = ({ role, size = 20 }: { role: UserRole; size?: number }) => {
  const s = styleFor(role);
  return (
    <span
      className={clsx(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br shadow-sm ring-2 ring-white",
        s.badge
      )}
      style={{ width: size, height: size }}
    >
      <s.icon size={Math.round(size * 0.55)} color="#fff" variant="Bold" />
    </span>
  );
};

const chipClass = (role: UserRole, interactive: boolean) =>
  clsx(
    "hidden h-8 items-center gap-2 rounded-full py-1 pl-1 pr-3 text-xs font-semibold ring-1 ring-inset transition-colors sm:inline-flex",
    styleFor(role).chip,
    interactive && styleFor(role).hover
  );

/**
 * The roles this person can act as, and a switch that opens the new
 * role's dashboard. Shared by the header chip and, on phones, the account
 * menu (R-23).
 */
export const useRoleSwitch = () => {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const roles = user ? (user.roles?.length ? user.roles : [user.role]) : [];

  const switchTo = (role: UserRole) => {
    if (!user || role === user.role) return;
    updateUser({ ...user, role });
    // X-Active-Role changes with the persona, so every cached response
    // belongs to the previous persona (and may be admin-scoped). Drop them
    // and let the new persona refetch its own slice.
    queryClient.clear();
    router.push("/dashboard");
  };

  return { roles, active: user?.role, switchTo };
};

export const RoleSwitcher = () => {
  const { user, isLoading } = useAuth();
  const { roles, switchTo } = useRoleSwitch();

  if (isLoading) return <Skeleton height={32} width={150} radius="xl" />;
  if (!user) return null;

  // Single role: a static, role-tinted chip.
  if (roles.length <= 1) {
    return (
      <span className={chipClass(user.role, false)}>
        <RoleBadge role={user.role} />
        {getRoleDisplayName(user.role)}
      </span>
    );
  }

  return (
    <Menu
      position="bottom-end"
      width={260}
      offset={8}
      radius="lg"
      transitionProps={{ transition: "pop-top-right", duration: 160 }}
    >
      <Menu.Target>
        <button
          type="button"
          aria-label={`Acting as ${getRoleDisplayName(user.role)}. Switch role`}
          className={clsx(chipClass(user.role, true), "group")}
        >
          <RoleBadge role={user.role} />
          {getRoleDisplayName(user.role)}
          <ArrowDown2
            size={12}
            color="currentColor"
            className="opacity-70 transition-transform duration-200 group-data-[expanded=true]:rotate-180"
          />
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>Act as</Menu.Label>
        {roles.map((r) => (
          <Menu.Item
            key={r}
            onClick={() => switchTo(r)}
            className="!rounded-lg !py-2"
            leftSection={<RoleBadge role={r} size={24} />}
            rightSection={
              r === user.role ? (
                <TickCircle size={16} color={brand[600]} variant="Bold" />
              ) : null
            }
          >
            <span className="text-sm font-medium text-gray-900">
              {getRoleDisplayName(r)}
            </span>
          </Menu.Item>
        ))}
        <Menu.Divider />
        <p className="px-3 pb-1.5 pt-1 text-xs text-gray-500">
          Switching opens that role&apos;s dashboard.
        </p>
      </Menu.Dropdown>
    </Menu>
  );
};
