"use client";

import { useEffect } from "react";
import { useForm, yupResolver } from "@mantine/form";
import * as yup from "yup";

import { Button } from "../ui/mantine/button";
import { TextInput } from "../ui/mantine/TextInput";
import { useMyProfile } from "../../hooks/users/use-my-profile";
import { useUpdateMyProfile } from "../../hooks/users/use-update-my-profile";

interface ProfileEditProps {
  onSave: () => void;
}

type FormValues = {
  firstName: string;
  lastName: string;
};

const schema = yup.object({
  firstName: yup
    .string()
    .trim()
    .min(2, "First name is too short")
    .required("First name is required"),
  lastName: yup
    .string()
    .trim()
    .min(2, "Last name is too short")
    .required("Last name is required"),
});

export const ProfileEdit = ({ onSave }: ProfileEditProps) => {
  const { data: profile } = useMyProfile();
  const update = useUpdateMyProfile();

  const form = useForm<FormValues>({
    initialValues: {
      firstName: profile?.firstName ?? "",
      lastName: profile?.lastName ?? "",
    },
    validate: yupResolver(schema),
  });

  // Hydrate the form whenever the upstream profile lands or changes.
  useEffect(() => {
    if (profile) {
      form.setValues({
        firstName: profile.firstName ?? "",
        lastName: profile.lastName ?? "",
      });
      form.resetDirty({
        firstName: profile.firstName ?? "",
        lastName: profile.lastName ?? "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.firstName, profile?.lastName]);

  const handleSubmit = async (values: FormValues) => {
    await update.mutateAsync({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
    });
    onSave();
  };

  return (
    <form
      onSubmit={form.onSubmit(handleSubmit)}
      className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
      />
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-bold tracking-tight text-[#101828]">
          Edit detail information
        </h2>
        <p className="text-sm text-[#667085]">
          Update your personal details. Email and role are managed by your
          administrator.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-[#344054]">
            First & Last name
          </span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <TextInput
              placeholder="John"
              classNames={{ input: "!h-11" }}
              {...form.getInputProps("firstName")}
            />
            <TextInput
              placeholder="Doe"
              classNames={{ input: "!h-11" }}
              {...form.getInputProps("lastName")}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-[#344054]">
            Email address
          </span>
          <TextInput
            value={profile?.email ?? ""}
            readOnly
            classNames={{
              input: "!h-11 !bg-[#F9FAFB] !text-[#667085]",
            }}
          />
          <span className="text-xs text-[#98A2B3]">
            Contact support to change your email.
          </span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-dashed border-gray-200">
        <Button
          variant="default"
          type="button"
          onClick={onSave}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD]" }}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          type="submit"
          loading={update.isPending}
          disabled={!form.isDirty()}
          classNames={{
            root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50 disabled:!shadow-none",
          }}
        >
          Save changes
        </Button>
      </div>
    </form>
  );
};
