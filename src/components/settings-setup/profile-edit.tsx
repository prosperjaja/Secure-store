"use client";

import { useEffect } from "react";
import { useForm, yupResolver } from "@mantine/form";
import * as yup from "yup";

import { Button } from "../ui/mantine/button";
import { TextInput } from "../ui/mantine/TextInput";
import { Card } from "../ui/page";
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
    <form onSubmit={form.onSubmit(handleSubmit)}>
      <Card
        title="Edit details"
        description="Update your personal details. Email and role are managed by your administrator."
        bodyClassName="flex flex-col gap-4"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextInput
            label="First name"
            placeholder="John"
            {...form.getInputProps("firstName")}
          />
          <TextInput
            label="Last name"
            placeholder="Doe"
            {...form.getInputProps("lastName")}
          />
          <TextInput
            label={
              <>
                Middle name{" "}
                <span className="font-normal text-gray-400">(optional)</span>
              </>
            }
            placeholder="Robert"
            {...form.getInputProps("middleName")}
          />
          <TextInput
            label="Phone number"
            placeholder="+234 800 000 0000"
            {...form.getInputProps("phoneNumber")}
          />
        </div>

        <TextInput
          label="Email address"
          value={profile?.email ?? ""}
          readOnly
          description="Contact support to change your email. It routes your security codes, so the change needs extra verification."
          inputWrapperOrder={["label", "input", "description", "error"]}
          classNames={{ input: "!bg-gray-50 !text-gray-500" }}
        />

        {profile?.contactEmail && (
          <TextInput
            label="Contact email"
            value={profile.contactEmail}
            readOnly
            description="This is where we send your OTPs and password reset links. Contact support to update it."
            inputWrapperOrder={["label", "input", "description", "error"]}
            classNames={{ input: "!bg-gray-50 !text-gray-500" }}
          />
        )}

        <div className="-mx-5 -mb-5 mt-2 flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-4">
          <Button variant="default" type="button" onClick={onSave}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            loading={update.isPending}
            disabled={!form.isDirty()}
          >
            Save changes
          </Button>
        </div>
      </Card>
    </form>
  );
};
