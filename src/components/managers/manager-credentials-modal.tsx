"use client";

import { useEffect, useMemo, useState } from "react";

import { SentLink } from "../../api/types/auth";
import { ManagerCredentials } from "../../api/types/managers";
import { useResetManagerPassword } from "../../hooks/managers/use-reset-manager-password";
import { PasswordLinkNotice } from "../shared/collateral-ui";
import {
  CredentialField,
  CredentialsRevealModal,
} from "./credentials-reveal-modal";

type Props = {
  opened: boolean;
  /** Display name for the manager — used in the success copy. */
  managerName?: string | null;
  /** Fallback when the response carries no code (reset returns none). */
  managerCode?: string | null;
  credentials: ManagerCredentials | null;
  /**
   * What action sent the link to set a password — drives copy.
   *  - "create": the manager was added, and invited.
   *  - "reset": a link to set a new password.
   */
  context?: "create" | "reset";
  onClose: () => void;
};


const pickValue = (
  ...candidates: (string | undefined | null)[]
): string | null => {
  for (const c of candidates) {
    if (typeof c === "string" && c.trim().length > 0) return c.trim();
  }
  return null;
};

/** Where managers sign in. The backend sends it as `loginUrl`; this app's
 *  own sign-in page is the fallback. */
const signInLink = (creds: ManagerCredentials) =>
  pickValue(
    creds.loginUrl,
    typeof window === "undefined" ? null : `${window.location.origin}/sign-in`
  );

const buildFields = (
  creds: ManagerCredentials | null,
  fallbackCode?: string | null
): CredentialField[] => {
  if (!creds) return [];
  const fields: CredentialField[] = [];

  const link = signInLink(creds);
  if (link) {
    fields.push({ key: "loginUrl", label: "Sign-in link", value: link });
  }

  const email = pickValue(creds.loginEmail, creds.email);
  if (email) {
    fields.push({ key: "loginEmail", label: "Login email", value: email });
  }

  const code = pickValue(creds.managerCode, fallbackCode);
  if (code) {
    fields.push({ key: "managerCode", label: "Manager code", value: code });
  }

  return fields;
};

/**
 * A manager's sign-in details after they're added or reset, and where the
 * link to set their password went: nobody but the manager sees a password
 * (SEC-09). When the invite couldn't be emailed, "Send link again" sends
 * another through the reset route.
 */
export const ManagerCredentialsModal = ({
  opened,
  managerName,
  managerCode,
  credentials,
  context = "create",
  onClose,
}: Props) => {
  const fields = useMemo(
    () => buildFields(credentials, managerCode),
    [credentials, managerCode]
  );
  const resend = useResetManagerPassword();
  // A link sent again from here stands in for the invite that didn't go.
  const [resent, setResent] = useState<SentLink | null>(null);
  useEffect(() => {
    if (opened) setResent(null);
  }, [opened, credentials]);

  const link = resent ?? credentials?.invite ?? null;
  const managerId = credentials?.managerId;

  // A manager who has never signed in gets a new invite, not a reset.
  const name = managerName ?? "The manager";
  const headline = context === "reset" ? "Link sent" : "Manager created";
  const subline =
    context === "create"
      ? `${name} sets their own password from a link we email them, then signs in at the sign-in link below.`
      : link && "purpose" in link && link.purpose === "INVITE"
        ? `${name} hasn't signed in yet, so we've emailed them a new link to set their password.`
        : `${name} sets a new password from the link we've emailed. Their current password works until they do.`;

  return (
    <CredentialsRevealModal
      opened={opened}
      title={headline}
      description={subline}
      fields={fields}
      notice={
        <PasswordLinkNotice
          link={link}
          onResend={
            managerId
              ? () =>
                  resend.mutate(managerId, {
                    onSuccess: (res) =>
                      setResent(res.responseData?.passwordLink ?? null),
                  })
              : undefined
          }
          resending={resend.isPending}
        />
      }
      emptyMessage="The server didn't return the sign-in details. The manager's login email is on their profile."
      onClose={onClose}
    />
  );
};
