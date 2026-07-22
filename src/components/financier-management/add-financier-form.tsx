"use client";

import { useState } from "react";
import { CopyButton, TextInput } from "@mantine/core";
import { Bank, Copy, People, TickCircle } from "iconsax-reactjs";

import { FinancierUserCredentials } from "@/src/api/types/collateral";
import { useCreateFinancier } from "@/src/hooks/admin-financiers/use-admin-financiers";
import {
  ActionButton,
  CredentialsCard,
  DrawerShell,
  SectionCard,
  fieldClasses,
} from "../shared/collateral-ui";
import {
  DocumentUploadField,
  UploadedDoc,
} from "../shared/document-upload-field";

type AddFinancierFormProps = {
  onClose: () => void;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Drawer content: TA creates the financier org + its first user in one step
 * (decision Q5). The BE returns the first user's temporary password exactly
 * once, so on success this switches to a one-time credentials view.
 */
export const AddFinancierForm = ({ onClose }: AddFinancierFormProps) => {
  const createFinancier = useCreateFinancier();

  const [name, setName] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseDoc, setLicenseDoc] = useState<UploadedDoc | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [credentials, setCredentials] =
    useState<FinancierUserCredentials | null>(null);

  const canSubmit =
    name.trim().length > 1 &&
    licenseNumber.trim().length > 0 &&
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    EMAIL_RE.test(email.trim());

  const submit = () => {
    if (!canSubmit || createFinancier.isPending) return;
    createFinancier.mutate(
      {
        name: name.trim(),
        licenseNumber: licenseNumber.trim(),
        licenseDocUrl: licenseDoc?.url ?? undefined,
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
      eyebrow="New financier"
      title="Add a financial institution"
      subtitle="Create the institution and its first user in one step — you'll get their one-time login credentials to share."
      icon={<Bank size={20} color="#fff" variant="Bold" />}
      onClose={onClose}
      closeDisabled={createFinancier.isPending}
      footer={
        <>
          <ActionButton
            variant="subtle"
            onClick={onClose}
            disabled={createFinancier.isPending}
          >
            Cancel
          </ActionButton>
          <ActionButton
            variant="primary"
            onClick={submit}
            disabled={!canSubmit || createFinancier.isPending}
          >
            {createFinancier.isPending ? "Creating…" : "Create Financier"}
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
        subtitle="The bank or financial institution receiving pledges."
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
            withAsterisk
            placeholder="e.g. CBN-AB-2026-014"
            value={licenseNumber}
            onChange={(e) => setLicenseNumber(e.currentTarget.value)}
            classNames={{
              ...fieldClasses,
              input: `${fieldClasses.input} font-mono tracking-wider`,
            }}
          />
        </div>

        <DocumentUploadField
          kind="LICENSE_DOC"
          label="License document"
          optional
          value={licenseDoc}
          onChange={setLicenseDoc}
          disabled={createFinancier.isPending}
        />
      </SectionCard>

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
    </DrawerShell>
  );
};
