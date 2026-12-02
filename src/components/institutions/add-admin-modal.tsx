"use client";

import { useState } from "react";
import { CopyButton, Modal, TextInput } from "@mantine/core";
import { Copy } from "iconsax-reactjs";

import { AddTenantAdminResponse } from "@/src/api/types/admin-global";
import { SentLink } from "@/src/api/types/auth";
import { useSendPasswordReset } from "@/src/hooks/admin-global/use-admin-users";
import { useAddTenantAdmin } from "@/src/hooks/admin-global/use-tenants";
import {
  CredentialsCard,
  ModalFooter,
  ModalHeader,
  fieldClasses,
} from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { brand, gray } from "../ui/tokens";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Props = {
  tenant: { id: string; name: string };
  opened: boolean;
  onClose: () => void;
};

/**
 * Recovery: another tenant admin for an organisation whose only admin left
 * or whose first admin's email was wrong. Made like the first admin at
 * onboarding: a sign-in email is issued and they set their own password
 * from an emailed link, so the dialog switches to a hand-off view saying
 * where the link went instead of closing.
 */
export const AddAdminModal = ({ tenant, opened, onClose }: Props) => {
  const addAdmin = useAddTenantAdmin();
  const sendReset = useSendPasswordReset();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [created, setCreated] = useState<{
    res: AddTenantAdminResponse;
    /** The invite, or a link sent again from here. */
    link: SentLink | null;
  } | null>(null);

  const emailValue = email.trim();
  const emailValid = EMAIL_RE.test(emailValue);
  const canSubmit =
    firstName.trim().length > 0 && lastName.trim().length > 0 && emailValid;

  const reset = () => {
    setFirstName("");
    setLastName("");
    setEmail("");
    setEmailTouched(false);
    setCreated(null);
  };

  const close = () => {
    if (addAdmin.isPending) return;
    reset();
    onClose();
  };

  const submit = () => {
    setEmailTouched(true);
    if (!canSubmit || addAdmin.isPending) return;
    addAdmin.mutate(
      {
        tenantId: tenant.id,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: emailValue,
      },
      { onSuccess: (res) => setCreated({ res, link: res.invite }) },
    );
  };

  const resendLink = () => {
    if (!created) return;
    sendReset.mutate(created.res.user.id, {
      onSuccess: (sent) => setCreated((c) => (c ? { ...c, link: sent } : c)),
    });
  };

  return (
    <Modal
      opened={opened}
      onClose={close}
      centered
      size="md"
      padding={0}
      withCloseButton={false}
      // The hand-off is where a failed email is sent again: a stray click
      // mustn't lose it.
      closeOnClickOutside={!created}
    >
      {created ? (
        <>
          <ModalHeader
            eyebrow="Admin added"
            title={`${created.res.user.firstName} ${created.res.user.lastName} is now an admin of ${tenant.name}`}
            description="They set their own password from a link we email them, then sign in with the email below."
            onClose={close}
          />
          <div className="flex flex-col gap-4 p-5">
            <CredentialsCard
              email={created.res.credentials.email}
              link={created.link}
              onResend={resendLink}
              resending={sendReset.isPending}
              copyControl={
                <CopyButton value={created.res.credentials.email}>
                  {({ copied, copy }) => (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={copy}
                      leftSection={<Copy size={14} color={gray[600]} />}
                    >
                      {copied ? "Copied" : "Copy email"}
                    </Button>
                  )}
                </CopyButton>
              }
            />
          </div>
          <ModalFooter>
            <Button variant="primary" onClick={close}>
              Done
            </Button>
          </ModalFooter>
        </>
      ) : (
        <>
          <ModalHeader
            eyebrow={tenant.name}
            title="Add an admin"
            description="For when the organisation's admin has left or can't be reached. The new admin can manage its warehouses, staff and clients."
            onClose={close}
            closeDisabled={addAdmin.isPending}
          />
          <div className="flex flex-col gap-4 p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextInput
                label="First name"
                withAsterisk
                placeholder="e.g. Amina"
                value={firstName}
                onChange={(e) => setFirstName(e.currentTarget.value)}
                disabled={addAdmin.isPending}
                data-autofocus
                classNames={fieldClasses}
              />
              <TextInput
                label="Last name"
                withAsterisk
                placeholder="e.g. Yusuf"
                value={lastName}
                onChange={(e) => setLastName(e.currentTarget.value)}
                disabled={addAdmin.isPending}
                classNames={fieldClasses}
              />
            </div>
            <TextInput
              label="Work email"
              withAsterisk
              type="email"
              placeholder="name@organisation.com"
              description="The link to set their password goes here. They sign in with an email we issue."
              value={email}
              onChange={(e) => setEmail(e.currentTarget.value)}
              onBlur={() => setEmailTouched(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submit();
              }}
              error={
                emailTouched && emailValue && !emailValid
                  ? "Enter a full email address, like name@organisation.com."
                  : undefined
              }
              disabled={addAdmin.isPending}
              classNames={fieldClasses}
            />
            <p className="flex items-start gap-2 text-xs text-gray-500">
              <span
                aria-hidden
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: brand[500] }}
              />
              Recorded in the activity log, with you as the admin who added
              them.
            </p>
          </div>
          <ModalFooter>
            <Button
              variant="default"
              onClick={close}
              disabled={addAdmin.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={submit}
              disabled={!canSubmit}
              loading={addAdmin.isPending}
            >
              Add admin
            </Button>
          </ModalFooter>
        </>
      )}
    </Modal>
  );
};
