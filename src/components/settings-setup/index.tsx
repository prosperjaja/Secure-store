"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Edit2,
  Gallery,
  Lock1,
  Notification,
  Bank,
  ReceiptText,
  Setting4,
  Tag2,
  User,
  WalletCheck,
} from "iconsax-reactjs";
import { useRouter, useSearchParams } from "next/navigation";
import { Skeleton } from "@mantine/core";
import clsx from "clsx";

import { Button } from "../ui/mantine/button";
import { Card, Page, PageHeader } from "../ui/page";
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
import { GradingSettings } from "./tenant-admin/grading-settings";
import { StorageFeeSettings } from "./tenant-admin/storage-fee-settings";
import { ReferencePriceSettings } from "./tenant-admin/reference-price-settings";
import { PaymentSettings } from "./tenant-admin/payment-settings";
import { PledgeSettings } from "./financier/pledge-settings";
import { brand, gray } from "../ui/tokens";

type MainTabValue =
  | "profile"
  | "password"
  | "notifications"
  | "grading"
  | "storage-fee"
  | "prices"
  | "payments"
  | "pledges";
type ProfileTabValue = "edit" | "profile-photo";

type IconComponent = typeof User;

interface SettingsTab {
  value: MainTabValue;
  label: string;
  icon: IconComponent;
}

export const SettingsSetup = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading } = useMyProfile();

  const [activeMainTab, setActiveMainTab] = useState<MainTabValue>("profile");
  // Deep links: /settings?tab=security|notifications|profile from the
  // account menu; storage-fee|prices|payments from tenant-admin nudges.
  const tabParam = useSearchParams().get("tab");
  useEffect(() => {
    const map: Record<string, MainTabValue> = {
      profile: "profile",
      security: "password",
      notifications: "notifications",
      grading: "grading",
      "storage-fee": "storage-fee",
      prices: "prices",
      payments: "payments",
    };
    if (tabParam && map[tabParam]) setActiveMainTab(map[tabParam]);
  }, [tabParam]);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [activeProfileTab, setActiveProfileTab] =
    useState<ProfileTabValue>("edit");

  const firstName = profile?.firstName ?? user?.firstName ?? "";
  const lastName = profile?.lastName ?? user?.lastName ?? "";
  const email = profile?.email ?? user?.email ?? "";
  // A human code only; the internal id never shows (R-29).
  const clientCode = profile?.clientCode ?? null;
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

  const baseTabs: SettingsTab[] = [
    { value: "profile", label: "Profile", icon: User },
    { value: "password", label: "Security", icon: Lock1 },
    { value: "notifications", label: "Notifications", icon: Notification },
  ];

  const tenantAdminTabs: SettingsTab[] = [
    ...baseTabs,
    { value: "grading", label: "Grading", icon: Setting4 },
    { value: "storage-fee", label: "Storage fee", icon: ReceiptText },
    { value: "prices", label: "Reference prices", icon: Tag2 },
    { value: "payments", label: "Payments", icon: Bank },
  ];

  const financierTabs: SettingsTab[] = [
    ...baseTabs,
    { value: "pledges", label: "Pledges", icon: WalletCheck },
  ];

  const mainTabs = isTenantAdmin
    ? tenantAdminTabs
    : isFinancier
      ? financierTabs
      : baseTabs;

  const phone = profile?.phoneNumber?.trim() || "—";

  return (
    <Page width="narrow">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your profile, security and notification preferences."
        actions={
          <Button
            variant="subtle"
            size="sm"
            leftSection={<ArrowLeft size={16} color="currentColor" />}
            onClick={() => router.back()}
          >
            Back
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-[200px_minmax(0,1fr)] md:items-start">
        <SettingsNav
          tabs={mainTabs}
          active={activeMainTab}
          onChange={setActiveMainTab}
        />

        <div className="flex min-w-0 flex-col gap-6">
          {activeMainTab === "profile" &&
            (!isEditingProfile ? (
              <>
                <Card bodyClassName="flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-4">
                      {profilePhotoUrl ? (
                        <AuthedImage
                          src={profilePhotoUrl}
                          alt={`${firstName} ${lastName}`.trim() || "Profile"}
                          className="h-14 w-14 shrink-0 rounded-full border border-gray-200 bg-gray-100 object-cover"
                          fallback={
                            <span className="text-base font-semibold text-brand-700">
                              {initials}
                            </span>
                          }
                        />
                      ) : (
                        <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-semibold text-brand-700">
                          {initials}
                        </span>
                      )}
                      <div className="flex min-w-0 flex-col">
                        {profileLoading && !firstName ? (
                          <Skeleton height={16} width={160} radius="sm" />
                        ) : (
                          <span className="truncate text-base font-semibold text-gray-900">
                            {`${firstName} ${lastName}`.trim() || "—"}
                          </span>
                        )}
                        <span className="text-sm text-gray-500">
                          {userRole}
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="default"
                      size="sm"
                      leftSection={<Edit2 size={16} color="currentColor" />}
                      onClick={() => setIsEditingProfile(true)}
                    >
                      Edit profile
                    </Button>
                  </div>

                  <dl className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-gray-100 pt-5 sm:grid-cols-2">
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
                    {clientCode && (
                      <DetailRow
                        label="Client code"
                        value={clientCode}
                        loading={profileLoading}
                        mono
                      />
                    )}
                  </dl>
                </Card>

                {/* Renders only for WM and CLIENT roles —
                    returns null for everyone else. */}
                <WarehouseLocationSection />

                {/* A depositor's card for the warehouse desk; other roles
                    don't carry one (R-29). */}
                {user?.role === UserRole.CLIENT && (
                  <IdCard
                    firstName={firstName || "—"}
                    lastName={lastName || ""}
                    email={email}
                    phone={phone}
                    clientCode={clientCode}
                    role={userRole}
                    avatarUrl={profilePhotoUrl}
                  />
                )}
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Button
                    variant="subtle"
                    size="sm"
                    leftSection={<ArrowLeft size={16} color="currentColor" />}
                    onClick={() => setIsEditingProfile(false)}
                  >
                    Back to profile
                  </Button>
                  <Segmented
                    label="Edit profile sections"
                    value={activeProfileTab}
                    onChange={setActiveProfileTab}
                    options={[
                      { value: "edit", label: "Details", icon: Edit2 },
                      {
                        value: "profile-photo",
                        label: "Photo",
                        icon: Gallery,
                      },
                    ]}
                  />
                </div>
                {activeProfileTab === "edit" && (
                  <ProfileEdit onSave={() => setIsEditingProfile(false)} />
                )}
                {activeProfileTab === "profile-photo" && <ProfilePhoto />}
              </>
            ))}

          {activeMainTab === "password" && <PasswordSettings />}

          {activeMainTab === "notifications" && <NotificationsSettings />}

          {/* Role-specific panels render their own header inside a card. */}
          {activeMainTab === "grading" && isTenantAdmin && (
            <Card>
              <GradingSettings />
            </Card>
          )}

          {activeMainTab === "storage-fee" && isTenantAdmin && (
            <Card>
              <StorageFeeSettings />
            </Card>
          )}

          {activeMainTab === "prices" && isTenantAdmin && (
            <Card>
              <ReferencePriceSettings />
            </Card>
          )}

          {activeMainTab === "payments" && isTenantAdmin && (
            <Card>
              <PaymentSettings />
            </Card>
          )}

          {activeMainTab === "pledges" && isFinancier && (
            <Card>
              <PledgeSettings />
            </Card>
          )}
        </div>
      </div>
    </Page>
  );
};

