"use client";

import { Skeleton } from "@mantine/core";

import { useAuth } from "../../contexts/auth-context";
import { getRoleDisplayName, UserRole } from "../../types/auth";
import { Select } from "../ui/mantine/select";

const ROLE_TONE: Record<UserRole, { bg: string; text: string; ring: string }> = {
  [UserRole.CLIENT]: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#E9D7FE]",
  },
  [UserRole.WAREHOUSE_MANAGER]: {
    bg: "bg-[#EFF8FF]",
    text: "text-[#175CD3]",
    ring: "ring-[#B2DDFF]",
  },
  [UserRole.TENANT_ADMIN]: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
  },
  [UserRole.FINANCIER]: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
  },
  [UserRole.GLOBAL_ADMIN]: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#FECDCA]",
  },
};

export const RoleSwitcher = () => {
  const { user, updateUser, isLoading } = useAuth();

  if (isLoading) {
    return <Skeleton height={32} width={160} radius="md" />;
  }

  if (!user) return null;

  const roles = user.roles && user.roles.length > 0 ? user.roles : [user.role];

  // Single role → static tag.
  if (roles.length <= 1) {
    const tone = ROLE_TONE[user.role] ?? ROLE_TONE[UserRole.CLIENT];
    return (
      <span
        className={`px-3 py-1.5 rounded-full text-xs font-semibold ring-1 ring-inset ${tone.bg} ${tone.text} ${tone.ring}`}
      >
        {getRoleDisplayName(user.role)}
      </span>
    );
  }

  // Multi-role → real selector.
  const handleRoleChange = (value: string | null) => {
    if (!value) return;
    updateUser({ ...user, role: value as UserRole });
  };

  const data = roles.map((r) => ({
    value: r,
    label: getRoleDisplayName(r),
  }));

  return (
    <Select
      placeholder="Select role"
      value={user.role}
      onChange={handleRoleChange}
      data={data}
      allowDeselect={false}
      classNames={{
        root: "min-w-[180px]",
        dropdown: "text-black",
      }}
    />
  );
};
