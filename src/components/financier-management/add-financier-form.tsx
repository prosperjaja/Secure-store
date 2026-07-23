"use client";

import { useState } from "react";
import { CopyButton, TextInput, Textarea } from "@mantine/core";
import { Bank, Copy, People, TickCircle } from "iconsax-reactjs";

import {
  FinancierOrgAdminItem,
  FinancierUserCredentials,
} from "@/src/api/types/collateral";
import {
  useCreateFinancier,
  useUpdateFinancier,
} from "@/src/hooks/admin-financiers/use-admin-financiers";
import {
  ActionButton,
  CredentialsCard,
  DrawerShell,
  SectionCard,
  fieldClasses,
  textareaClasses,
} from "../shared/collateral-ui";
import {
  DocumentUploadField,
  UploadedDoc,
} from "../shared/document-upload-field";

type AddFinancierFormProps = {
  onClose: () => void;
  /** When provided the drawer runs in edit mode (PATCH instead of POST). */
  financier?: FinancierOrgAdminItem | null;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Drawer content: TA creates the financier org + its first user in one step
 * (decision Q5). The BE returns the first user's temporary password exactly
 * once, so on success this switches to a one-time credentials view.
 */
export const AddFinancierForm = ({
  onClose,
  financier,
}: AddFinancierFormProps) => {
  const isEdit = Boolean(financier);
  const createFinancier = useCreateFinancier();
  const updateFinancier = useUpdateFinancier();
  const pending = createFinancier.isPending || updateFinancier.isPending;

  const [name, setName] = useState(financier?.name ?? "");
  const [licenseNumber, setLicenseNumber] = useState(
    financier?.licenseNumber ?? "",
  );
  const [licenseDoc, setLicenseDoc] = useState<UploadedDoc | null>(
    financier?.licenseDocUrl
      ? { url: financier.licenseDocUrl, name: "License on file" }
      : null,
  );
  const [contactEmail, setContactEmail] = useState(
    financier?.contactEmail ?? "",
  );
  const [phoneNumber, setPhoneNumber] = useState(financier?.phoneNumber ?? "");
  const [address, setAddress] = useState(financier?.address ?? "");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [credentials, setCredentials] =
    useState<FinancierUserCredentials | null>(null);

  /*
   * Basic KYC only: banks are already heavily regulated and bristle at being
   * KYC'd, so the institution's name and a user to sign in are all we insist
   * on — licence details and contact info are captured when offered. Edit
   * mode touches the institution only; its users are managed separately.
   */
  const canSubmit = isEdit
    ? name.trim().length > 1
    : name.trim().length > 1 &&
      firstName.trim().length > 0 &&
      lastName.trim().length > 0 &&
      EMAIL_RE.test(email.trim());

  const submit = () => {
    if (!canSubmit || pending) return;

    if (isEdit && financier) {
      updateFinancier.mutate(
        {
          id: financier.id,
          payload: {
            name: name.trim(),
            licenseNumber: licenseNumber.trim() || undefined,
            licenseDocUrl: licenseDoc?.url ?? undefined,
            contactEmail: contactEmail.trim() || undefined,
            phoneNumber: phoneNumber.trim() || undefined,
            address: address.trim() || undefined,
          },
        },
        { onSuccess: onClose },
      );
      return;
    }

    createFinancier.mutate(
      {
        name: name.trim(),
        licenseNumber: licenseNumber.trim() || undefined,
        licenseDocUrl: licenseDoc?.url ?? undefined,
        contactEmail: contactEmail.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        address: address.trim() || undefined,
        firstUser: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
        },
      },
      { onSuccess: (res) => setCredentials(res.credentials) },
    );
  };

  if (credentials) {
    return (
      <DrawerShell
        eyebrow="Financier created"
        title={name.trim() || "Financier"}
        subtitle="The institution is live and its first user can sign in with the credentials below."
        icon={<TickCircle size={20} color="#fff" variant="Bold" />}
        onClose={onClose}
        footer={
          <ActionButton variant="primary" onClick={onClose}>
            Done
          </ActionButton>
        }
      >
        <CredentialsCard
          email={credentials.email}
          temporaryPassword={credentials.temporaryPassword}
          copyControl={
            <CopyButton
              value={`${credentials.email}\n${credentials.temporaryPassword}`}
            >
              {({ copied, copy }) => (
                <ActionButton variant="subtle" size="sm" onClick={copy}>
                  <Copy size={14} color="#344054" />
                  {copied ? "Copied!" : "Copy credentials"}
                </ActionButton>
              )}
            </CopyButton>
          }
        />
        <p className="text-xs text-[#98A2B3]">
          The user should rotate this password after their first sign-in
          (Settings → Password).
        </p>
      </DrawerShell>
    );
  }

  return (
    <DrawerShell
      eyebrow={isEdit ? "Edit financier" : "New financier"}
      title={isEdit ? financier!.name : "Add a financial institution"}
      subtitle={
        isEdit
          ? "Update the institution's details — use this to complete KYC, such as attaching a licence document captured after onboarding."
          : "Create the institution and its first user in one step — you'll get their one-time login credentials to share."
      }
      icon={<Bank size={20} color="#fff" variant="Bold" />}
      onClose={onClose}
      closeDisabled={pending}
      footer={
        <>
          <ActionButton variant="subtle" onClick={onClose} disabled={pending}>
            Cancel
          </ActionButton>
          <ActionButton
            variant="primary"
            onClick={submit}
            disabled={!canSubmit || pending}
          >
            {pending
              ? isEdit
                ? "Saving…"
                : "Creating…"
              : isEdit
                ? "Save changes"
                : "Create Financier"}
          </ActionButton>
        </>
      }
    >
      <SectionCard
        icon={<Bank size={16} color="currentColor" variant="Bold" />}
        iconColor="#175CD3"
        iconBg="bg-[#EFF8FF]"
        tint="bg-[radial-gradient(120%_120%_at_100%_0%,#EFF8FF_0%,#FFFFFF_55%)]"
        ring="ring-[#B2DDFF]/40"
        title="Institution"
        subtitle="Basic details only — regulated institutions are verified off-platform."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput
            label="Institution name"
            withAsterisk
            placeholder="e.g. Access Bank"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            classNames={fieldClasses}
          />
          <TextInput
            label="License number"
            placeholder="e.g. CBN-AB-2026-014"
            value={licenseNumber}
            onChange={(e) => setLicenseNumber(e.currentTarget.value)}
            classNames={{
              ...fieldClasses,
              input: `${fieldClasses.input} font-mono tracking-wider`,
            }}
          />
          <TextInput
            label="Contact email"
            placeholder="collateral@bank.com"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.currentTarget.value)}
            classNames={fieldClasses}
          />
          <TextInput
            label="Phone number"
            placeholder="+234…"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.currentTarget.value)}
            classNames={fieldClasses}
          />
        </div>

        <Textarea
          label="Head office address"
          placeholder="Street, city, state"
          minRows={2}
          value={address}
          onChange={(e) => setAddress(e.currentTarget.value)}
          classNames={textareaClasses}
        />

        <DocumentUploadField
          kind="LICENSE_DOC"
          label="License document"
          optional
          value={licenseDoc}
          onChange={setLicenseDoc}
          disabled={pending}
        />
      </SectionCard>

      {/* Users are invited from the team modal once the org exists. */}
      {isEdit ? null : (
      <SectionCard
        icon={<People size={16} color="currentColor" variant="Bold" />}
        iconColor="#5925DC"
        iconBg="bg-[#F4F3FF]"
        tint="bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]"
        ring="ring-[#E0DDFF]/60"
        title="First user"
        subtitle="They'll manage pledges and can be joined by colleagues later."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput
            label="First name"
            withAsterisk
            placeholder="e.g. Ade"
            value={firstName}
            onChange={(e) => setFirstName(e.currentTarget.value)}
            classNames={fieldClasses}
          />
          <TextInput
            label="Last name"
            withAsterisk
            placeholder="e.g. Bello"
            value={lastName}
            onChange={(e) => setLastName(e.currentTarget.value)}
            classNames={fieldClasses}
          />
        </div>
        <TextInput
          label="Work email"
          withAsterisk
          type="email"
          placeholder="name@bank.com"
          value={email}
          onChange={(e) => setEmail(e.currentTarget.value)}
          error={
            email.trim() && !EMAIL_RE.test(email.trim())
              ? "Enter a valid email address"
              : undefined
          }
          classNames={fieldClasses}
        />
      </SectionCard>
      )}
    </DrawerShell>
  );
};
