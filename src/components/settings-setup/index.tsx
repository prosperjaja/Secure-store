"use client";

import { useState } from "react";
import { ArrowLeft, Edit2, User } from "iconsax-reactjs";
import { useRouter } from "next/navigation";
import { Avatar, Skeleton } from "@mantine/core";

import { Button } from "../ui/mantine/button";
import { ProfileEdit } from "./profile-edit";
import { ProfilePhoto } from "./profile-photo";
import { PasswordSettings } from "./password-settings";
import { NotificationsSettings } from "./notifications-settings";
import { IdCard } from "./id-card";
import { useAuth } from "../../contexts/auth-context";
import { getRoleDisplayName, UserRole } from "../../types/auth";
import { useMyProfile } from "../../hooks/users/use-my-profile";
import { PreferenceSettings } from "./tenant-admin/preference-settings";
import { GradingSettings } from "./tenant-admin/grading-settings";
import { StorageFeeSettings } from "./tenant-admin/storage-fee-settings";
import { ApprovalSettings } from "./tenant-admin/approval-settings";

type MainTabValue =
  | "profile"
  | "password"
  | "notifications"
  | "preference"
  | "grading"
  | "storage-fee"
  | "approval";
type ProfileTabValue = "edit" | "profile-photo";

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

  const isTenantAdmin = user?.role === UserRole.TENANT_ADMIN;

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

  const mainTabs = isTenantAdmin ? tenantAdminTabs : baseTabs;

  return (
    <div className="flex-1 flex flex-col overflow-auto bg-[#F9FAFB]">
      <header className="flex items-center gap-3 p-6 bg-white border-b border-[#E5E7EB]">
        <button
          className="p-2 hover:bg-[#F3F4F6] rounded-lg transition-colors cursor-pointer"
          onClick={() => router.back()}
        >
          <ArrowLeft size={20} color="#101828" />
        </button>
        <div className="flex flex-col">
          <h1 className="text-xl font-semibold text-[#101828]">Settings</h1>
          <p className="text-sm text-[#667085]">
            Manage your account settings and preferences
          </p>
        </div>
      </header>

      <div className="flex-1 flex flex-col overflow-auto">
        <div className="bg-white border-b border-[#E5E7EB]">
          <div className="flex gap-8 px-6">
            {mainTabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setActiveMainTab(tab.value)}
                className={`py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                  activeMainTab === tab.value
                    ? "text-[#4F46E5] border-[#4F46E5]"
                    : "text-[#667085] border-transparent hover:text-[#4F46E5]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 flex flex-col overflow-auto">
          {activeMainTab === "profile" && (
            <div className="flex flex-col">
              <div className="bg-white">
                <div className="relative">
                  <div className="h-48 bg-gradient-to-r from-[#E5E7EB] to-[#D1D5DB]" />
                  <div className="absolute -bottom-16 left-8">
                    <Avatar
                      size={128}
                      radius="50%"
                      className="border-4 border-white shadow-lg"
                    />
                  </div>
                </div>
                <div className="h-20" />
              </div>

              {!isEditingProfile ? (
                <div className="p-6 bg-[#F9FAFB]">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 flex flex-col gap-6">
                      <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
                        <h2 className="text-lg font-semibold text-[#101828]">
                          Details
                        </h2>
                        <Button
                          variant="default"
                          classNames={{
                            root: "!rounded-lg !border-[#D0D5DD] !px-4 !py-2",
                          }}
                          onClick={() => setIsEditingProfile(true)}
                        >
                          Edit
                        </Button>
                      </div>

                      <div className="flex flex-col gap-6">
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

                    <div>
                      <IdCard
                        firstName={firstName || "—"}
                        lastName={lastName || ""}
                        email={email}
                        phone="—"
                        clientId={userId}
                        role={userRole}
                        validUntil="31 Dec 2026"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full bg-[#F9FAFB]">
                  <div className="w-64 bg-white border-r border-[#E5E7EB] p-6 flex flex-col gap-2">
                    <h2 className="text-lg font-semibold text-[#101828] mb-4">
                      Edit Profile
                    </h2>
                    <button
                      onClick={() => setActiveProfileTab("edit")}
                      className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        activeProfileTab === "edit"
                          ? "bg-[#4F46E5] text-white"
                          : "text-[#667085] hover:bg-[#F3F4F6]"
                      }`}
                    >
                      <Edit2 size={20} />
                      Edit
                    </button>
                    <button
                      onClick={() => setActiveProfileTab("profile-photo")}
                      className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        activeProfileTab === "profile-photo"
                          ? "bg-[#4F46E5] text-white"
                          : "text-[#667085] hover:bg-[#F3F4F6]"
                      }`}
                    >
                      <User size={20} />
                      Profile photo
                    </button>
                  </div>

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
        </div>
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
  <div className="flex items-center gap-24">
    <span className="text-sm font-medium text-[#101828] w-40">{label}</span>
    {loading ? (
      <Skeleton height={14} width={160} />
    ) : (
      <span
        className={`text-sm text-[#667085] break-all ${mono ? "font-mono" : ""}`}
      >
        {value || "—"}
      </span>
    )}
  </div>
);
