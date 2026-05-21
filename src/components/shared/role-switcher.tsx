"use client";

import { Menu, Skeleton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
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

type RoleTone = {
  bg: string;
  text: string;
  ring: string;
  iconBg: string;
  iconColor: string;
  dot: string;
};

const ROLE_TONE: Record<UserRole, RoleTone> = {
  [UserRole.CLIENT]: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#E9D7FE]",
    iconBg: "bg-[#F4F3FF]",
    iconColor: "#5925DC",
    dot: "bg-[#7a4cff]",
  },
  [UserRole.WAREHOUSE_MANAGER]: {
    bg: "bg-[#EFF8FF]",
    text: "text-[#175CD3]",
    ring: "ring-[#B2DDFF]",
    iconBg: "bg-[#EFF8FF]",
    iconColor: "#175CD3",
    dot: "bg-[#175CD3]",
  },
  [UserRole.TENANT_ADMIN]: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
    iconBg: "bg-[#FFFAEB]",
    iconColor: "#B54708",
    dot: "bg-[#F79009]",
  },
  [UserRole.FINANCIER]: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
    iconBg: "bg-[#ECFDF3]",
    iconColor: "#067647",
    dot: "bg-[#12B76A]",
  },
  [UserRole.GLOBAL_ADMIN]: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#FECDCA]",
    iconBg: "bg-[#FEF3F2]",
    iconColor: "#B42318",
    dot: "bg-[#F04438]",
  },
};

const ROLE_ICON: Record<
  UserRole,
  React.ComponentType<{
    size?: number;
    color?: string;
    variant?: "Bold" | "Linear";
  }>
> = {
  [UserRole.CLIENT]: Box1,
  [UserRole.WAREHOUSE_MANAGER]: Building,
  [UserRole.TENANT_ADMIN]: UserTick,
  [UserRole.FINANCIER]: Bank,
  [UserRole.GLOBAL_ADMIN]: ShieldTick,
};

const RoleIcon = ({
  role,
  size = 14,
  color = "currentColor",
  variant = "Bold",
}: {
  role: UserRole;
  size?: number;
  color?: string;
  variant?: "Bold" | "Linear";
}) => {
  const Icon = ROLE_ICON[role] ?? Box1;
  return <Icon size={size} color={color} variant={variant} />;
};

export const RoleSwitcher = () => {
  const { user, updateUser, isLoading } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [opened, { toggle, close }] = useDisclosure(false);

  if (isLoading) {
    return <Skeleton height={32} width={160} radius="md" />;
  }

  if (!user) return null;

  const roles = user.roles && user.roles.length > 0 ? user.roles : [user.role];
  const activeTone = ROLE_TONE[user.role] ?? ROLE_TONE[UserRole.CLIENT];

  // Single role → static, non-interactive pill.
  if (roles.length <= 1) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold ring-1 ring-inset ${activeTone.bg} ${activeTone.text} ${activeTone.ring}`}
      >
        <RoleIcon role={user.role} size={12} color={activeTone.iconColor} />
        {getRoleDisplayName(user.role)}
      </span>
    );
  }

  // Multi-role → modern dropdown trigger.
  const handleRoleChange = (value: UserRole) => {
    close();
    if (value === user.role) return;
    updateUser({ ...user, role: value });
    // The X-Active-Role header changes with the persona, so cached responses
    // for the previous persona are now stale (or worse, leaked admin data).
    // Drop them all and let the new persona refetch its own scoped slice.
    queryClient.clear();
    router.push("/dashboard");
  };

  return (
    <Menu
      opened={opened}
      width={280}
      onChange={toggle}
      position="bottom-end"
      offset={8}
      classNames={{
        dropdown:
          "!p-0 !rounded-xl !overflow-hidden !shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25),0_4px_12px_rgba(16,24,40,0.04)] !border !border-gray-100",
      }}
      transitionProps={{ transition: "pop", duration: 180 }}
    >
      <Menu.Target>
        <button
          type="button"
          aria-label="Switch role"
          className={`group inline-flex items-center gap-2 pl-2.5 pr-2 py-1.5 rounded-full ring-1 ring-inset cursor-pointer transition-all duration-150 hover:shadow-[0_2px_8px_-2px_rgba(16,24,40,0.12)] ${activeTone.bg} ${activeTone.text} ${activeTone.ring}`}
        >
          <span
            className={`relative inline-flex items-center justify-center w-5 h-5 rounded-full bg-white/70 ring-1 ring-inset ${activeTone.ring}`}
          >
            <RoleIcon role={user.role} size={11} color={activeTone.iconColor} />
            <span
              className={`absolute -top-0.5 -right-0.5 inline-flex h-1.5 w-1.5 rounded-full ${activeTone.dot} ring-2 ring-white`}
            />
          </span>
          <span className="text-xs font-semibold tracking-tight">
            {getRoleDisplayName(user.role)}
          </span>
          <ArrowDown2
            size={12}
            color="currentColor"
            className={`transition-transform duration-200 ${
              opened ? "rotate-180" : "rotate-0"
            }`}
          />
        </button>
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
          <div className="relative flex flex-col gap-0.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
              Switch role
            </span>
            <span className="text-[13px] font-semibold text-white/95 tracking-tight">
              {roles.length} roles available
            </span>
          </div>
        </div>

        {/* Role list */}
        <div className="py-1.5 px-1">
          {roles.map((r) => {
            const tone = ROLE_TONE[r] ?? ROLE_TONE[UserRole.CLIENT];
            const isActive = r === user.role;
            return (
              <button
                key={r}
                type="button"
                onClick={() => handleRoleChange(r)}
                className={`group flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg transition-colors text-left ${
                  isActive ? `${tone.bg}` : "hover:bg-gray-50"
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-lg ring-1 ring-inset ${tone.bg} ${tone.ring}`}
                  style={{ color: tone.iconColor }}
                >
                  <RoleIcon role={r} size={16} color="currentColor" />
                </span>
                <span className="flex-1 min-w-0 flex flex-col leading-tight">
                  <span
                    className={`text-[13px] font-semibold tracking-tight truncate ${
                      isActive ? tone.text : "text-[#101828]"
                    }`}
                  >
                    {getRoleDisplayName(r)}
                  </span>
                  <span className="text-[11px] text-[#667085] truncate">
                    {isActive ? "Currently active" : "Switch to this role"}
                  </span>
                </span>
                {isActive ? (
                  <TickCircle
                    size={18}
                    color={tone.iconColor}
                    variant="Bold"
                    className="flex-shrink-0"
                  />
                ) : (
                  <span className="flex-shrink-0 w-4 h-4 rounded-full border border-gray-200 group-hover:border-gray-300 transition-colors" />
                )}
              </button>
            );
          })}
        </div>

        <div className="px-4 py-2 border-t border-gray-100 bg-gray-50/60">
          <p className="text-[10px] text-[#667085] leading-relaxed">
            Switching roles takes you to that role&apos;s dashboard.
          </p>
        </div>
      </Menu.Dropdown>
    </Menu>
  );
};
