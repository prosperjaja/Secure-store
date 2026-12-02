"use client";

import { useState } from "react";
import { TextInput, Textarea } from "@mantine/core";

import { SentLink } from "@/src/api/types/auth";
import {
  CreateFinancierOrgResponse,
  FinancierOrgAdminItem,
} from "@/src/api/types/collateral";
import {
  useCreateFinancier,
  useUpdateFinancier,
} from "@/src/hooks/admin-financiers/use-admin-financiers";
import { useSendPasswordReset } from "@/src/hooks/admin-global/use-admin-users";
import {
  DocumentUploadField,
  UploadedDoc,
} from "../shared/document-upload-field";
import { Button } from "../ui/mantine/button";
import { CredentialsPanel, FormDrawer, FormSection } from "./parts";

type AddFinancierFormProps = {
  onClose: () => void;
  /** When provided the drawer runs in edit mode (PATCH instead of POST). */
  financier?: FinancierOrgAdminItem | null;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Drawer content: the global admin creates the financier org + its first user in one step
 * (decision Q5). The first user sets their own password from an emailed
 * link, so on success this switches to a hand-off view: their sign-in
 * email, and whether the link went.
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
  const [created, setCreated] = useState<CreateFinancierOrgResponse | null>(
    null,
  );
  // Where the link to set a password went: the invite, or one sent again.
  const [link, setLink] = useState<SentLink | null>(null);
  const sendReset = useSendPasswordReset();
  // The first user, for "Send link again".
  const firstUserId = created?.credentials.userId;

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
      // A field the admin emptied goes as "" so the backend clears it (for
      // the licence document, "" means no document); one that was never
      // set stays out of the payload.
      const edited = (value: string, stored?: string | null) =>
        value.trim() || (stored ? "" : undefined);
      updateFinancier.mutate(
        {
          id: financier.id,
          payload: {
            name: name.trim(),
            licenseNumber: edited(licenseNumber, financier.licenseNumber),
            licenseDocUrl: edited(licenseDoc?.url ?? "", financier.licenseDocUrl),
            contactEmail: contactEmail.trim() || undefined,
            phoneNumber: edited(phoneNumber, financier.phoneNumber),
            address: edited(address, financier.address),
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
      {
        onSuccess: (res) => {
          setCreated(res);
          setLink(res.invite);
        },
      },
    );
  };

  if (created) {
    return (
      <FormDrawer
        title={`${name.trim() || "Financier"} created`}
        description="The institution is live. Its first user sets their own password from a link we email them, then signs in with the email below."
        onClose={onClose}
        footer={
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        }
      >
        <CredentialsPanel
          email={created.credentials.email}
          link={link}
          onResend={
            firstUserId
              ? () =>
                  sendReset.mutate(firstUserId, {
                    onSuccess: (sent) => setLink(sent),
                  })
              : undefined
          }
          resending={sendReset.isPending}
        />
      </FormDrawer>
    );
  }

  return (
    <FormDrawer
      title={isEdit ? `Edit ${financier!.name}` : "Add a financial institution"}
      description={
        isEdit
          ? "Update the institution's details, for example to attach a licence document captured after onboarding."
          : "Create the institution and its first user in one step. We email them a link to set their password."
      }
      onClose={onClose}
      closeDisabled={pending}
      footer={
        <>
          <Button variant="default" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            disabled={!canSubmit}
            loading={pending}
          >
            {isEdit ? "Save changes" : "Create financier"}
          </Button>
        </>
      }
    >
      <FormSection
        title="Institution"
        description="Basic details only. Regulated institutions are verified off-platform."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextInput
            label="Institution name"
            withAsterisk
            placeholder="e.g. Access Bank"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
          />
          <TextInput
            label="License number"
            placeholder="e.g. CBN-AB-2026-014"
            value={licenseNumber}
            onChange={(e) => setLicenseNumber(e.currentTarget.value)}
            classNames={{ input: "font-mono" }}
          />
          <TextInput
            label="Contact email"
            placeholder="collateral@bank.com"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.currentTarget.value)}
          />
          <TextInput
            label="Phone number"
            placeholder="+234…"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.currentTarget.value)}
          />
        </div>

        <Textarea
          label="Head office address"
          placeholder="Street, city, state"
          minRows={2}
          value={address}
          onChange={(e) => setAddress(e.currentTarget.value)}
        />

        <DocumentUploadField
          kind="LICENSE_DOC"
          label="License document"
          optional
          value={licenseDoc}
          onChange={setLicenseDoc}
          disabled={pending}
        />
      </FormSection>

      {/* Users are invited from the team modal once the org exists. */}
      {isEdit ? null : (
        <div className="border-t border-gray-100 pt-6">
          <FormSection
            title="First user"
            description="They'll manage pledges and can invite colleagues later."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextInput
                label="First name"
                withAsterisk
                placeholder="e.g. Ade"
                value={firstName}
                onChange={(e) => setFirstName(e.currentTarget.value)}
              />
              <TextInput
                label="Last name"
                withAsterisk
                placeholder="e.g. Bello"
                value={lastName}
                onChange={(e) => setLastName(e.currentTarget.value)}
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
            />
          </FormSection>
        </div>
      )}
    </FormDrawer>
  );
};
