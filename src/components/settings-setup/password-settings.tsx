"use client";

import { useState } from "react";
import { PinInput, Switch, Modal } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useForm, yupResolver } from "@mantine/form";
import * as yup from "yup";

import { Button } from "../ui/mantine/button";
import { TextInput } from "../ui/mantine/TextInput";
import { useChangePassword } from "../../hooks/users/use-change-password";

type FormValues = {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
};

const schema = yup.object({
  oldPassword: yup
    .string()
    .required("Enter your current password")
    .min(6, "Password is too short"),
  newPassword: yup
    .string()
    .required("Enter a new password")
    .min(6, "New password must be at least 6 characters")
    .notOneOf(
      [yup.ref("oldPassword")],
      "New password must be different from the current one"
    ),
  confirmPassword: yup
    .string()
    .required("Confirm the new password")
    .oneOf([yup.ref("newPassword")], "Passwords don't match"),
});

export const PasswordSettings = () => {
  const change = useChangePassword();

  const form = useForm<FormValues>({
    initialValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    validate: yupResolver(schema),
  });

  // PIN + 2FA are UI-only for now — endpoints will land in a follow-up release.
  const [pin, setPin] = useState("");
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [pendingToggleValue, setPendingToggleValue] = useState(false);
  const [confirmPin, setConfirmPin] = useState("");
  const [opened, { open, close }] = useDisclosure(false);

  const handleSubmit = async (values: FormValues) => {
    await change.mutateAsync({
      oldPassword: values.oldPassword,
      newPassword: values.newPassword,
    });
    form.reset();
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Change Password */}
      <form
        onSubmit={form.onSubmit(handleSubmit)}
        className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
        />
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-bold tracking-tight text-[#101828]">Password</h2>
          <p className="text-sm text-[#667085]">
            Update the password you use to sign into SecureStore.
          </p>
        </div>

        <div className="flex flex-col gap-4 w-full md:w-[60%]">
          <h3 className="text-base font-semibold text-[#101828]">
            Change password
          </h3>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Current password
            </label>
            <TextInput
              type="password"
              placeholder="Enter your current password"
              classNames={{ input: "!h-11" }}
              {...form.getInputProps("oldPassword")}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#344054]">
                New password
              </label>
              <TextInput
                type="password"
                placeholder="Enter new password"
                classNames={{ input: "!h-11" }}
                {...form.getInputProps("newPassword")}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#344054]">
                Confirm new password
              </label>
              <TextInput
                type="password"
                placeholder="Confirm new password"
                classNames={{ input: "!h-11" }}
                {...form.getInputProps("confirmPassword")}
              />
            </div>
          </div>

          <div className="flex items-center justify-start">
            <Button
              type="submit"
              variant="primary"
              loading={change.isPending}
              classNames={{
                root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50",
              }}
            >
              Update password
            </Button>
          </div>
        </div>
      </form>

      {/* Transaction PIN */}
      <div className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#12B76A] via-[#3CCB7F] to-[#12B76A] opacity-60"
        />
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-bold tracking-tight text-[#101828]">
            Transaction PIN
          </h3>
          <p className="text-sm text-[#667085]">
            Set a 4-digit PIN for quick and secure access to your account.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-[#344054]">
              Enter 4-digit PIN
            </span>
            <PinInput
              length={4}
              type="number"
              value={pin}
              onChange={setPin}
              size="lg"
              styles={{
                input: {
                  width: "50px",
                  height: "40px",
                  fontSize: "20px",
                  fontWeight: 600,
                  border: "1px solid #D0D5DD",
                  borderRadius: "8px",
                },
              }}
            />
          </div>

          <div className="flex items-center justify-start">
            <Button
              variant="primary"
              disabled={pin.length !== 4}
              classNames={{
                root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50",
              }}
            >
              Update PIN
            </Button>
          </div>
        </div>
      </div>

      {/* Two-Factor Authentication */}
      <div className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#F79009] via-[#FDB022] to-[#F79009] opacity-60"
        />
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <h3 className="text-base font-bold tracking-tight text-[#101828]">
              Two-factor Authentication
            </h3>
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-[#344054]">
                Enable 2FA with OTP
              </span>
              <p className="text-sm text-[#667085]">
                Add an extra layer of security to your account with SMS
                verification.
              </p>
            </div>
          </div>
          <Switch
            checked={is2FAEnabled}
            onChange={(event) => {
              setPendingToggleValue(event.currentTarget.checked);
              open();
            }}
            size="lg"
            color="#4F46E5"
            styles={{ track: { cursor: "pointer" } }}
          />
        </div>
      </div>

      {/* PIN Confirmation Modal */}
      <Modal
        opened={opened}
        onClose={() => {
          close();
          setConfirmPin("");
        }}
        title="Confirm with PIN"
        centered
        size="md"
        styles={{
          title: {
            fontSize: "18px",
            fontWeight: 600,
            color: "#101828",
          },
        }}
      >
        <div className="flex flex-col gap-6">
          <p className="text-sm text-[#667085]">
            Please enter your 4-digit transaction PIN to{" "}
            {pendingToggleValue ? "enable" : "disable"} Two-Factor
            Authentication.
          </p>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-[#344054]">
              Enter PIN
            </span>
            <PinInput
              length={4}
              type="number"
              value={confirmPin}
              onChange={setConfirmPin}
              size="lg"
              styles={{
                input: {
                  width: "50px",
                  height: "40px",
                  fontSize: "20px",
                  fontWeight: 600,
                  border: "1px solid #D0D5DD",
                  borderRadius: "8px",
                },
              }}
            />
          </div>

          <div className="flex items-center justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                close();
                setConfirmPin("");
              }}
              classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-4" }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={confirmPin.length !== 4}
              onClick={() => {
                setIs2FAEnabled(pendingToggleValue);
                close();
                setConfirmPin("");
              }}
              classNames={{
                root: "!bg-[#4F46E5] hover:!bg-[#4338CA] !rounded-lg !px-4",
              }}
            >
              Confirm
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
