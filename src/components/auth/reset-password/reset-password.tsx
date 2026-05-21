"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "@mantine/form";
import { AxiosError } from "axios";
import {
  ArrowLeft2,
  ArrowRight,
  CloseCircle,
  ShieldTick,
  TickCircle,
} from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { PasswordInput } from "../../ui/mantine/password-input";
import { AllBlueLogo } from "../../shared/icons";
import { notifySuccess } from "../../../lib/notifications";
import {
  RESET_PASSWORD_GENERIC_ERROR,
  useResetPassword,
} from "../../../hooks/auth/use-reset-password";

interface FormValues {
  newPassword: string;
  confirmPassword: string;
}

/** Minimum complexity we enforce client-side to match the example payload
 *  the backend expects (`MyNew@Password1`): 8+ chars, mixed case, digit,
 *  symbol. The server is still the source of truth — this is just to keep
 *  obvious mistakes out of the request. */
const PASSWORD_RULES: { label: string; test: (v: string) => boolean }[] = [
  { label: "At least 8 characters", test: (v) => v.length >= 8 },
  { label: "Upper and lowercase letter", test: (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { label: "A number", test: (v) => /\d/.test(v) },
  { label: "A symbol", test: (v) => /[^A-Za-z0-9]/.test(v) },
];

export const ResetPassword = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const reset = useResetPassword();
  const [linkInvalid, setLinkInvalid] = useState(!token);

  const form = useForm<FormValues>({
    initialValues: { newPassword: "", confirmPassword: "" },
    validate: {
      newPassword: (v) => {
        const failing = PASSWORD_RULES.filter((r) => !r.test(v));
        if (failing.length === 0) return null;
        return "Password doesn't meet the requirements below";
      },
      confirmPassword: (v, all) =>
        v === all.newPassword ? null : "Passwords don't match",
    },
  });

  const handleSubmit = (values: FormValues) => {
    if (!token) {
      setLinkInvalid(true);
      return;
    }
    reset.mutate(
      { token, newPassword: values.newPassword },
      {
        onSuccess: () => {
          notifySuccess(
            "Password updated. You can now sign in with your new password.",
            "All set"
          );
          router.push("/sign-in");
        },
        onError: (error) => {
          // Backend collapses bad/used/expired into the same 400 response.
          // Any 4xx → show the "request a new link" panel. Network/5xx
          // errors leave the form intact so the user can retry.
          if (error instanceof AxiosError) {
            const status = error.response?.status;
            if (status && status >= 400 && status < 500) {
              setLinkInvalid(true);
              return;
            }
          }
          // Server/transport issue — let the form stay usable.
          form.setFieldError(
            "newPassword",
            "Something went wrong. Please try again."
          );
        },
      }
    );
  };

  // Invalid / expired / used token → inline panel with a way out, no toast.
  if (linkInvalid) {
    return (
      <div className="flex flex-col gap-6 p-[clamp(1.5rem,3vw,3rem)] max-lg:w-[92%] w-[68%] mx-auto">
        <div className="flex flex-col items-center gap-3 lg:hidden">
          <AllBlueLogo />
        </div>

        <div className="flex flex-col items-center gap-4 text-center">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] text-[#B42318] ring-1 ring-inset ring-[#FECDCA]">
            <CloseCircle size={28} color="currentColor" variant="Bold" />
          </span>
          <div className="flex flex-col items-center gap-2">
            <span className="inline-flex items-center self-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-gradient-to-br from-[#FEF3F2] to-[#FEE4E2] text-[#B42318] ring-1 ring-inset ring-[#FECDCA] px-2.5 py-1 rounded-full">
              Link unusable
            </span>
            <h3 className="text-[clamp(1.5rem,2.6vw,2rem)] text-center leading-tight font-bold tracking-tight">
              This reset link can&apos;t be used
            </h3>
            <p className="text-sm text-[#475467] max-w-md leading-relaxed">
              {RESET_PASSWORD_GENERIC_ERROR}
            </p>
          </div>

          <div className="flex flex-col gap-2 w-full max-w-xs mt-2">
            <Link
              href="/forgot-password"
              className="inline-flex items-center justify-center gap-2 px-4 h-11 rounded-lg text-sm font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_8px_22px_-8px_rgba(74,58,255,0.55)] hover:opacity-95 transition-opacity"
            >
              Request a new link
              <ArrowRight size={16} color="#fff" />
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#3850d9] hover:underline mt-1"
            >
              <ArrowLeft2 size={14} color="currentColor" />
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const passwordValue = form.values.newPassword;

  return (
    <div className="flex flex-col gap-6 p-[clamp(1.5rem,3vw,3rem)] max-lg:w-[92%] w-[68%] mx-auto">
      <div className="flex flex-col items-center gap-3 lg:hidden">
        <AllBlueLogo />
      </div>

      <div className="flex flex-col items-center gap-2">
        <span className="inline-flex items-center self-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-gradient-to-br from-[#F4F3FF] to-[#EEF2FF] text-[#3850d9] ring-1 ring-inset ring-[#E0DDFF] px-2.5 py-1 rounded-full">
          <ShieldTick size={11} color="#3850d9" variant="Bold" />
          New password
        </span>
        <h3 className="text-[clamp(1.75rem,3vw,2.5rem)] text-center leading-tight font-bold tracking-tight">
          Set a new{" "}
          <span className="bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
            password
          </span>
        </h3>
        <p className="text-sm text-[#475467] text-center max-w-md">
          Choose a strong password you haven&apos;t used before. You&apos;ll be
          signed in straight after.
        </p>
      </div>

      <form
        onSubmit={form.onSubmit(handleSubmit)}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-[#344054]">
            New password
          </label>
          <PasswordInput
            variant="secondary"
            placeholder="Choose a strong password"
            className="w-full"
            autoFocus
            {...form.getInputProps("newPassword")}
          />
        </div>

        {/* Live requirements — gives the user something to aim at instead of
            failing the form blindly on submit. */}
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-xl border border-[#E0DDFF]/60 bg-gradient-to-br from-[#FBFAFF] via-white to-[#F4F3FF]/40 p-3">
          {PASSWORD_RULES.map((rule) => {
            const passed = passwordValue.length > 0 && rule.test(passwordValue);
            return (
              <li
                key={rule.label}
                className="flex items-center gap-2 text-xs font-medium"
              >
                <span
                  className={`inline-flex items-center justify-center w-4 h-4 rounded-full ${
                    passed
                      ? "bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#ABEFC6]"
                      : "bg-gray-100 text-[#98A2B3] ring-1 ring-inset ring-gray-200"
                  }`}
                >
                  <TickCircle
                    size={10}
                    color="currentColor"
                    variant={passed ? "Bold" : "Linear"}
                  />
                </span>
                <span
                  className={passed ? "text-[#067647]" : "text-[#667085]"}
                >
                  {rule.label}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-[#344054]">
            Confirm new password
          </label>
          <PasswordInput
            variant="secondary"
            placeholder="Re-enter your password"
            className="w-full"
            {...form.getInputProps("confirmPassword")}
          />
        </div>

        <Button
          className="w-full"
          variant="primary"
          size="md"
          type="submit"
          loading={reset.isPending}
          rightSection={<ArrowRight size={16} color="#fff" />}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !text-white !shadow-[0_8px_22px_-8px_rgba(74,58,255,0.55)] !border-0 !h-11 !font-semibold transition-opacity",
          }}
        >
          Update password
        </Button>

        <Link
          href="/sign-in"
          className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#3850d9] hover:underline mt-1"
        >
          <ArrowLeft2 size={14} color="currentColor" />
          Back to sign in
        </Link>
      </form>
    </div>
  );
};
