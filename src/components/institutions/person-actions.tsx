"use client";

import { useState } from "react";
import { Modal, TextInput, Textarea } from "@mantine/core";
import {
  Danger,
  InfoCircle,
  Key,
  Slash,
  Sms,
  TickCircle,
} from "iconsax-reactjs";

import { TenantManagerItem } from "@/src/api/types/admin-global";
import { API_ERR } from "@/src/api/types/common";
import {
  useDisableUser,
  useEnableUser,
  useSendPasswordReset,
  useUpdateContactEmail,
} from "@/src/hooks/admin-global/use-admin-users";
import { errorCode } from "@/src/lib/notifications";
import { PersonAvatar } from "../shared/person-avatar";
import {
  ModalFooter,
  ModalHeader,
  Notice,
  RowMenu,
  fieldClasses,
  textareaClasses,
} from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { Checkbox } from "../ui/mantine/checkbox";
import { StatusBadge } from "../ui/status-badge";
import { gray, semantic } from "../ui/tokens";

export type PersonActionKind = "reset" | "contact" | "disable";

const fullName = (p: Pick<TenantManagerItem, "firstName" | "lastName">) =>
  `${p.firstName} ${p.lastName}`.trim();

/** INACTIVE means disabled platform-side: they can't sign in. */
export const isDisabledPerson = (p?: Pick<TenantManagerItem, "status">) =>
  p?.status?.toUpperCase() === "INACTIVE";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A person's INACTIVE means disabled platform-side — say so, in red. */
const PersonStatus = ({ status }: { status?: string }) =>
  status?.toUpperCase() === "INACTIVE" ? (
    <StatusBadge status="INACTIVE" tone="danger" label="Disabled" />
  ) : (
    <StatusBadge status={status} />
  );

/**
 * One admin or manager of an organisation, with the global admin's tools:
 * a reset link, a contact-email fix, and disable or re-enable.
 */
/** The contact email, when it isn't the sign-in email. */
const contactOf = (person: TenantManagerItem) => {
  const c = person.contactEmail?.trim();
  return c && c.toLowerCase() !== person.email.trim().toLowerCase() ? c : null;
};

