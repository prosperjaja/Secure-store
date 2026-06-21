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
  middleName: string;
  phoneNumber: string;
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
  // Optional fields: empty strings are fine. The BE normalises "" → null.
  middleName: yup.string().trim().max(80, "Too long").optional(),
  phoneNumber: yup
    .string()
    .trim()
    .max(32, "Too long")
    // Accept E.164 or local — both pass on the BE. Reject only obviously
    // malformed values rather than over-fitting a single format.
    .matches(/^[+\d][\d\s()-]{4,}$/, {
      message: "Doesn't look like a phone number",
      excludeEmptyString: true,
    })
    .optional(),
});

/**
 * "" represents "the user cleared this field". We send "" so the BE
 * normalises to null. `null` from the upstream profile (field never set)
 * also renders as "" in the input. Omitting the key is reserved for
 * "field unchanged" — handled by skipping unchanged values on submit.
 */
const blankIfNull = (v?: string | null) => v ?? "";

export const ProfileEdit = ({ onSave }: ProfileEditProps) => {
  const { data: profile } = useMyProfile();
  const update = useUpdateMyProfile();

  const initial: FormValues = {
    firstName: blankIfNull(profile?.firstName),
    lastName: blankIfNull(profile?.lastName),
    middleName: blankIfNull(profile?.middleName),
    phoneNumber: blankIfNull(profile?.phoneNumber),
  };

  const form = useForm<FormValues>({
    initialValues: initial,
    validate: yupResolver(schema),
  });

  // Hydrate the form whenever the upstream profile lands or changes.
  useEffect(() => {
    if (profile) {
      const next: FormValues = {
        firstName: blankIfNull(profile.firstName),
        lastName: blankIfNull(profile.lastName),
        middleName: blankIfNull(profile.middleName),
        phoneNumber: blankIfNull(profile.phoneNumber),
      };
      form.setValues(next);
      form.resetDirty(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    profile?.firstName,
    profile?.lastName,
    profile?.middleName,
    profile?.phoneNumber,
  ]);

  const handleSubmit = async (values: FormValues) => {
    // Only send fields the user actually changed. Skipping the rest lets
    // the BE leave them untouched. We deliberately do NOT send `null` for
    // empties — the BE's normalise-empty-to-null behaviour means sending
    // "" already clears them.
    const payload: Partial<FormValues> = {};
    if (values.firstName.trim() !== initial.firstName)
      payload.firstName = values.firstName.trim();
    if (values.lastName.trim() !== initial.lastName)
      payload.lastName = values.lastName.trim();
    if (values.middleName.trim() !== initial.middleName)
      payload.middleName = values.middleName.trim();
    if (values.phoneNumber.trim() !== initial.phoneNumber)
      payload.phoneNumber = values.phoneNumber.trim();

    if (Object.keys(payload).length === 0) {
      onSave();
      return;
    }

    await update.mutateAsync(payload);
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-[#344054]">
              Middle name <span className="text-[#98A2B3]">(optional)</span>
            </span>
            <TextInput
              placeholder="Robert"
              classNames={{ input: "!h-11" }}
              {...form.getInputProps("middleName")}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-[#344054]">
              Phone number
            </span>
            <TextInput
              placeholder="+234 800 000 0000"
              classNames={{ input: "!h-11" }}
              {...form.getInputProps("phoneNumber")}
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
            Contact support to change your email — it routes your security
            codes, so the swap needs a step-up.
          </span>
        </div>

        {profile?.contactEmail && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-[#344054]">
              Contact email
            </span>
            <TextInput
              value={profile.contactEmail}
              readOnly
              classNames={{
                input: "!h-11 !bg-[#F9FAFB] !text-[#667085]",
              }}
            />
            <span className="text-xs text-[#98A2B3]">
              This is where we send your OTPs and password reset links.
              Contact support to update it.
            </span>
          </div>
        )}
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
