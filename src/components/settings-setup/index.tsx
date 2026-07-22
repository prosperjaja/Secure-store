"use client";

import { useState } from "react";
import { ArrowLeft, Edit2, Setting2, User } from "iconsax-reactjs";
import { useRouter } from "next/navigation";
import { Avatar, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { motion } from "framer-motion";

import { Button } from "../ui/mantine/button";
import { ProfileEdit } from "./profile-edit";
import { WarehouseLocationSection } from "./warehouse-location-section";
import { ProfilePhoto } from "./profile-photo";
import { PasswordSettings } from "./password-settings";
import { NotificationsSettings } from "./notifications-settings";
import { IdCard } from "./id-card";
import { AuthedImage } from "../shared/authed-image";
import { useAuth } from "../../contexts/auth-context";
import { getRoleDisplayName, UserRole } from "../../types/auth";
import { useMyProfile } from "../../hooks/users/use-my-profile";
import { PreferenceSettings } from "./tenant-admin/preference-settings";
import { GradingSettings } from "./tenant-admin/grading-settings";
import { StorageFeeSettings } from "./tenant-admin/storage-fee-settings";
import { ApprovalSettings } from "./tenant-admin/approval-settings";
import { PledgeSettings } from "./financier/pledge-settings";

type MainTabValue =
  | "profile"
  | "password"
  | "notifications"
  | "preference"
  | "grading"
  | "storage-fee"
  | "approval"
  | "pledges";
type ProfileTabValue = "edit" | "profile-photo";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SettingsSetup = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading } = useMyProfile();

  const [activeMainTab, setActiveMainTab] = useState<MainTabValue>("profile");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [activeProfileTab, setActiveProfileTab] =
    useState<ProfileTabValue>("edit");

  const firstName = profile?.firstName ?? user?.firstName ?? "";
  const lastName = profile?.lastName ?? user?.lastName ?? "";
  const email = profile?.email ?? user?.email ?? "";
  const userId = profile?.id ?? user?.id ?? "—";
  const userRole = user?.role
    ? getRoleDisplayName(user.role)
    : "Client/Depositor";
  // Prefer the live /users/me projection over the auth context — both
  // carry the same shape after the rollout, but the profile query is what
  // refetches after a successful PATCH so it lands first.
  const profilePhotoUrl =
    profile?.profilePhotoUrl ?? user?.profilePhotoUrl ?? null;
  const initials =
    `${firstName.charAt(0) ?? ""}${lastName.charAt(0) ?? ""}`.toUpperCase() ||
    "•";

  const isTenantAdmin = user?.role === UserRole.TENANT_ADMIN;
  const isFinancier = user?.role === UserRole.FINANCIER;

  const baseTabs = [
    { value: "profile" as MainTabValue, label: "Profile" },
    { value: "password" as MainTabValue, label: "Password" },
    { value: "notifications" as MainTabValue, label: "Notifications" },
  ];

  const tenantAdminTabs = [
    ...baseTabs,
    { value: "preference" as MainTabValue, label: "Preference" },
    { value: "grading" as MainTabValue, label: "Grading" },
    { value: "storage-fee" as MainTabValue, label: "Storage fee" },
    { value: "approval" as MainTabValue, label: "Approval" },
  ];

  const financierTabs = [
    ...baseTabs,
    { value: "pledges" as MainTabValue, label: "Pledges" },
  ];

  const mainTabs = isTenantAdmin
    ? tenantAdminTabs
    : isFinancier
      ? financierTabs
      : baseTabs;

  return (
    <div className="relative flex-1 flex flex-col overflow-auto">
      {/* Decorative backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.3]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(15,23,42,0.06) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="absolute -top-40 -right-32 w-[480px] h-[480px] rounded-full bg-gradient-to-br from-[#7a4cff]/12 via-[#7a4cff]/6 to-transparent blur-3xl" />
        <div className="absolute -bottom-40 -left-32 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-[#3850d9]/12 via-[#3850d9]/6 to-transparent blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col gap-6 p-6">
        {/* Hero header */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="relative overflow-hidden rounded-2xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
          style={{
            backgroundImage:
              "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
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

          <div className="relative flex items-center gap-3">
            <button
              onClick={() => router.back()}
              aria-label="Go back"
              className="p-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur hover:bg-white/20 transition-colors cursor-pointer"
            >
              <ArrowLeft size={18} color="#fff" />
            </button>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              <Setting2 size={20} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
                Account
              </span>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                Settings
              </h1>
              <p className="text-xs text-white/75">
                Manage your account settings and preferences.
              </p>
            </div>
          </div>
        </motion.section>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease, delay: 0.1 }}
          className="bg-white border border-gray-100 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden"
        >
          {/* Main tabs */}
          <div className="flex items-center gap-1 bg-white/70 backdrop-blur border-b border-gray-100 px-4 py-2 overflow-x-auto">
            {mainTabs.map((tab) => {
              const active = activeMainTab === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => setActiveMainTab(tab.value)}
                  className={clsx(
                    "relative px-4 py-1.5 text-sm font-semibold rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap",
                    active ? "text-white" : "text-[#667085] hover:text-[#344054]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="settings-tabs-active-pill"
                      className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 32,
                      }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col">
            {activeMainTab === "profile" && (
              <div className="flex flex-col">
                {!isEditingProfile ? (
                  <>
                    {/* Profile cover banner */}
                    <div className="relative">
                      <div
                        className="h-44 relative overflow-hidden"
                        style={{
                          backgroundImage:
                            "radial-gradient(at 18% 22%, rgba(123,76,255,0.85) 0%, transparent 50%), radial-gradient(at 82% 78%, rgba(56,80,217,0.85) 0%, transparent 50%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
                        }}
                      >
                        <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
                        <div
                          aria-hidden
                          className="pointer-events-none absolute inset-0 opacity-[0.08]"
                          style={{
                            backgroundImage:
                              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
                            backgroundSize: "32px 32px",
                          }}
                        />
                      </div>
                      <div className="absolute -bottom-14 left-8 flex items-end gap-4">
                        {profilePhotoUrl ? (
                          <AuthedImage
                            src={profilePhotoUrl}
                            alt={`${firstName} ${lastName}`.trim() || "Profile"}
                            className="w-[120px] h-[120px] rounded-full object-cover border-4 border-white shadow-[0_8px_24px_-8px_rgba(16,24,40,0.25)] bg-white"
                            fallback={
                              <span className="text-2xl font-bold text-[#5925DC]">
                                {initials}
                              </span>
                            }
                          />
                        ) : (
                          <Avatar
                            size={120}
                            radius="50%"
                            color="indigo"
                            className="border-4 border-white shadow-[0_8px_24px_-8px_rgba(16,24,40,0.25)]"
                          >
                            {initials}
                          </Avatar>
                        )}
                        <div className="pb-2 flex flex-col gap-0.5">
                          <span className="text-base font-bold tracking-tight text-[#101828]">
                            {firstName} {lastName}
                          </span>
                          <span className="text-xs font-medium text-[#667085]">
                            {userRole}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="h-16" />

                    <div className="p-6">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                        {/* Left column: Details + (role-specific) warehouse
                            context stack. The two cards share the same
                            footprint so the right column's ID card stays
                            aligned with the Details header. */}
                        <div className="flex flex-col gap-6">
                          <div className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
                            <span
                              aria-hidden
                              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
                            />

                            <div className="flex items-center justify-between border-b border-dashed border-gray-200 pb-4">
                              <h2 className="text-base font-bold tracking-tight text-[#101828]">
                                Details
                              </h2>
                              <Button
                                variant="default"
                                leftSection={<Edit2 size={14} color="#3850d9" />}
                                classNames={{
                                  root: "!rounded-lg !border-[#E0DDFF] !bg-[#F4F3FF] hover:!bg-[#EEF2FF] !px-3 !py-1.5 transition-colors",
                                  label: "!text-[#3850d9] !font-semibold",
                                }}
                                onClick={() => setIsEditingProfile(true)}
                              >
                                Edit
                              </Button>
                            </div>

                            <div className="flex flex-col gap-4">
                              <DetailRow
                                label="First name"
                                value={firstName}
                                loading={profileLoading}
                              />
                              <DetailRow
                                label="Last name"
                                value={lastName}
                                loading={profileLoading}
                              />
                              <DetailRow
                                label="Email address"
                                value={email}
                                loading={profileLoading}
                              />
                              <DetailRow label="Role" value={userRole} />
                              <DetailRow
                                label="User ID"
                                value={userId}
                                loading={profileLoading}
                                mono
                              />
                            </div>
                          </div>

                          {/* Renders only for WM and CLIENT roles —
                              returns null for everyone else. */}
                          <WarehouseLocationSection />
                        </div>

                        <div>
                          <IdCard
                            firstName={firstName || "—"}
                            lastName={lastName || ""}
                            email={email}
                            phone="—"
                            clientId={userId}
                            role={userRole}
                            validUntil="31 Dec 2026"
                            avatarUrl={profilePhotoUrl}
                          />
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full">
                    <aside className="w-[260px] bg-gradient-to-b from-white via-[#FAFAFC] to-[#F4F3FF]/30 border-r border-gray-100 p-5 flex flex-col gap-3">
                      <h2 className="text-sm font-bold tracking-tight text-[#101828]">
                        Edit Profile
                      </h2>
                      <div className="flex flex-col gap-1">
                        {(
                          [
                            {
                              value: "edit" as ProfileTabValue,
                              label: "Edit",
                              icon: <Edit2 size={16} color="currentColor" />,
                            },
                            {
                              value: "profile-photo" as ProfileTabValue,
                              label: "Profile photo",
                              icon: <User size={16} color="currentColor" />,
                            },
                          ]
                        ).map((tab) => {
                          const active = activeProfileTab === tab.value;
                          return (
                            <button
                              key={tab.value}
                              onClick={() => setActiveProfileTab(tab.value)}
                              className={clsx(
                                "relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer",
                                active
                                  ? "bg-white border border-[#E0DDFF] shadow-[0_2px_10px_-4px_rgba(56,80,217,0.18)] text-[#3850d9]"
                                  : "text-[#475467] hover:bg-white/60 border border-transparent hover:border-gray-100"
                              )}
                            >
                              {active && (
                                <motion.span
                                  layoutId="settings-profile-tab-bar"
                                  className="absolute left-0 top-1/2 -translate-y-1/2 h-7 w-1 rounded-r-full bg-gradient-to-b from-[#3850d9] to-[#7a4cff]"
                                  transition={{
                                    type: "spring",
                                    stiffness: 400,
                                    damping: 32,
                                  }}
                                />
                              )}
                              <span
                                className={clsx(
                                  "inline-flex items-center justify-center w-7 h-7 rounded-lg",
                                  active
                                    ? "bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] text-[#3850d9]"
                                    : "bg-gray-100 text-[#667085]"
                                )}
                              >
                                {tab.icon}
                              </span>
                              <span className="relative z-10">{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </aside>

                    <div className="flex-1 p-6 overflow-auto">
                      {activeProfileTab === "edit" && (
                        <ProfileEdit onSave={() => setIsEditingProfile(false)} />
                      )}
                      {activeProfileTab === "profile-photo" && <ProfilePhoto />}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeMainTab === "password" && (
              <div className="p-6">
                <PasswordSettings />
              </div>
            )}

            {activeMainTab === "notifications" && (
              <div className="p-6">
                <NotificationsSettings />
              </div>
            )}

            {activeMainTab === "preference" && isTenantAdmin && (
              <div className="p-6">
                <PreferenceSettings />
              </div>
            )}

            {activeMainTab === "grading" && isTenantAdmin && (
              <div className="p-6">
                <GradingSettings />
              </div>
            )}

            {activeMainTab === "storage-fee" && isTenantAdmin && (
              <div className="p-6">
                <StorageFeeSettings />
              </div>
            )}

            {activeMainTab === "approval" && isTenantAdmin && (
              <div className="p-6">
                <ApprovalSettings />
              </div>
            )}

            {activeMainTab === "pledges" && isFinancier && (
              <div className="p-6">
                <PledgeSettings />
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

const DetailRow = ({
  label,
  value,
  loading,
  mono,
}: {
  label: string;
  value: string;
  loading?: boolean;
  mono?: boolean;
}) => (
  <div className="flex items-center justify-between gap-4">
    <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider w-32 flex-shrink-0">
      {label}
    </span>
    {loading ? (
      <Skeleton height={14} width={160} />
    ) : (
      <span
        className={`text-sm font-semibold text-[#101828] break-all text-right ${
          mono ? "font-mono" : ""
        }`}
      >
        {value || "—"}
      </span>
    )}
  </div>
);
