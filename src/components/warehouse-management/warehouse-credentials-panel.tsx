"use client";

import { useState } from "react";
import { TextInput, PasswordInput } from "@mantine/core";
import { Key, Refresh, ShieldTick, Warning2 } from "iconsax-reactjs";

import {
  AdminWarehouseDetail,
  WarehouseCredentialsReveal,
} from "../../api/types/admin-warehouses";
import {
  useResetWarehousePassword,
  useSetWarehouseCredentials,
} from "../../hooks/admin-warehouses/use-warehouse-credentials";
import { WarehouseCredentialsModal } from "./warehouse-credentials-modal";

type Props = {
  warehouse: AdminWarehouseDetail | undefined;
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

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  // Reveal modal payload — driven entirely by the latest mutation that
  // succeeded. We carry the modal-mode so the headline matches the action.
  const [reveal, setReveal] = useState<{
    credentials: WarehouseCredentialsReveal;
    context: "create" | "reset";
  } | null>(null);

  if (!warehouse) return null;

  const warehouseLabel = warehouse.name ?? "this warehouse";

  const isSaving = setCredentials.isPending;
  const isRotating = resetPassword.isPending;
  const busy = isSaving || isRotating;

  const handleSave = () => {
    if (!warehouse.id || !email.trim()) return;
    setCredentials.mutate(
      {
        id: warehouse.id,
        payload: {
          email: email.trim(),
          ...(password.trim() ? { password: password.trim() } : {}),
        },
      },
      {
        onSuccess: (res) => {
          setReveal({ credentials: res.credentials, context: "create" });
          // Clear the form so a subsequent rotation requires retyping
          // (avoids accidentally re-submitting stale state).
          setPassword("");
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
      <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        {/* Strip */}
        <span
          aria-hidden
          className="block h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-70"
        />

        <div className="p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-start gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF]">
                <ShieldTick size={18} color="#3850d9" variant="Bold" />
              </span>
              <div className="flex flex-col gap-0.5">
                <h3 className="text-base font-bold text-[#101828] tracking-tight">
                  Warehouse credentials
                </h3>
                <p className="text-xs text-[#667085] max-w-md">
                  The shared email and password every WM at this warehouse uses
                  to sign in. The first login after a rotation always forces a
                  fresh password.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#5925DC]">
              Shared login
            </span>
          </div>

          {/* Set / change form */}
          <div className="rounded-xl border border-[#E5E7EB] bg-[#FBFAFF] p-4 flex flex-col gap-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#475467]">
              Set or change credential
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <TextInput
                label="Warehouse email"
                placeholder="wh-funtua@securestore.com"
                value={email}
                onChange={(e) => setEmail(e.currentTarget.value)}
                disabled={busy}
                classNames={{
                  label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                  input: "!h-10 !text-sm !border-[#D0D5DD] bg-white",
                }}
              />
              <PasswordInput
                label="Password (optional)"
                placeholder="Leave blank to auto-generate"
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
                disabled={busy}
                classNames={{
                  label: "!text-xs !font-semibold !text-[#344054] !mb-1.5",
                  input: "!h-10 !text-sm !border-[#D0D5DD] bg-white",
                }}
              />
            </div>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <p className="text-[11px] text-[#667085]">
                Server generates a strong one if you skip the password.
              </p>
              <button
                type="button"
                onClick={handleSave}
                disabled={busy || !email.trim()}
                className="inline-flex items-center gap-2 px-4 h-9 rounded-lg text-sm font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] hover:opacity-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-opacity shadow-[0_6px_16px_-6px_rgba(74,58,255,0.45)]"
              >
                {isSaving && (
                  <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                )}
                <Key size={14} color="#fff" variant="Bold" />
                {isSaving ? "Saving…" : "Save credentials"}
              </button>
            </div>
          </div>

          {/* Out-of-band reset */}
          <div className="rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-4 flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white text-[#B42318] flex-shrink-0">
              <Warning2 size={16} color="currentColor" variant="Bold" />
            </span>
            <div className="flex-1 flex flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-bold text-[#B42318]">
                  Reset shared password
                </span>
                <span className="text-xs text-[#B42318]/85 leading-relaxed">
                  Rotate the warehouse password without changing the email.
                  Use this when a former WM may have retained the credential.
                  All active WMs at this warehouse will need to be re-relayed
                  the new password.
                </span>
              </div>
              <label className="flex items-start gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={confirmReset}
                  onChange={(e) => setConfirmReset(e.target.checked)}
                  disabled={isRotating}
                  className="mt-0.5 w-4 h-4 rounded border-[#FECDCA] text-[#B42318] focus:ring-[#B42318] cursor-pointer"
                />
                <span className="text-xs font-semibold text-[#B42318]">
                  I understand this invalidates the current password
                  immediately.
                </span>
              </label>
              <button
                type="button"
                onClick={handleReset}
                disabled={!confirmReset || isRotating}
                className="self-start inline-flex items-center gap-2 px-3.5 h-9 rounded-lg text-sm font-semibold text-white bg-[#B42318] hover:bg-[#912018] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isRotating && (
                  <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                )}
                <Refresh size={14} color="#fff" />
                {isRotating ? "Rotating…" : "Reset password"}
              </button>
            </div>
          </div>
        </div>
      </div>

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
