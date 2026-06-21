"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "@mantine/form";
import { Avatar, Skeleton } from "@mantine/core";
import {
  ArrowLeft,
  ArrowRight,
  Building,
  Key,
  ShieldTick,
  UserTick,
} from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { PasswordInput } from "../../ui/mantine/password-input";
import { TextInput } from "../../ui/mantine/TextInput";
import { AllBlueLogo } from "../../shared/icons";
import { authRoutes } from "../../../api";
import {
  WarehouseChangePasswordResponse,
  WarehouseLoginManager,
  WarehouseLoginResponse,
  WarehouseLoginWarehouseRef,
  WarehouseSelectManagerResponse,
} from "../../../api/types/auth";
import { useAuth } from "../../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../../lib/notifications";
import { useMutation } from "@tanstack/react-query";

type Stage = "credential" | "change-password" | "select-manager";

interface StagedSession {
  warehouse: WarehouseLoginWarehouseRef;
  managers: WarehouseLoginManager[];
  selectToken: string;
}

/**
 * 3-stage warehouse-mediated sign-in. The stage transitions are driven by
 * server responses, not navigation — abandoning the page resets the flow
 * (the changeToken / selectToken aren't persisted), which is the
 * intended security property.
 */
export const WarehouseSignIn = () => {
  const router = useRouter();
  const { setSession } = useAuth();

  const [stage, setStage] = useState<Stage>("credential");
  const [changeToken, setChangeToken] = useState<string | null>(null);
  const [staged, setStaged] = useState<StagedSession | null>(null);
  const [warehouse, setWarehouse] =
    useState<WarehouseLoginWarehouseRef | null>(null);

  /* ── Step 1: warehouse credential check ─────────────────────────────── */
  const credentialForm = useForm({
    initialValues: { email: "", password: "" },
    validate: {
      email: (v) =>
        /^\S+@\S+\.\S+$/.test(v) ? null : "Enter the warehouse email",
      password: (v) => (v.length > 0 ? null : "Enter the shared password"),
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (vals: { email: string; password: string }) => {
      const { data } = await authRoutes.warehouseLogin(vals);
      return data.responseData;
    },
    onSuccess: (res: WarehouseLoginResponse) => {
      setWarehouse(res.warehouse);
      if (res.mustChangePassword) {
        setChangeToken(res.changeToken);
        setStage("change-password");
      } else {
        setStaged({
          warehouse: res.warehouse,
          managers: res.managers,
          selectToken: res.selectToken,
        });
        setStage("select-manager");
      }
    },
    onError: (err) => notifyError(err, "Warehouse sign-in failed"),
  });

  /* ── Step 1b: forced password rotation ──────────────────────────────── */
  const changePasswordForm = useForm({
    initialValues: { newPassword: "", confirmPassword: "" },
    validate: {
      newPassword: (v) =>
        v.length >= 8 ? null : "New password must be at least 8 characters",
      confirmPassword: (v, values) =>
        v === values.newPassword ? null : "Passwords don't match",
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (vals: { newPassword: string }) => {
      if (!changeToken) throw new Error("Missing change token");
      const { data } = await authRoutes.warehouseChangePassword({
        changeToken,
        newPassword: vals.newPassword,
      });
      return data.responseData;
    },
    onSuccess: (res: WarehouseChangePasswordResponse) => {
      notifySuccess(
        "Password updated. Pick yourself from the manager list.",
        "Password rotated"
      );
      setStaged({
        warehouse: res.warehouse,
        managers: res.managers,
        selectToken: res.selectToken,
      });
      setChangeToken(null);
      setStage("select-manager");
    },
    onError: (err) =>
      notifyError(err, "Couldn't update the warehouse password"),
  });

  /* ── Step 2: pick the human ─────────────────────────────────────────── */
  const selectManagerMutation = useMutation({
    mutationFn: async (managerId: string) => {
      if (!staged) throw new Error("Missing select token");
      const { data } = await authRoutes.warehouseSelectManager({
        selectToken: staged.selectToken,
        managerId,
      });
      return data.responseData;
    },
    onSuccess: (res: WarehouseSelectManagerResponse) => {
      setSession({
        user: res.user,
        token: res.access_token,
        refreshToken: res.refresh_token,
      });
      notifySuccess("Welcome to the warehouse desk.", "Signed in");
      router.push("/dashboard");
    },
    onError: (err) => notifyError(err, "Couldn't sign in as that manager"),
  });

  const isBusy =
    loginMutation.isPending ||
    changePasswordMutation.isPending ||
    selectManagerMutation.isPending;

  const restart = () => {
    setStage("credential");
    setChangeToken(null);
    setStaged(null);
    setWarehouse(null);
    credentialForm.reset();
    changePasswordForm.reset();
  };

  return (
    <div className="flex flex-col gap-6 p-[clamp(1.5rem,3vw,3rem)] max-lg:w-[92%] w-[68%] mx-auto">
      <div className="flex flex-col items-center gap-3 lg:hidden">
        <AllBlueLogo />
      </div>

      {/* Header */}
      <div className="flex flex-col items-center gap-2">
        <span className="inline-flex items-center self-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-gradient-to-br from-[#FFF8E6] to-[#FFFAEB] text-[#B54708] ring-1 ring-inset ring-[#FEDF89] px-2.5 py-1 rounded-full">
          Warehouse desk sign-in
        </span>
        <h3 className="text-[clamp(1.75rem,3vw,2.25rem)] text-center leading-tight font-bold tracking-tight">
          {stage === "credential" && (
            <>
              Sign in with your{" "}
              <span className="bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
                warehouse credential
              </span>
            </>
          )}
          {stage === "change-password" && (
            <>
              Set a new password for{" "}
              <span className="bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
                {warehouse?.name ?? "this warehouse"}
              </span>
            </>
          )}
          {stage === "select-manager" && (
            <>
              Who&apos;s signing in at{" "}
              <span className="bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
                {warehouse?.name ?? staged?.warehouse?.name ?? "this warehouse"}
              </span>
              ?
            </>
          )}
        </h3>
        <p className="text-sm text-[#475467] text-center max-w-md">
          {stage === "credential" &&
            "Enter the shared email and password your tenant admin issued for this warehouse."}
          {stage === "change-password" &&
            "Your warehouse needs a fresh password before any WM can sign in. Pick something strong — every WM at this site will use it."}
          {stage === "select-manager" &&
            "The session will be attributed to you personally. Every approval and dispatch is logged against your own user ID."}
        </p>
      </div>

      {/* Stepper */}
      <Stepper stage={stage} />

      {/* Stage body */}
      {stage === "credential" && (
        <form
          onSubmit={credentialForm.onSubmit((vals) =>
            loginMutation.mutate(vals)
          )}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-[#344054]">
              Warehouse email
            </label>
            <TextInput
              variant="secondary"
              placeholder="wh-funtua@securestore.com"
              className="w-full"
              classNames={{
                input: "!text-[#101828]",
              }}
              {...credentialForm.getInputProps("email")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-[#344054]">
              Shared password
            </label>
            <PasswordInput
              variant="secondary"
              placeholder="The password your TA shared"
              className="w-full"
              classNames={{ input: "!text-[#101828]" }}
              {...credentialForm.getInputProps("password")}
            />
          </div>

          <Button
            className="w-full"
            variant="primary"
            size="md"
            type="submit"
            loading={loginMutation.isPending}
            rightSection={<ArrowRight size={16} color="#fff" />}
            classNames={{
              root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !text-white !shadow-[0_8px_22px_-8px_rgba(74,58,255,0.55)] !border-0 !h-11 !font-semibold transition-opacity",
            }}
          >
            Continue
          </Button>

          <p className="text-[#475467] text-sm text-center mt-1">
            Signing in personally instead?{" "}
            <Link
              href="/sign-in"
              className="font-bold text-[#3850d9] hover:underline"
            >
              Use the standard sign-in
            </Link>
          </p>
        </form>
      )}

      {stage === "change-password" && (
        <form
          onSubmit={changePasswordForm.onSubmit((vals) =>
            changePasswordMutation.mutate({ newPassword: vals.newPassword })
          )}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-[#344054]">
              New shared password
            </label>
            <PasswordInput
              variant="secondary"
              placeholder="At least 8 characters"
              className="w-full"
              classNames={{ input: "!text-[#101828]" }}
              {...changePasswordForm.getInputProps("newPassword")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-[#344054]">
              Confirm new password
            </label>
            <PasswordInput
              variant="secondary"
              placeholder="Type it again"
              className="w-full"
              classNames={{ input: "!text-[#101828]" }}
              {...changePasswordForm.getInputProps("confirmPassword")}
            />
          </div>

          <div className="rounded-xl bg-[#FFFAEB] border border-[#FEDF89] p-3 flex items-start gap-2.5">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#B54708] flex-shrink-0">
              <Key size={14} color="currentColor" variant="Bold" />
            </span>
            <p className="text-xs text-[#7A2E0E] leading-relaxed">
              The new password replaces the shared one immediately — share it
              with every WM at this warehouse through a secure channel.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="md"
              type="button"
              leftSection={<ArrowLeft size={14} color="#344054" />}
              disabled={isBusy}
              onClick={restart}
              classNames={{
                root: "!rounded-lg !border-[#D0D5DD] !h-11 !font-semibold transition-colors flex-1",
              }}
            >
              Start over
            </Button>
            <Button
              className="flex-[2]"
              variant="primary"
              size="md"
              type="submit"
              loading={changePasswordMutation.isPending}
              rightSection={<ArrowRight size={16} color="#fff" />}
              classNames={{
                root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !text-white !shadow-[0_8px_22px_-8px_rgba(74,58,255,0.55)] !border-0 !h-11 !font-semibold transition-opacity",
              }}
            >
              Save password and continue
            </Button>
          </div>
        </form>
      )}

      {stage === "select-manager" && staged && (
        <ManagerPicker
          managers={staged.managers}
          isPending={selectManagerMutation.isPending}
          onPick={(id) => selectManagerMutation.mutate(id)}
          onRestart={restart}
          disabled={isBusy}
        />
      )}
    </div>
  );
};

/* ── Sub-components ─────────────────────────────────────────────────────── */

const Stepper = ({ stage }: { stage: Stage }) => {
  const steps: {
    id: Stage | "change-password-optional";
    label: string;
    Icon: typeof Building;
  }[] = [
    { id: "credential", label: "Credential", Icon: Building },
    { id: "change-password-optional", label: "Password", Icon: Key },
    { id: "select-manager", label: "Pick yourself", Icon: UserTick },
  ];

  const stageIndex = (() => {
    if (stage === "credential") return 0;
    if (stage === "change-password") return 1;
    return 2;
  })();

  return (
    <div className="flex items-center gap-2 justify-center">
      {steps.map((s, idx) => {
        const isActive = idx === stageIndex;
        const isDone = idx < stageIndex;
        const skipped = s.id === "change-password-optional" && stage === "select-manager" && stageIndex === 2;
        const Icon = s.Icon;
        return (
          <div key={s.id} className="flex items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ring-1 ring-inset transition-all ${
                isActive
                  ? "bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] text-white ring-transparent shadow-[0_6px_18px_-8px_rgba(74,58,255,0.5)]"
                  : isDone || skipped
                  ? "bg-[#ECFDF3] text-[#067647] ring-[#ABEFC6]"
                  : "bg-gray-50 text-[#667085] ring-gray-200"
              }`}
            >
              <Icon size={12} color="currentColor" variant="Bold" />
              {s.label}
            </div>
            {idx < steps.length - 1 && (
              <span
                aria-hidden
                className={`block w-4 h-px ${
                  idx < stageIndex
                    ? "bg-[#067647]"
                    : "bg-gray-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

const ManagerPicker = ({
  managers,
  isPending,
  onPick,
  onRestart,
  disabled,
}: {
  managers: WarehouseLoginManager[];
  isPending: boolean;
  onPick: (id: string) => void;
  onRestart: () => void;
  disabled: boolean;
}) => {
  const [pendingId, setPendingId] = useState<string | null>(null);

  if (managers.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F9FAFB] p-6 text-center flex flex-col gap-3">
        <ShieldTick size={28} color="#475467" variant="Bold" className="mx-auto" />
        <p className="text-sm font-semibold text-[#101828]">
          No managers assigned to this warehouse
        </p>
        <p className="text-xs text-[#667085]">
          Ask your tenant admin to assign you before signing in here.
        </p>
        <Button
          variant="outline"
          size="md"
          type="button"
          leftSection={<ArrowLeft size={14} color="#344054" />}
          onClick={onRestart}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !h-10 !font-semibold mx-auto" }}
        >
          Start over
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {managers.map((m) => {
          const isBusy = isPending && pendingId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                setPendingId(m.id);
                onPick(m.id);
              }}
              className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 text-left hover:border-[#7a4cff]/40 hover:shadow-[0_8px_20px_-12px_rgba(74,58,255,0.35)] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Avatar
                src={m.profilePhotoUrl ?? undefined}
                color="indigo"
                radius="xl"
                size={42}
                className="ring-2 ring-white shadow-[0_2px_8px_-2px_rgba(56,80,217,0.3)]"
              >
                {(m.name?.[0] ?? "M").toUpperCase()}
              </Avatar>
              <div className="flex-1 min-w-0 flex flex-col">
                <span className="text-sm font-semibold text-[#101828] truncate">
                  {m.name}
                </span>
                {m.managerCode && (
                  <span className="text-[11px] font-mono tracking-wider text-[#5925DC] font-semibold">
                    {m.managerCode}
                  </span>
                )}
              </div>
              {isBusy ? (
                <span className="inline-block w-4 h-4 rounded-full border-2 border-[#5925DC]/30 border-t-[#5925DC] animate-spin" />
              ) : (
                <ArrowRight
                  size={16}
                  color="#98A2B3"
                  className="group-hover:text-[#3850d9] transition-colors"
                />
              )}
            </button>
          );
        })}
      </div>
      <Button
        variant="outline"
        size="md"
        type="button"
        leftSection={<ArrowLeft size={14} color="#344054" />}
        onClick={onRestart}
        disabled={disabled}
        classNames={{
          root: "!rounded-lg !border-[#D0D5DD] !h-10 !font-semibold self-start",
        }}
      >
        Not your warehouse? Start over
      </Button>
    </div>
  );
};

/** Skeleton kept around for future async manager loading paths. */
export const ManagerPickerSkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
    {Array.from({ length: 4 }).map((_, i) => (
      <Skeleton key={i} height={68} radius="md" />
    ))}
  </div>
);
