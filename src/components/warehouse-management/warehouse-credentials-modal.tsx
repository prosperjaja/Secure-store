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

import { WarehouseCredentialsReveal } from "../../api/types/admin-warehouses";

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

type FieldEntry = {
  key: string;
  label: string;
  value: string;
  mask?: boolean;
};

const buildFields = (
  creds: WarehouseCredentialsReveal | null
): FieldEntry[] => {
  if (!creds) return [];
  const fields: FieldEntry[] = [];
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
      window.setTimeout(
        () => setCopiedKey((k) => (k === field.key ? null : k)),
        1600
      );
    } catch {
      /* clipboard not available — silent */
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
      ? "Warehouse password reset"
      : "Warehouse credentials set";
  const subline =
    context === "reset"
      ? `New shared password for ${
          warehouseName ?? "this warehouse"
        } is ready. The next sign-in will require all WMs to use this password — and will force another change on first login.`
      : `${
          warehouseName ?? "This warehouse"
        } is now sign-in-ready. The first WM to sign in will be prompted to set their own password before picking themselves from the manager list.`;

  return (
    <Modal
      opened={opened}
      onClose={() => {
        // Hard-gate dismissal until the TA acknowledges — credentials only
        // appear once. Outside clicks are explicitly ignored below.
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
                {context === "reset"
                  ? "Warehouse password rotated"
                  : "Warehouse credentials issued"}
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
                This password is shared across every WM at this warehouse, and
                it isn&apos;t retrievable after you close this dialog. Send it
                through a secure channel now.
              </p>
            </div>
          </div>

          {fields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F9FAFB] p-4 text-sm text-[#667085]">
              The server didn&apos;t return any credentials in the response. Run
              &ldquo;Reset password&rdquo; from this section to generate a new
              one.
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
                              aria-label={
                                passwordVisible ? "Hide password" : "Show password"
                              }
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
                              <TickCircle
                                size={14}
                                color="currentColor"
                                variant="Bold"
                              />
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
              I&apos;ve saved these credentials and relayed them to the WMs
              securely. I understand they won&apos;t be retrievable after I
              close this dialog.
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
