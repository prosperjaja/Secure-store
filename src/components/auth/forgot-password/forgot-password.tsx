"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "@mantine/form";
import { ArrowLeft2, ArrowRight, Sms, TickCircle } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { TextInput } from "../../ui/mantine/TextInput";
import { AllBlueLogo } from "../../shared/icons";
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
      <div className="flex flex-col gap-6 p-[clamp(1.5rem,3vw,3rem)] max-lg:w-[92%] w-[68%] mx-auto">
        <div className="flex flex-col items-center gap-3 lg:hidden">
          <AllBlueLogo />
        </div>

        <div className="flex flex-col items-center gap-4 text-center">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ECFDF3] to-[#D1FADF] text-[#067647] ring-1 ring-inset ring-[#ABEFC6]">
            <TickCircle size={28} color="currentColor" variant="Bold" />
          </span>
          <div className="flex flex-col items-center gap-2">
            <span className="inline-flex items-center self-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-gradient-to-br from-[#ECFDF3] to-[#D1FADF] text-[#067647] ring-1 ring-inset ring-[#ABEFC6] px-2.5 py-1 rounded-full">
              Check your inbox
            </span>
            <h3 className="text-[clamp(1.5rem,2.6vw,2rem)] text-center leading-tight font-bold tracking-tight">
              We&apos;ve got it from here
            </h3>
            <p className="text-sm text-[#475467] max-w-md leading-relaxed">
              {FORGOT_PASSWORD_GENERIC_MESSAGE}
            </p>
          </div>

          <div className="w-full rounded-xl border border-[#E0DDFF]/60 bg-gradient-to-br from-[#FBFAFF] via-white to-[#F4F3FF]/40 p-4 flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#3850d9] ring-1 ring-inset ring-[#E0DDFF] flex-shrink-0">
              <Sms size={16} color="currentColor" variant="Bold" />
            </span>
            <div className="flex flex-col text-left">
              <span className="text-xs font-semibold text-[#344054]">
                Sent to
              </span>
              <span className="text-sm font-mono text-[#101828] break-all">
                {submittedEmail}
              </span>
            </div>
          </div>

          <p className="text-xs text-[#667085] max-w-md">
            The link expires soon for your security. Didn&apos;t receive it?
            Check your spam folder or{" "}
            <button
              type="button"
              onClick={() => setSubmittedEmail(null)}
              className="font-semibold text-[#3850d9] hover:underline cursor-pointer"
            >
              try a different email
            </button>
            .
          </p>

          <Link
            href="/sign-in"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3850d9] hover:underline mt-2"
          >
            <ArrowLeft2 size={14} color="currentColor" />
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-[clamp(1.5rem,3vw,3rem)] max-lg:w-[92%] w-[68%] mx-auto">
      <div className="flex flex-col items-center gap-3 lg:hidden">
        <AllBlueLogo />
      </div>

      <div className="flex flex-col items-center gap-2">
        <span className="inline-flex items-center self-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-gradient-to-br from-[#F4F3FF] to-[#EEF2FF] text-[#3850d9] ring-1 ring-inset ring-[#E0DDFF] px-2.5 py-1 rounded-full">
          Reset password
        </span>
        <h3 className="text-[clamp(1.75rem,3vw,2.5rem)] text-center leading-tight font-bold tracking-tight">
          Forgot your{" "}
          <span className="bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
            password
          </span>
          ?
        </h3>
        <p className="text-sm text-[#475467] text-center max-w-md">
          Enter the email tied to your account and we&apos;ll send you a secure
          link to set a new password.
        </p>
      </div>

      <form
        onSubmit={form.onSubmit(handleSubmit)}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-[#344054]">Email</label>
          <TextInput
            variant="secondary"
            placeholder="you@company.com"
            className="w-full"
            autoFocus
            {...form.getInputProps("email")}
          />
        </div>

        <Button
          className="w-full"
          variant="primary"
          size="md"
          type="submit"
          loading={forgot.isPending}
          rightSection={<ArrowRight size={16} color="#fff" />}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !text-white !shadow-[0_8px_22px_-8px_rgba(74,58,255,0.55)] !border-0 !h-11 !font-semibold transition-opacity",
          }}
        >
          Send reset link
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
