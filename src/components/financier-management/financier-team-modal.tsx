"use client";

import { useEffect, useState } from "react";
import { CopyButton, Modal, Skeleton, TextInput } from "@mantine/core";
import { Add, Copy, People } from "iconsax-reactjs";

import {
  FinancierOrgAdminItem,
  FinancierUserCredentials,
} from "@/src/api/types/collateral";
import {
  useCreateFinancierUser,
  useFinancierUsers,
} from "@/src/hooks/admin-financiers/use-admin-financiers";
import { PersonAvatar } from "../shared/person-avatar";
import {
  ActionButton,
  CredentialsCard,
  PILL,
  StatusPill,
  fieldClasses,
} from "../shared/collateral-ui";

type FinancierTeamModalProps = {
  financier: FinancierOrgAdminItem | null;
  onClose: () => void;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** TA view of a financier's team: list users + invite a colleague. New-user
 *  credentials are shown exactly once. */
export const FinancierTeamModal = ({
  financier,
  onClose,
}: FinancierTeamModalProps) => {
  const usersQuery = useFinancierUsers(financier?.id);
  const createUser = useCreateFinancierUser();

  const [inviting, setInviting] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [credentials, setCredentials] =
    useState<FinancierUserCredentials | null>(null);

  useEffect(() => {
    if (!financier) {
      setInviting(false);
      setFirstName("");
      setLastName("");
      setEmail("");
      setCredentials(null);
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
          setCredentials(res.credentials);
          setInviting(false);
          setFirstName("");
          setLastName("");
          setEmail("");
        },
      },
    );
  };

  return (
    <Modal
      opened={Boolean(financier)}
      onClose={onClose}
      centered
      radius="lg"
      size="md"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F4F3FF] border border-[#E0DDFF]">
            <People size={17} color="#5925DC" variant="Bold" />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-base font-semibold tracking-tight text-[#101828]">
              {financier?.name ?? ""}
            </span>
            <span className="text-xs text-[#667085]">Team members</span>
          </div>
        </div>
      }
      classNames={{
        header: "!border-b !border-gray-100 !pb-3",
        body: "!pt-4 max-h-[70vh] overflow-y-auto",
      }}
    >
      <div className="flex flex-col gap-4">
        {credentials && (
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
        )}

        {usersQuery.isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-xl border border-gray-100 px-3.5 py-3"
              >
                <Skeleton height={34} width={34} circle />
                <div className="flex flex-col gap-1.5 flex-1">
                  <Skeleton height={11} width="45%" radius="xl" />
                  <Skeleton height={9} width="65%" radius="xl" />
                </div>
              </div>
            ))}
          </div>
        ) : usersQuery.isError ? (
          <div className="rounded-xl border border-gray-100 bg-[#F9FAFB] p-4 text-center">
            <p className="text-sm text-[#667085]">
              Couldn&apos;t load the team list.
            </p>
            <ActionButton
              variant="subtle"
              size="sm"
              className="mt-2"
              onClick={() => usersQuery.refetch()}
            >
              Try again
            </ActionButton>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {(usersQuery.data ?? []).map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3 hover:border-[#E0DDFF] transition-colors"
              >
                <PersonAvatar
                  src={u.profilePhotoUrl}
                  name={`${u.firstName} ${u.lastName}`}
                  size={34}
                />
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-[#101828] truncate">
                    {u.firstName} {u.lastName}
                  </span>
                  <span className="text-xs text-[#667085] truncate">
                    {u.contactEmail ?? u.email}
                  </span>
                </div>
                <span className="ml-auto shrink-0">
                  <StatusPill
                    style={
                      (u.status ?? "").toUpperCase() === "ACTIVE"
                        ? PILL.green("Active")
                        : PILL.gray(u.status || "—")
                    }
                  />
                </span>
              </div>
            ))}
            {(usersQuery.data ?? []).length === 0 && (
              <p className="text-sm text-[#667085] text-center py-2">
                No users yet.
              </p>
            )}
          </div>
        )}

        {inviting ? (
          <div className="rounded-2xl ring-1 ring-[#E0DDFF]/60 bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)] p-4 flex flex-col gap-3">
            <span className="text-sm font-semibold text-[#101828]">
              Invite a colleague
            </span>
            <div className="grid grid-cols-2 gap-3">
              <TextInput
                label="First name"
                withAsterisk
                value={firstName}
                onChange={(e) => setFirstName(e.currentTarget.value)}
                classNames={fieldClasses}
              />
              <TextInput
                label="Last name"
                withAsterisk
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
            <div className="flex items-center justify-end gap-3">
              <ActionButton
                variant="subtle"
                size="sm"
                onClick={() => setInviting(false)}
                disabled={createUser.isPending}
              >
                Cancel
              </ActionButton>
              <ActionButton
                variant="primary"
                size="sm"
                onClick={submitInvite}
                disabled={!canInvite || createUser.isPending}
              >
                {createUser.isPending ? "Inviting…" : "Send Invite"}
              </ActionButton>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setInviting(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#D0D5DD] px-3 py-3 text-sm font-medium text-[#667085] hover:border-[#7a4cff] hover:text-[#5925DC] hover:bg-[#F4F3FF]/40 transition-colors cursor-pointer"
          >
            <Add size={16} color="currentColor" />
            Invite a colleague
          </button>
        )}
      </div>
    </Modal>
  );
};