export const PersonRow = ({
  person,
  busy,
  onAction,
  onEnable,
}: {
  person: TenantManagerItem;
  /** An enable or disable is in flight. */
  busy: boolean;
  onAction: (kind: PersonActionKind, person: TenantManagerItem) => void;
  onEnable: (person: TenantManagerItem) => void;
}) => {
  const disabled = isDisabledPerson(person);
  // Admins and managers are listed apart, so the row needs no role badge.
  const isAdmin = person.role === "TENANT_ADMIN";

  return (
    <div
      className={`flex items-center gap-3 rounded-lg border border-gray-200 px-3.5 py-3 ${
        disabled ? "bg-gray-50" : "bg-white"
      }`}
    >
      <span className={disabled ? "opacity-50" : undefined}>
        <PersonAvatar name={fullName(person)} size={36} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={`truncate text-sm font-medium ${
            disabled ? "text-gray-500" : "text-gray-900"
          }`}
        >
          {fullName(person)}
        </span>
        <span className="truncate text-xs text-gray-500" title="Sign-in email">
          {person.email}
        </span>
        {contactOf(person) && (
          <span
            className="truncate text-xs text-gray-500"
            title="Contact email: reset links, codes and notices"
          >
            Contact: {contactOf(person)}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2.5">
        {!isAdmin && typeof person.warehouseCount === "number" && !disabled ? (
          <span className="hidden whitespace-nowrap text-xs text-gray-500 sm:inline">
            {person.warehouseCount} warehouse
            {person.warehouseCount === 1 ? "" : "s"}
          </span>
        ) : null}
        {/* "Disabled" always shows; "Active" is the norm, so phones skip it. */}
        <span className={disabled ? "inline-flex" : "hidden sm:inline-flex"}>
          <PersonStatus status={person.status} />
        </span>
        <RowMenu
          items={[
            {
              label: "Send reset link",
              icon: <Key size={16} color={gray[500]} />,
              onClick: () => onAction("reset", person),
            },
            {
              label: "Change contact email",
              icon: <Sms size={16} color={gray[500]} />,
              onClick: () => onAction("contact", person),
            },
            disabled
              ? {
                  label: "Re-enable account",
                  icon: (
                    <TickCircle size={16} color={semantic.success[700]} />
                  ),
                  disabled: busy,
                  onClick: () => onEnable(person),
                }
              : {
                  label: "Disable account",
                  icon: <Slash size={16} color={semantic.danger[700]} />,
                  danger: true,
                  disabled: busy,
                  onClick: () => onAction("disable", person),
                },
          ]}
        />
      </div>
    </div>
  );
};

type ModalProps = {
  person: TenantManagerItem | null;
  opened: boolean;
  onClose: () => void;
};

/**
 * Email someone the standard reset link. A disabled account can't get one
 * (400 USER_INACTIVE), so the dialog offers to enable it first.
 */
export const ResetLinkModal = ({ person, opened, onClose }: ModalProps) => {
  const sendReset = useSendPasswordReset();
  const enableUser = useEnableUser();
  // `person` is the snapshot the dialog opened with. What this dialog
  // learned since (enabled here, or refused as disabled) wins over it.
  const [override, setOverride] = useState<"enabled" | "disabled" | null>(
    null,
  );

  const name = person ? fullName(person) : "";
  const disabled = override
    ? override === "disabled"
    : isDisabledPerson(person ?? undefined);
  const busy = sendReset.isPending || enableUser.isPending;

  const close = () => {
    if (busy) return;
    setOverride(null);
    onClose();
  };

  return (
    <Modal
      opened={opened}
      onClose={close}
      centered
      size="md"
      padding={0}
      withCloseButton={false}
    >
      <ModalHeader
        title="Send a password reset link"
        description={`For ${name}, when they can't sign in.`}
        onClose={close}
        closeDisabled={busy}
      />
      <div className="flex flex-col gap-4 p-5">
        {disabled ? (
          <Notice
            tone="warning"
            icon={<Danger size={16} color={semantic.warning[700]} />}
            title="This account is disabled"
          >
            Enable it first, then send the link. Enabling lets {name} sign in
            again.
          </Notice>
        ) : (
          <p className="text-sm text-gray-600">
            {name} gets an email with a link to choose a new password. It goes
            to{" "}
            {person?.contactEmail ? (
              <span className="break-words font-medium text-gray-900">
                {person.contactEmail}
              </span>
            ) : (
              "their contact email"
            )}
            . Their current password keeps working until they change it.
          </p>
        )}
        <p className="text-xs text-gray-500">
          If their email address was wrong, change their contact email first.
        </p>
      </div>
      <ModalFooter>
        <Button variant="default" onClick={close} disabled={busy}>
          Cancel
        </Button>
        {disabled ? (
          <Button
            variant="primary"
            loading={enableUser.isPending}
            onClick={() =>
              person &&
              enableUser.mutate(person.id, {
                onSuccess: () => setOverride("enabled"),
              })
            }
          >
            Enable account
          </Button>
        ) : (
          <Button
            variant="primary"
            loading={sendReset.isPending}
            onClick={() =>
              person &&
              sendReset.mutate(person.id, {
                onSuccess: () => {
                  setOverride(null);
                  onClose();
                },
                // Disabled since the list loaded: offer to enable it.
                onError: (error) => {
                  if (errorCode(error) === API_ERR.USER_INACTIVE)
                    setOverride("disabled");
                },
              })
            }
          >
            Send link
          </Button>
        )}
      </ModalFooter>
    </Modal>
  );
};

/**
 * Correct where someone's reset links, codes and notices go. The sign-in
 * email stays, so the dialog says so. When their first email was wrong they
 * never got their sign-in details: a reset link to the new address fixes
 * that in the same step.
 */
export const ContactEmailModal = ({ person, opened, onClose }: ModalProps) => {
  const updateEmail = useUpdateContactEmail();
  const sendReset = useSendPasswordReset();

  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [alsoReset, setAlsoReset] = useState(false);

  const name = person ? fullName(person) : "";
  const disabled = isDisabledPerson(person ?? undefined);
  const value = email.trim();
  const current = person?.contactEmail?.trim() || null;
  const unchanged =
    current !== null && value.toLowerCase() === current.toLowerCase();
  const valid = EMAIL_RE.test(value) && !unchanged;
  const busy = updateEmail.isPending || sendReset.isPending;

  const reset = () => {
    setEmail("");
    setTouched(false);
    setAlsoReset(false);
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const save = () => {
    setTouched(true);
    if (!person || !valid || busy) return;
    updateEmail.mutate(
      { userId: person.id, contactEmail: value },
      {
        onSuccess: () => {
          if (alsoReset && !disabled) {
            // Its own toast says where the link went.
            sendReset.mutate(person.id, {
              onSettled: () => {
                reset();
                onClose();
              },
            });
            return;
          }
          reset();
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      opened={opened}
      onClose={close}
      centered
      size="md"
      padding={0}
      withCloseButton={false}
    >
      <ModalHeader
        title="Change contact email"
        description={`Where ${name}'s reset links, sign-in codes and notices go.`}
        onClose={close}
        closeDisabled={busy}
      />
      <div className="flex flex-col gap-4 p-5">
        <Notice
          tone="neutral"
          icon={<InfoCircle size={16} color={gray[600]} />}
          title="Their sign-in email doesn't change"
        >
          {name} still signs in with{" "}
          <span className="break-words font-medium text-gray-900">
            {person?.email}
          </span>
          .
        </Notice>
        <TextInput
          label="New contact email"
          withAsterisk
          type="email"
          placeholder="name@organisation.com"
          value={email}
          onChange={(e) => setEmail(e.currentTarget.value)}
          onBlur={() => setTouched(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
          }}
          description={
            current ? (
              <>
                Now{" "}
                <span className="break-words font-medium text-gray-700">
                  {current}
                </span>
              </>
            ) : undefined
          }
          error={
            unchanged
              ? "That's already their contact email."
              : touched && value && !valid
                ? "Enter a full email address, like name@organisation.com."
                : undefined
          }
          disabled={busy}
          data-autofocus
          classNames={fieldClasses}
        />
        <Checkbox
          checked={alsoReset && !disabled}
          onChange={(e) => setAlsoReset(e.currentTarget.checked)}
          disabled={disabled || busy}
          label="Also send a password reset link to this address"
          description={
            disabled
              ? "Their account is disabled. Enable it before sending a reset link."
              : "Use this if they never got their sign-in details."
          }
        />
      </div>
      <ModalFooter>
        <Button variant="default" onClick={close} disabled={busy}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={save}
          disabled={!valid}
          loading={busy}
        >
          {alsoReset && !disabled ? "Save and send link" : "Save email"}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

/** Person-level disable: one individual, not the organisation. */
export const DisableAccountModal = ({
  person,
  opened,
  onClose,
  tenantName,
}: ModalProps & { tenantName: string }) => {
  const disableUser = useDisableUser();
  const [reason, setReason] = useState("");

  const close = () => {
    if (disableUser.isPending) return;
    setReason("");
    onClose();
  };

  const confirm = () => {
    if (!person) return;
    disableUser.mutate(
      { userId: person.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          setReason("");
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      opened={opened}
      onClose={close}
      centered
      size="md"
      padding={0}
      withCloseButton={false}
    >
      <ModalHeader
        title="Disable account"
        onClose={close}
        closeDisabled={disableUser.isPending}
      />
      <div className="flex flex-col gap-4 p-5">
        <p className="text-sm text-gray-500">
          <span className="font-medium text-gray-900">
            {person ? fullName(person) : ""}
          </span>{" "}
          won&apos;t be able to sign in again until re-enabled. This affects
          only this person:{" "}
          <span className="font-medium text-gray-700">{tenantName}</span> and
          their colleagues carry on as normal.
        </p>
        {person?.role === "TENANT_ADMIN" && (
          <p className="text-xs text-gray-500">
            If they&apos;re the organisation&apos;s only admin, add another
            one so the organisation can still manage its warehouses and staff.
          </p>
        )}
        <Textarea
          label="Reason (optional)"
          placeholder="e.g. left the organisation"
          minRows={2}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.currentTarget.value)}
          classNames={textareaClasses}
        />
      </div>
      <ModalFooter>
        <Button
          variant="default"
          onClick={close}
          disabled={disableUser.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={confirm}
          loading={disableUser.isPending}
        >
          Disable account
        </Button>
      </ModalFooter>
    </Modal>
  );
};
