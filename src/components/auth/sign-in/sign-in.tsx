"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "@mantine/form";
import {
  ArrowRight2,
  Building,
  Forbidden,
  InfoCircle,
  Warning2,
} from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { PasswordInput } from "../../ui/mantine/password-input";
import { TextInput } from "../../ui/mantine/TextInput";
import { brand, gray, semantic } from "../../ui/tokens";
import { useLogin } from "../../../hooks/auth/use-login";
import { API_ERR } from "../../../api/types/common";
import {
  ACCOUNT_BLOCKED_CODES,
  isWrongCredentials,
} from "../../../lib/account-status";
import { messageForCode, titleForCode } from "../../../lib/error-copy";
import { errorCode } from "../../../lib/notifications";
import { idleMinutesFromParam } from "../../../lib/session";

/** The line explaining an involuntary sign-out (`?reason=`), or null. */
const signedOutNotice = (params: URLSearchParams): string | null => {
  const reason = params.get("reason");
  if (reason === "expired") {
    return "Your session expired. Please sign in again to continue.";
  }
  if (reason !== "idle") return null;
  const minutes = idleMinutesFromParam(params.get("minutes"));
  const after = minutes
    ? `${minutes} minute${minutes === 1 ? "" : "s"}`
    : "a while";
  return `You were signed out after ${after} without activity. Please sign in again to continue.`;
};

export const SignIn = () => {
  const login = useLogin();
  // Set when the guard, the 401 handler or the idle timer bounced us here
  // (`?reason=expired`, `?reason=idle`): a line saying why.
  const [notice, setNotice] = useState<string | null>(null);
  // A refusal an administrator has to fix: offboarded bank, suspended
  // organisation or disabled account (ACCOUNT_BLOCKED_CODES).
  const [blocked, setBlocked] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reason = params.get("reason");
    setNotice(signedOutNotice(params));
    // Signed out mid-session because an administrator closed the account.
    if (reason === "offboarded") setBlocked(API_ERR.ORG_OFFBOARDED);
    if (reason === "inactive") setBlocked(API_ERR.USER_INACTIVE);
    if (reason === "suspended") setBlocked(API_ERR.TENANT_SUSPENDED);
  }, []);

  const form = useForm({
    initialValues: { email: "", password: "" },
    validate: {
      email: (v) =>
        /^\S+@\S+\.\S+$/.test(v.trim()) ? null : "Enter a valid email address",
      password: (v) => (v.length >= 6 ? null : "Password is too short"),
    },
  });

  const signInAgain = () => {
    setBlocked(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("reason");
    window.history.replaceState(null, "", url.pathname + url.search);
  };

  // An offboarded bank can't get back in with any password, so the form
  // gives way to an explanation (SEC-08).
  if (blocked === API_ERR.ORG_OFFBOARDED) {
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-danger-50">
          <Forbidden size={22} color={semantic.danger[700]} variant="Bold" />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 text-balance">
            Your organisation has been offboarded
          </h1>
          <p className="text-sm leading-relaxed text-gray-500">
            {messageForCode(API_ERR.ORG_OFFBOARDED)}
          </p>
        </div>
        <Button variant="default" size="lg" fullWidth onClick={signInAgain}>
          Sign in with another account
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
          Sign in
        </h1>
        <p className="text-sm text-gray-500">
          Welcome back. Use the email and password issued to you.
        </p>
      </div>

      {notice && !blocked && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-warning-200 bg-warning-50 px-3.5 py-3 text-sm text-warning-800"
        >
          <InfoCircle
            size={18}
            color={semantic.warning[700]}
            variant="Bold"
            className="mt-px shrink-0"
          />
          {notice}
        </div>
      )}

      {blocked && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-3 text-sm text-danger-700"
        >
          <Warning2
            size={18}
            color={semantic.danger[700]}
            variant="Bold"
            className="mt-px shrink-0"
          />
          <div className="flex flex-col gap-0.5">
            <span className="font-medium">{titleForCode(blocked)}</span>
            <span>{messageForCode(blocked)}</span>
          </div>
        </div>
      )}

      <form
        onSubmit={form.onSubmit((values) => {
          setBlocked(null);
          login.mutate(
            { ...values, email: values.email.trim() },
            {
              onError: (err) => {
                const code = errorCode(err);
                if (code && ACCOUNT_BLOCKED_CODES.has(code)) {
                  setBlocked(code);
                  return;
                }
                // A wrong email or password is a 401 with no code.
                if (isWrongCredentials(err)) {
                  form.setFieldError(
                    "password",
                    "That email and password don't match. Check them and try again."
                  );
                }
              },
            }
          );
        })}
        className="flex flex-col gap-5"
        noValidate
      >
        <TextInput
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          {...form.getInputProps("email")}
        />
        <div className="flex flex-col gap-1.5">
          <PasswordInput
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            {...form.getInputProps("password")}
          />
          <Link
            href="/forgot-password"
            className="self-end text-sm font-medium text-brand-700 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={login.isPending}
        >
          Sign in
        </Button>
      </form>

      {/* Warehouse-desk sign-in is a niche path (shared warehouse credential),
          so it sits below the main form rather than competing with it. */}
      <Link
        href="/warehouse-sign-in"
        className="group flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 transition-colors hover:border-brand-200 hover:bg-brand-25"
      >
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100">
          <Building size={18} color={brand[700]} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-medium text-gray-900">
            Signing in at a warehouse desk?
          </span>
          <span className="text-xs text-gray-500">
            Use your warehouse&apos;s shared credential
          </span>
        </span>
        <ArrowRight2 size={16} color={gray[400]} />
      </Link>
    </div>
  );
};
