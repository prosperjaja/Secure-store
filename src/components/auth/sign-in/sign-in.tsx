"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { useForm } from "@mantine/form";
import { ArrowDown2, ArrowRight } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { Checkbox } from "../../ui/mantine/checkbox";
import { PasswordInput } from "../../ui/mantine/password-input";
import { TextInput } from "../../ui/mantine/TextInput";
import { AllBlueLogo } from "../../shared/icons";
import { useLogin } from "../../../hooks/auth/use-login";

export const SignIn = () => {
  const login = useLogin();
  // The warehouse-desk path is niche — only WMs at shared-credential
  // warehouses use it. Keep it tucked behind a disclosure so the default
  // sign-in stays clean for the 95%+ who don't need it.
  const [otherOptionsOpen, setOtherOptionsOpen] = useState(false);

  const form = useForm({
    initialValues: { email: "", password: "" },
    validate: {
      email: (v) =>
        /^\S+@\S+\.\S+$/.test(v) ? null : "Enter a valid email address",
      password: (v) => (v.length >= 6 ? null : "Password is too short"),
    },
  });

  return (
    <div className="flex flex-col gap-6 p-[clamp(1.5rem,3vw,3rem)] max-lg:w-[92%] w-[68%] mx-auto">
      <div className="flex flex-col items-center gap-3 lg:hidden">
        <AllBlueLogo />
      </div>

      <div className="flex flex-col items-center gap-2">
        <span className="inline-flex items-center self-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-gradient-to-br from-[#F4F3FF] to-[#EEF2FF] text-[#3850d9] ring-1 ring-inset ring-[#E0DDFF] px-2.5 py-1 rounded-full">
          Sign in
        </span>
        <h3 className="text-[clamp(1.75rem,3vw,2.5rem)] text-center leading-tight font-bold tracking-tight">
          Welcome back to{" "}
          <span className="bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
            SecureStore
          </span>
        </h3>
        <p className="text-sm text-[#475467] text-center max-w-md">
          Sign in to access your dashboard, manage receipts, and track your
          commodities in real time.
        </p>
      </div>

      <form
        onSubmit={form.onSubmit((values) => login.mutate(values))}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-[#344054]">Email</label>
          <TextInput
            variant="secondary"
            placeholder="you@company.com"
            className="w-full"
            {...form.getInputProps("email")}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-[#344054]">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-[#3850d9] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            variant="secondary"
            placeholder="Enter your password"
            className="w-full"
            {...form.getInputProps("password")}
          />
        </div>

        <Checkbox
          label={
            <span className="text-[#475467] text-xs font-medium">
              Keep me signed in for 30 days
            </span>
          }
          size="xs"
        />

        <Button
          className="w-full"
          variant="primary"
          size="md"
          type="submit"
          loading={login.isPending}
          rightSection={<ArrowRight size={16} color="#fff" />}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !text-white !shadow-[0_8px_22px_-8px_rgba(74,58,255,0.55)] !border-0 !h-11 !font-semibold transition-opacity",
          }}
        >
          Sign in to your account
        </Button>

        <div className="flex items-center gap-3 my-1">
          <span className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
          <span className="text-[10px] font-bold text-[#98A2B3] uppercase tracking-wider">
            or continue with
          </span>
          <span className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
        </div>

        {/* Warehouse-desk sign-in lives behind an "Other options"
            disclosure — niche path for WMs using a shared warehouse
            credential. Collapsed by default so the standard sign-in
            stays focused; expandable for the few who need it. */}
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => setOtherOptionsOpen((v) => !v)}
            aria-expanded={otherOptionsOpen}
            aria-controls="other-signin-options"
            className={clsx(
              "group relative self-center inline-flex items-center gap-2 pl-3 pr-1.5 h-8 rounded-full text-[11px] font-bold tracking-[0.06em] uppercase",
              "transition-all duration-200 cursor-pointer ring-1 ring-inset",
              "shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
              otherOptionsOpen
                ? "bg-gradient-to-r from-[#EEF2FF] via-[#F4F3FF] to-[#FBFAFF] text-[#3850d9] ring-[#C7C0FF] shadow-[0_4px_14px_-6px_rgba(74,58,255,0.35)]"
                : "bg-white text-[#667085] ring-[#E5E7EB] hover:text-[#3850d9] hover:ring-[#C7C0FF] hover:shadow-[0_4px_14px_-6px_rgba(74,58,255,0.25)]",
            )}
          >
            {/* Soft brand glow that fades in on hover / open */}
            <span
              aria-hidden
              className={clsx(
                "pointer-events-none absolute inset-0 rounded-full bg-gradient-to-r from-[#3850d9]/0 via-[#7a4cff]/8 to-[#3850d9]/0 transition-opacity duration-300",
                otherOptionsOpen
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100",
              )}
            />
            <span className="relative">
              {otherOptionsOpen ? "Hide options" : "Other sign-in options"}
            </span>
            <span
              className={clsx(
                "relative inline-flex items-center justify-center w-5 h-5 rounded-full transition-all duration-200",
                otherOptionsOpen
                  ? "bg-gradient-to-br from-[#3850d9] to-[#7a4cff] text-white shadow-[0_3px_10px_-3px_rgba(74,58,255,0.6)]"
                  : "bg-[#F4F3FF] text-[#3850d9] ring-1 ring-inset ring-[#E0DDFF] group-hover:bg-gradient-to-br group-hover:from-[#3850d9] group-hover:to-[#7a4cff] group-hover:text-white group-hover:ring-transparent",
              )}
            >
              <ArrowDown2
                size={10}
                color="currentColor"
                variant="Bold"
                className={clsx(
                  "transition-transform duration-300 ease-out",
                  otherOptionsOpen ? "rotate-180" : "rotate-0",
                )}
              />
            </span>
          </button>

          <div
            id="other-signin-options"
            className={clsx(
              "grid transition-all duration-300 ease-out",
              otherOptionsOpen
                ? "grid-rows-[1fr] opacity-100 mt-2"
                : "grid-rows-[0fr] opacity-0",
            )}
          >
            <div className="overflow-hidden">
              <Link
                href="/warehouse-sign-in"
                className="group inline-flex w-full items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gradient-to-r from-[#FBFAFF] via-white to-[#FFFAEB]/60 hover:border-[#FEDF89] hover:shadow-[0_6px_18px_-12px_rgba(245,158,11,0.45)] transition-all"
              >
                <span className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#FFFAEB] ring-1 ring-inset ring-[#FEDF89] text-[#B54708]">
                    <svg
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="currentColor"
                      aria-hidden
                    >
                      <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
                    </svg>
                  </span>
                  <span className="flex flex-col leading-tight text-left">
                    <span className="text-[13px] font-semibold text-[#101828]">
                      Sign in at the warehouse desk
                    </span>
                    <span className="text-[11px] text-[#667085]">
                      For WMs using a shared warehouse credential
                    </span>
                  </span>
                </span>
                <ArrowRight
                  size={14}
                  color="#98A2B3"
                  className="group-hover:text-[#B54708] transition-colors"
                />
              </Link>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
