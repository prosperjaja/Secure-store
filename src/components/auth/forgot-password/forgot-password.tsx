"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "@mantine/form";
import { ArrowLeft2, TickCircle } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { TextInput } from "../../ui/mantine/TextInput";
import { brand, semantic } from "../../ui/tokens";
import {
  FORGOT_PASSWORD_GENERIC_MESSAGE,
  useForgotPassword,
} from "../../../hooks/auth/use-forgot-password";

export const ForgotPassword = () => {
  const forgot = useForgotPassword();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const form = useForm({
    initialValues: { email: "" },
    validate: {
      email: (v) =>
        /^\S+@\S+\.\S+$/.test(v) ? null : "Enter a valid email address",
    },
  });

  const handleSubmit = (values: { email: string }) => {
    const email = values.email.trim().toLowerCase();
    forgot.mutate(
      { email },
      {
        onSuccess: () => setSubmittedEmail(email),
      }
    );
  };

  // Success state — replace the form with a confirmation panel. The copy
  // never confirms or denies whether the email exists; that's the whole
  // point of the enumeration-proof contract.
  if (submittedEmail) {
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-success-50">
          <TickCircle size={22} color={semantic.success[700]} variant="Bold" />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
            Check your inbox
          </h1>
          <p className="text-sm leading-relaxed text-gray-500">
            {FORGOT_PASSWORD_GENERIC_MESSAGE}
          </p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
          <p className="text-xs text-gray-500">Sent to</p>
          <p className="break-all text-sm font-medium text-gray-900">
            {submittedEmail}
          </p>
        </div>
        <p className="text-sm text-gray-500">
          The link expires in 30 minutes. Didn&apos;t get it? Check your spam
          folder or{" "}
          <button
            type="button"
            onClick={() => setSubmittedEmail(null)}
            className="font-medium text-brand-700 hover:underline"
          >
            try a different email
          </button>
          .
        </p>
        <Link
          href="/sign-in"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
        >
          <ArrowLeft2 size={14} color={brand[700]} />
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
          Reset your password
        </h1>
        <p className="text-sm text-gray-500">
          Enter the email on your account and we&apos;ll send you a link to set
          a new password.
        </p>
      </div>

      <form
        onSubmit={form.onSubmit(handleSubmit)}
        className="flex flex-col gap-5"
        noValidate
      >
        <TextInput
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          autoFocus
          {...form.getInputProps("email")}
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={forgot.isPending}
        >
          Send reset link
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
