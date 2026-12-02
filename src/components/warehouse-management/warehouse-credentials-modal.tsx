"use client";

import { useMemo } from "react";

import { WarehouseCredentialsReveal } from "../../api/types/admin-warehouses";
import {
  CredentialField,
  CredentialsRevealModal,
} from "../managers/credentials-reveal-modal";

type Props = {
  opened: boolean;
  /** Human-readable warehouse label used in the success copy. */
  warehouseName?: string | null;
  credentials: WarehouseCredentialsReveal | null;
  /**
   * What action issued these credentials — drives wording.
   *  - "create": initial credential set, or first rotation.
   *  - "reset":  out-of-band password reset.
   */
  context?: "create" | "reset";
  onClose: () => void;
};

const buildFields = (
  creds: WarehouseCredentialsReveal | null
): CredentialField[] => {
  if (!creds) return [];
  const fields: CredentialField[] = [];
  // The desk signs in on its own page, not the personal sign-in. The
  // backend sends the link; this app's own page is the fallback.
  const loginUrl =
    creds.loginUrl?.trim() ||
    (typeof window === "undefined"
      ? ""
      : `${window.location.origin}/warehouse-sign-in`);
  if (loginUrl) {
    fields.push({ key: "loginUrl", label: "Desk sign-in link", value: loginUrl });
  }
  if (creds.email?.trim()) {
    fields.push({ key: "email", label: "Warehouse email", value: creds.email });
  }
  if (creds.initialPassword?.trim()) {
    fields.push({
      key: "password",
      label: "Initial password",
      value: creds.initialPassword,
      mask: true,
    });
  }
  return fields;
};

export const WarehouseCredentialsModal = ({
  opened,
  warehouseName,
  credentials,
  context = "create",
  onClose,
}: Props) => {
  const fields = useMemo(() => buildFields(credentials), [credentials]);

  const headline =
    context === "reset"
      ? "Warehouse password reset"
      : "Warehouse credentials set";
  const subline =
    context === "reset"
      ? `The new shared password for ${
          warehouseName ?? "this warehouse"
        } is ready. Managers sign in with it next time and are asked to change it on first sign-in.`
      : `${
          warehouseName ?? "This warehouse"
        } is ready for sign-in. The first manager to sign in is asked to set a new password before picking themselves from the manager list.`;

  return (
    <CredentialsRevealModal
      opened={opened}
      title={headline}
      description={subline}
      fields={fields}
      emptyMessage="The server didn't return any credentials. Use Reset password in the credentials section to generate a new one."
      acknowledgement="I've saved these credentials and shared them with the warehouse managers."
      onClose={onClose}
    />
  );
};
