"use client";

import Link from "next/link";
import { useForm } from "@mantine/form";
import { ArrowRight } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { Checkbox } from "../../ui/mantine/checkbox";
import { PasswordInput } from "../../ui/mantine/password-input";
import { TextInput } from "../../ui/mantine/TextInput";
import { GoogleIcon, AllBlueLogo } from "../../shared/icons";
import { useLogin } from "../../../hooks/auth/use-login";

export const SignIn = () => {
  const login = useLogin();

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

        <Button
          leftSection={<GoogleIcon />}
          className="w-full"
          variant="outline"
          size="md"
          type="button"
          classNames={{
            root: "!rounded-lg !border-gray-200 hover:!bg-gray-50 !h-11 !font-semibold transition-colors",
          }}
        >
          Continue with Google
        </Button>

        <p className="text-[#475467] text-sm text-center mt-1">
          Don&apos;t have an account?{" "}
          <Link
            href="/sign-up"
            className="font-bold text-[#3850d9] hover:underline"
          >
            Create one
          </Link>
        </p>
      </form>
    </div>
  );
};
