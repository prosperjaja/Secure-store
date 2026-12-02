"use client";

import { useState } from "react";
import { Checkbox, PasswordInput, TextInput } from "@mantine/core";

import {
  AdminWarehouseDetail,
  DeskPasswordState,
  WarehouseCredentialsReveal,
  deskPasswordState,
} from "../../api/types/admin-warehouses";
import {
  useResetWarehousePassword,
  useSetWarehouseCredentials,
} from "../../hooks/admin-warehouses/use-warehouse-credentials";
import { formatDate } from "../../lib/format";
import { passwordRuleError } from "../../lib/password-rule";
import { Button } from "../ui/mantine/button";
import { Card } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { WarehouseCredentialsModal } from "./warehouse-credentials-modal";

type Props = {
  warehouse: AdminWarehouseDetail | undefined;
};

/** BE `SetWarehouseCredentialsDto.password`: at most 128 characters. A
 *  typed password also meets the one rule (src/lib/password-rule). */
const PASSWORD_MAX = 128;

const DESK_BADGE: Record<
  DeskPasswordState,
  { tone: "warning" | "success" | "neutral"; label: string }
> = {
  "change-pending": { tone: "warning", label: "Password change pending" },
  active: { tone: "success", label: "Desk sign-in active" },
  "not-set-up": { tone: "neutral", label: "Desk sign-in not set up" },
};

/** Where the desk's shared sign-in stands (`mustChangePassword` on
 *  `GET /admin/warehouses/:id`). Renders nothing until that's known. */
export const DeskPasswordBadge = ({
  warehouse,
}: {
  warehouse?: AdminWarehouseDetail;
}) => {
  const state = deskPasswordState(warehouse);
  if (!state) return null;
  const { tone, label } = DESK_BADGE[state];
  return <StatusBadge tone={tone} label={label} />;
};

/**
 * TA-only panel that owns the warehouse's shared sign-in credential. Two
 * destructive-ish actions:
 *  1. Set / change — PATCH /admin/warehouses/:id/credentials. Password is
 *     optional; if omitted the server generates a strong one.
 *  2. Reset password — POST /admin/warehouses/:id/credentials/reset-password.
 *     Out-of-band rotation for leak-recovery.
 *
 * Both surface the returned `{ email, initialPassword }` via the reveal
 * modal — the only time the plaintext password ever crosses the wire.
 */
