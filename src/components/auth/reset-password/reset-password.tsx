"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "@mantine/form";
import { AxiosError } from "axios";
import { ArrowLeft2, CloseCircle, TickCircle } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { PasswordInput } from "../../ui/mantine/password-input";
import { brand, gray, semantic } from "../../ui/tokens";
import { SEC_ERR } from "../../../api/types/security";
import { errorCode, notifySuccess } from "../../../lib/notifications";
import {
  PASSWORD_RULE_MESSAGE,
  PASSWORD_RULE_PARTS,
  passwordRuleError,
} from "../../../lib/password-rule";
import {
  RESET_PASSWORD_GENERIC_ERROR,
  useResetPassword,
} from "../../../hooks/auth/use-reset-password";

interface FormValues {
  newPassword: string;
  confirmPassword: string;
}

export const ResetPassword = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Read once: the token then leaves the address bar (below), and a link
  // for a new account (`invite=1`) sets a first password, not a new one.
  const [token] = useState(() => searchParams.get("token") ?? "");
  const [isInvite] = useState(() => searchParams.get("invite") === "1");

  const reset = useResetPassword();
  const [linkInvalid, setLinkInvalid] = useState(!token);

  // Keep the token out of the history and off the screen. A refresh then
  // finds no token and shows the "link no longer works" panel.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("token")) return;
    url.searchParams.delete("token");
    window.history.replaceState(null, "", url.pathname + url.search);
  }, []);

  const form = useForm<FormValues>({
    initialValues: { newPassword: "", confirmPassword: "" },
    validate: {
      newPassword: passwordRuleError,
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
            isInvite
              ? "Your password is set. You can now sign in."
              : "Password updated. You can now sign in with your new password.",
            "All set"
          );
          router.push("/sign-in");
        },
        onError: (error) => {
          // The password is checked before the link, so the link still
          // works: say what the rule is.
          if (errorCode(error) === SEC_ERR.PASSWORD_TOO_WEAK) {
            form.setFieldError("newPassword", PASSWORD_RULE_MESSAGE);
            return;
          }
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
      <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-danger-50">
          <CloseCircle size={22} color={semantic.danger[700]} variant="Bold" />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
            This link no longer works
          </h1>
          <p className="text-sm leading-relaxed text-gray-500">
            {RESET_PASSWORD_GENERIC_ERROR}
          </p>
        </div>
        <Link
          href="/forgot-password"
          className="inline-flex h-11 items-center justify-center rounded-lg bg-brand-600 px-5 text-[15px] font-medium text-white hover:bg-brand-700"
        >
          Request a new link
        </Link>
        <Link
          href="/sign-in"
          className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
        >
          <ArrowLeft2 size={14} color={brand[700]} />
          Back to sign in
        </Link>
      </div>
    );
  }

  const pw = form.values.newPassword;

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
          {isInvite ? "Set your password" : "Set a new password"}
        </h1>
        <p className="text-sm text-gray-500">
          {isInvite
            ? "Choose a password to finish setting up your account. You'll use it each time you sign in."
            : "Choose a strong password you haven't used here before."}
        </p>
      </div>

      <form
        onSubmit={form.onSubmit(handleSubmit)}
        className="flex flex-col gap-5"
        noValidate
      >
        <PasswordInput
          label="New password"
          autoComplete="new-password"
          placeholder="Enter a new password"
          autoFocus
          {...form.getInputProps("newPassword")}
        />
        <ul className="-mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {PASSWORD_RULE_PARTS.map((r) => {
            const ok = r.test(pw);
            return (
              <li
                key={r.label}
                className={`flex items-center gap-1.5 text-xs ${ok ? "text-success-700" : "text-gray-500"}`}
              >
                <TickCircle
                  size={14}
                  color={ok ? semantic.success[500] : gray[300]}
                  variant={ok ? "Bold" : "Linear"}
                />
                {r.label}
              </li>
            );
          })}
        </ul>
        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter the password"
          {...form.getInputProps("confirmPassword")}
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={reset.isPending}
        >
          {isInvite ? "Set password" : "Update password"}
        </Button>
        <Link
          href="/sign-in"
          className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
        >
          <ArrowLeft2 size={14} color={brand[700]} />
          Back to sign in
        </Link>
      </form>
    </div>
  );
};
