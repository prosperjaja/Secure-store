"use client";

import { useEffect, useState } from "react";
import { Modal, Skeleton, TextInput } from "@mantine/core";
import { Add } from "iconsax-reactjs";

import { SentLink } from "@/src/api/types/auth";
import { FinancierOrgAdminItem } from "@/src/api/types/collateral";
import {
  useCreateFinancierUser,
  useFinancierUsers,
} from "@/src/hooks/admin-financiers/use-admin-financiers";
import { useSendPasswordReset } from "@/src/hooks/admin-global/use-admin-users";
import { EmptyState } from "../shared/empty-state";
import { PersonAvatar } from "../shared/person-avatar";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { gray } from "../ui/tokens";
import { CredentialsPanel } from "./parts";
import { useAuth } from "../../contexts/auth-context";
import { UserRole } from "../../types/auth";

type FinancierTeamModalProps = {
  financier: FinancierOrgAdminItem | null;
  onClose: () => void;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A financier's team: list users and, for the global admin, invite a
 *  colleague. A new user's sign-in email shows, with where the link to set
 *  their password went. */
export const FinancierTeamModal = ({
  financier,
  onClose,
}: FinancierTeamModalProps) => {
  const usersQuery = useFinancierUsers(financier?.id);
  const createUser = useCreateFinancierUser();
  const sendReset = useSendPasswordReset();
  // Only the global admin adds people to a bank's team; the backend
  // refuses anyone else (FE-14).
  const { user } = useAuth();
  const canAddPeople = user?.role === UserRole.GLOBAL_ADMIN;

  const [inviting, setInviting] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  // The colleague just invited; `link` is the invite, or one sent again.
  const [invited, setInvited] = useState<{
    userId: string;
    email: string;
    link: SentLink | null;
  } | null>(null);

  useEffect(() => {
    if (!financier) {
      setInviting(false);
      setFirstName("");
      setLastName("");
      setEmail("");
      setInvited(null);
    }
  }, [financier]);

  const canInvite =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    EMAIL_RE.test(email.trim());

  const submitInvite = () => {
    if (!financier || !canInvite) return;
    createUser.mutate(
      {
        financierId: financier.id,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
      },
      {
        onSuccess: (res) => {
          setInvited({
            userId: res.user.id,
            email: res.credentials.email,
            link: res.invite,
          });
          setInviting(false);
          setFirstName("");
          setLastName("");
          setEmail("");
        },
      },
    );
  };

  const users = usersQuery.data ?? [];

  return (
    <Modal
      opened={Boolean(financier)}
      onClose={onClose}
      centered
      radius="lg"
      size="md"
      title={
        <span className="flex flex-col gap-0.5">
          <span className="text-base font-semibold text-gray-900">
            {financier?.name ?? ""}
          </span>
          <span className="text-sm font-normal text-gray-500">
            Team members
          </span>
        </span>
      }
      classNames={{ body: "max-h-[70vh] overflow-y-auto" }}
    >
      <div className="flex flex-col gap-4">
        {invited && (
          <CredentialsPanel
            email={invited.email}
            link={invited.link}
            onResend={() =>
              sendReset.mutate(invited.userId, {
                onSuccess: (sent) =>
                  setInvited((c) => (c ? { ...c, link: sent } : c)),
              })
            }
            resending={sendReset.isPending}
          />
        )}

        {usersQuery.isLoading ? (
          <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <Skeleton height={32} width={32} circle />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton height={11} width="45%" radius="sm" />
                  <Skeleton height={9} width="65%" radius="sm" />
                </div>
              </div>
            ))}
          </div>
        ) : usersQuery.isError ? (
          <div className="rounded-lg border border-gray-200">
            <EmptyState
              compact
              tone="error"
              title="Couldn't load the team"
              action={
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => usersQuery.refetch()}
                >
                  Try again
                </Button>
              }
            />
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-lg border border-gray-200">
            <EmptyState compact title="No users yet" />
          </div>
        ) : (
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {users.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-4 py-3">
                <PersonAvatar
                  src={u.profilePhotoUrl}
                  name={`${u.firstName} ${u.lastName}`}
                  size={32}
                />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium text-gray-900">
                    {u.firstName} {u.lastName}
                  </span>
                  {/* Tenant admins get names and status only (D-7). */}
                  {(u.contactEmail || u.email) && (
                    <span className="truncate text-xs text-gray-500">
                      {u.contactEmail ?? u.email}
                    </span>
                  )}
                </div>
                <span className="ml-auto shrink-0">
                  <StatusBadge status={u.status} />
                </span>
              </li>
            ))}
          </ul>
        )}

        {!canAddPeople ? (
          <p className="text-sm text-gray-500">
            SecureStore adds people to a financier&apos;s team. To add someone,
            contact SecureStore support.
          </p>
        ) : inviting ? (
          <div className="flex flex-col gap-3 rounded-lg border border-gray-200 p-4">
            <span className="text-sm font-semibold text-gray-900">
              Invite a colleague
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextInput
                label="First name"
                withAsterisk
                value={firstName}
                onChange={(e) => setFirstName(e.currentTarget.value)}
              />
              <TextInput
                label="Last name"
                withAsterisk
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
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={() => setInviting(false)}
                disabled={createUser.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={submitInvite}
                disabled={!canInvite}
                loading={createUser.isPending}
              >
                Send invite
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <Button
              variant="default"
              size="sm"
              onClick={() => setInviting(true)}
              leftSection={<Add size={16} color={gray[600]} />}
            >
              Invite a colleague
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
};