/**
 * Settings section switcher: a vertical list on desktop, a scrollable
 * segmented control on mobile.
 */
const SettingsNav = ({
  tabs,
  active,
  onChange,
}: {
  tabs: SettingsTab[];
  active: MainTabValue;
  onChange: (value: MainTabValue) => void;
}) => {
  // On phones the tabs scroll sideways; keep the active one in view (e.g.
  // after a deep link to a tab near the end).
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !el || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({
      left: el.offsetLeft - (list.clientWidth - el.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [active]);

  return (
  <nav aria-label="Settings sections" className="min-w-0 md:sticky md:top-0">
    <ul
      ref={listRef}
      className="no-scrollbar relative flex gap-0.5 overflow-x-auto rounded-lg bg-gray-100 p-0.5 md:flex-col md:gap-1 md:overflow-visible md:bg-transparent md:p-0"
    >
      {tabs.map(({ value, label, icon: Icon }) => {
        const isActive = active === value;
        return (
          <li key={value} className="shrink-0">
            <button
              type="button"
              onClick={() => onChange(value)}
              aria-current={isActive ? "page" : undefined}
              className={clsx(
                "flex w-full cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30 md:rounded-lg md:py-2",
                isActive
                  ? "bg-white text-gray-900 shadow-xs md:ring-1 md:ring-gray-200"
                  : "text-gray-600 hover:text-gray-900 md:hover:bg-gray-100"
              )}
            >
              <span className="hidden md:inline-flex">
                <Icon
                  size={18}
                  color={isActive ? brand[700] : gray[500]}
                  variant={isActive ? "Bold" : "Linear"}
                />
              </span>
              {label}
            </button>
          </li>
        );
      })}
    </ul>
  </nav>
  );
};

/** Small segmented control (profile edit: details / photo). */
function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; icon: IconComponent }[];
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex items-center gap-0.5 rounded-lg bg-gray-100 p-0.5"
    >
      {options.map(({ value: v, label: l, icon: Icon }) => {
        const isActive = value === v;
        return (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(v)}
            className={clsx(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30",
              isActive
                ? "bg-white text-gray-900 shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            <Icon size={16} color={isActive ? brand[700] : gray[500]} />
            {l}
          </button>
        );
      })}
    </div>
  );
}

const DetailRow = ({
  label,
  value,
  loading,
  mono,
}: {
  label: string;
  value: ReactNode;
  loading?: boolean;
  mono?: boolean;
}) => (
  <div className="flex min-w-0 flex-col gap-1">
    <dt className="text-sm text-gray-500">{label}</dt>
    {loading ? (
      <Skeleton height={14} width={160} radius="sm" />
    ) : (
      <dd
        className={clsx(
          "break-all text-sm font-medium text-gray-900",
          mono && "font-mono text-[13px]"
        )}
      >
        {value || "—"}
      </dd>
    )}
  </div>
);
