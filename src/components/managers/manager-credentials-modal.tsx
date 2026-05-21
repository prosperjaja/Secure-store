"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, Tooltip } from "@mantine/core";
import {
  Copy,
  Eye,
  EyeSlash,
  Key,
  ShieldTick,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

import { ManagerCredentials } from "../../api/types/managers";

type Props = {
  opened: boolean;
  /** Display name for the manager — used in the success copy. */
  managerName?: string | null;
  credentials: ManagerCredentials | null;
  /**
   * What action issued these credentials — drives copy.
   *  - "create": "Manager created successfully — share these credentials securely."
   *  - "reset": "Password reset — share the new credentials securely."
   */
  context?: "create" | "reset";
  onClose: () => void;
};

type FieldEntry = {
  key: string;
  label: string;
  value: string;
  mask?: boolean;
};

const pickValue = (
  ...candidates: (string | undefined | null)[]
): string | null => {
  for (const c of candidates) {
    if (typeof c === "string" && c.trim().length > 0) return c.trim();
  }
  return null;
};

const buildFields = (creds: ManagerCredentials | null): FieldEntry[] => {
  if (!creds) return [];
  const fields: FieldEntry[] = [];

  const email = pickValue(creds.loginEmail, creds.email);
  if (email) {
    fields.push({ key: "loginEmail", label: "Login email", value: email });
  }

  const code = pickValue(creds.managerCode, creds.managerId);
  if (code) {
    fields.push({ key: "managerCode", label: "Manager code", value: code });
  }

  const password = pickValue(creds.temporaryPassword, creds.password);
  if (password) {
    fields.push({
      key: "password",
      label: "Temporary password",
      value: password,
      mask: true,
    });
  }

  return fields;
};

export const ManagerCredentialsModal = ({
  opened,
  managerName,
  credentials,
  context = "create",
  onClose,
}: Props) => {
  const fields = useMemo(() => buildFields(credentials), [credentials]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  // Reset transient state every time the modal opens with new credentials.
  useEffect(() => {
    if (!opened) return;
    setCopiedKey(null);
    setConfirmed(false);
    setPasswordVisible(false);
  }, [opened, credentials]);

  const handleCopy = async (field: FieldEntry) => {
    try {
      await navigator.clipboard.writeText(field.value);
      setCopiedKey(field.key);
      window.setTimeout(() => setCopiedKey((k) => (k === field.key ? null : k)), 1600);
    } catch {
      /* noop — fallback environments without clipboard access. */
    }
  };

  const handleCopyAll = async () => {
    if (fields.length === 0) return;
    const text = fields.map((f) => `${f.label}: ${f.value}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey("__all__");
      window.setTimeout(
        () => setCopiedKey((k) => (k === "__all__" ? null : k)),
        1600
      );
    } catch {
      /* noop */
    }
  };

  const headline =
    context === "reset"
      ? "Password reset successful"
      : "Manager created successfully";
  const subline =
    context === "reset"
      ? `New credentials for ${
          managerName ?? "this manager"
        } are ready. They sign in with the new temporary password and will be prompted to set their own.`
      : `${
          managerName ?? "The manager"
        } can sign in with these credentials. They'll be prompted to set their own password on first sign-in.`;

  return (
    <Modal
      opened={opened}
      onClose={() => {
        // Force the user to acknowledge before dismissing — credentials only
        // appear once. If the user clicks outside without acknowledging we
        // simply do nothing.
        if (!confirmed) return;
        onClose();
      }}
      title=""
      withCloseButton={false}
      centered
      size="md"
      radius="lg"
      padding={0}
      closeOnClickOutside={false}
      closeOnEscape={false}
    >
      <div className="flex flex-col">
        {/* Header band */}
        <div
          className="relative px-6 py-6 text-white overflow-hidden rounded-t-[12px]"
          style={{
            backgroundImage:
              "radial-gradient(at 18% 22%, rgba(74,222,128,0.55) 0%, transparent 55%), radial-gradient(at 82% 78%, rgba(56,80,217,0.6) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#22c55e]/30 blur-3xl" />
          <div className="relative flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              {context === "reset" ? (
                <Key size={20} color="#fff" variant="Bold" />
              ) : (
                <ShieldTick size={20} color="#fff" variant="Bold" />
              )}
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                {context === "reset" ? "Password reset" : "Credentials issued"}
              </span>
              <h2 className="text-lg font-bold tracking-tight">{headline}</h2>
              <p className="text-xs text-white/80 max-w-[28rem]">{subline}</p>
            </div>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* One-time warning */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#FEDF89] bg-[#FFFAEB] px-3.5 py-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#B54708] flex-shrink-0">
              <Warning2 size={14} color="currentColor" variant="Bold" />
            </span>
            <div className="flex flex-col">
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#93370D]">
                Shown only once
              </span>
              <p className="text-xs text-[#7A2E0E] leading-relaxed">
                These credentials won&apos;t be retrievable after you close this
                dialog. Copy and share them through a secure channel now.
              </p>
            </div>
          </div>

          {fields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F9FAFB] p-4 text-sm text-[#667085]">
              The server didn&apos;t return any credentials in the response. The
              manager may need to use the &ldquo;Reset password&rdquo; action
              from their profile to generate a temp password.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {fields.map((f) => {
                const isCopied = copiedKey === f.key;
                const showValue = f.mask ? passwordVisible : true;
                return (
                  <div
                    key={f.key}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-3 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085]">
                        {f.label}
                      </span>
                      <div className="flex items-center gap-1">
                        {f.mask && (
                          <Tooltip
                            label={passwordVisible ? "Hide" : "Show"}
                            withArrow
                            color="dark"
                          >
                            <button
                              type="button"
                              onClick={() => setPasswordVisible((v) => !v)}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#475467] hover:bg-[#F9FAFB] cursor-pointer transition-colors"
                              aria-label={passwordVisible ? "Hide password" : "Show password"}
                            >
                              {passwordVisible ? (
                                <EyeSlash size={14} color="currentColor" />
                              ) : (
                                <Eye size={14} color="currentColor" />
                              )}
                            </button>
                          </Tooltip>
                        )}
                        <Tooltip
                          label={isCopied ? "Copied!" : "Copy"}
                          withArrow
                          color="dark"
                        >
                          <button
                            type="button"
                            onClick={() => handleCopy(f)}
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-md cursor-pointer transition-colors ${
                              isCopied
                                ? "bg-[#ECFDF3] text-[#067647]"
                                : "text-[#475467] hover:bg-[#F9FAFB]"
                            }`}
                            aria-label={`Copy ${f.label.toLowerCase()}`}
                          >
                            {isCopied ? (
                              <TickCircle size={14} color="currentColor" variant="Bold" />
                            ) : (
                              <Copy size={14} color="currentColor" />
                            )}
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-[13px] text-[#101828] break-all ${
                        f.mask && !showValue ? "tracking-widest" : ""
                      }`}
                    >
                      {f.mask && !showValue
                        ? "•".repeat(Math.max(8, f.value.length))
                        : f.value}
                    </span>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleCopyAll}
                className={`mt-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                  copiedKey === "__all__"
                    ? "bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#ABEFC6]"
                    : "bg-[#F4F3FF] text-[#5925DC] hover:bg-[#EAE7FF] ring-1 ring-inset ring-[#E0DDFF]"
                }`}
              >
                {copiedKey === "__all__" ? (
                  <>
                    <TickCircle size={14} color="currentColor" variant="Bold" />
                    Copied all credentials
                  </>
                ) : (
                  <>
                    <Copy size={14} color="currentColor" />
                    Copy all
                  </>
                )}
              </button>
            </div>
          )}

          {/* Confirmation gate */}
          <label className="flex items-start gap-2.5 mt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-[#D0D5DD] text-[#4F46E5] focus:ring-[#4F46E5] cursor-pointer"
            />
            <span className="text-xs text-[#344054] leading-relaxed">
              I&apos;ve saved these credentials and shared them with the manager.
              I understand they won&apos;t be retrievable after I close this
              dialog.
            </span>
          </label>

          <button
            type="button"
            onClick={onClose}
            disabled={!confirmed}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {confirmed ? "Done" : "Acknowledge to continue"}
          </button>
        </div>
      </div>
    </Modal>
  );
};