export const WarehouseCredentialsPanel = ({ warehouse }: Props) => {
  const setCredentials = useSetWarehouseCredentials();
  const resetPassword = useResetWarehousePassword();

  // null = untouched, so the field shows the current sign-in email.
  const [email, setEmail] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Reveal modal payload — driven entirely by the latest mutation that
  // succeeded. We carry the modal-mode so the headline matches the action.
  const [reveal, setReveal] = useState<{
    credentials: WarehouseCredentialsReveal;
    context: "create" | "reset";
  } | null>(null);

  if (!warehouse) return null;

  const warehouseLabel = warehouse.name ?? "this warehouse";
  const deskState = deskPasswordState(warehouse);
  const hasCredentials = deskState !== "not-set-up";
  const emailValue = email ?? warehouse.email ?? "";

  const isSaving = setCredentials.isPending;
  const isRotating = resetPassword.isPending;
  const busy = isSaving || isRotating;

  const trimmedPassword = password.trim();
  // Blank is fine: the server generates one.
  const passwordError = trimmedPassword
    ? passwordRuleError(trimmedPassword)
    : null;

  const handleSave = () => {
    setPasswordTouched(true);
    if (!warehouse.id || !emailValue.trim() || passwordError) return;
    setCredentials.mutate(
      {
        id: warehouse.id,
        payload: {
          email: emailValue.trim(),
          ...(trimmedPassword ? { password: trimmedPassword } : {}),
        },
      },
      {
        onSuccess: (res) => {
          setReveal({ credentials: res.credentials, context: "create" });
          // Clear the form so a subsequent rotation requires retyping
          // (avoids accidentally re-submitting stale state).
          setEmail(null);
          setPassword("");
          setPasswordTouched(false);
        },
      }
    );
  };

  const handleReset = () => {
    if (!warehouse.id || !confirmReset) return;
    resetPassword.mutate(warehouse.id, {
      onSuccess: (res) => {
        setReveal({ credentials: res.credentials, context: "reset" });
        setConfirmReset(false);
      },
    });
  };

  return (
    <>
      <Card
        title="Warehouse credentials"
        description="The shared email and password managers use to sign in at this warehouse's desk."
        actions={<DeskPasswordBadge warehouse={warehouse} />}
        bodyClassName="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_minmax(280px,360px)] lg:gap-8"
      >
        <div className="flex flex-col gap-4">
          {deskState && (
            <DeskStatus
              state={deskState}
              email={warehouse.email}
              passwordSetAt={warehouse.passwordSetAt}
            />
          )}
          <h3 className="text-sm font-semibold text-gray-900">
            {hasCredentials
              ? "Change the shared sign-in"
              : "Set up the shared sign-in"}
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Not the admin's own sign-in: keep the browser from filling
                it in, or "Save" would make it the desk's (R-30). */}
            <TextInput
              label="Warehouse email"
              placeholder="wh-funtua@securestore.com"
              autoComplete="off"
              name="desk-email"
              value={emailValue}
              onChange={(e) => setEmail(e.currentTarget.value)}
              disabled={busy}
              maxLength={254}
            />
            <PasswordInput
              label="Password (optional)"
              placeholder="Leave blank to generate one"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.currentTarget.value)}
              onBlur={() => setPasswordTouched(true)}
              error={passwordTouched ? passwordError : null}
              disabled={busy}
              maxLength={PASSWORD_MAX}
            />
          </div>
          <p className="text-sm text-gray-500">
            If you leave the password blank, the server generates a strong one
            and shows it once.
          </p>
          <div>
            <Button
              variant="primary"
              onClick={handleSave}
              loading={isSaving}
              disabled={busy || !emailValue.trim()}
            >
              Save credentials
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-gray-100 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-gray-900">
              Reset shared password
            </h3>
            <p className="text-sm text-gray-500">
              Rotate the password without changing the email. After a manager
              change, the desk only sets a new password at its next sign-in,
              by whoever knows the current one. To lock out someone who has
              just left straight away, reset it here.
            </p>
          </div>
          {hasCredentials ? (
            <>
              <Checkbox
                size="sm"
                checked={confirmReset}
                onChange={(e) => setConfirmReset(e.currentTarget.checked)}
                disabled={isRotating}
                label="I understand this invalidates the current password immediately."
              />
              <div>
                <Button
                  variant="danger"
                  onClick={handleReset}
                  loading={isRotating}
                  disabled={!confirmReset}
                >
                  Reset password
                </Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-500">
              Set up the shared sign-in first.
            </p>
          )}
        </div>
      </Card>

      <WarehouseCredentialsModal
        opened={Boolean(reveal)}
        warehouseName={warehouseLabel}
        credentials={reveal?.credentials ?? null}
        context={reveal?.context ?? "create"}
        onClose={() => setReveal(null)}
      />
    </>
  );
};

const DeskStatus = ({
  state,
  email,
  passwordSetAt,
}: {
  state: DeskPasswordState;
  email?: string | null;
  passwordSetAt?: string | null;
}) => {
  const detail =
    state === "not-set-up"
      ? "Managers can't sign in at this warehouse's desk until you set an email and password."
      : state === "change-pending"
        ? "The credentials or managers changed, so the next sign-in at the desk must set a new password. Until then the current password still works."
        : passwordSetAt
          ? `Password last set ${formatDate(passwordSetAt)}.`
          : null;
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-gray-50 px-3.5 py-3">
      {email && (
        <span className="truncate text-sm font-medium text-gray-900" title={email}>
          {email}
        </span>
      )}
      {detail && <span className="text-sm text-gray-500">{detail}</span>}
    </div>
  );
};
