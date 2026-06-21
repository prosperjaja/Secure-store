"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, Tooltip } from "@mantine/core";
import {
  Copy,
  Eye,
  EyeSlash,
  ShieldTick,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

import { WmClientCredentials } from "../../../api/types/wm";

type Props = {
  opened: boolean;
  clientName?: string | null;
  /**
   * Real inbox the client provided on the form. Backend now ships a welcome
   * email to this address at create-client time, so we surface "we've also
   * emailed them" copy when present — the WM stops feeling obligated to
   * relay the temp password manually.
   */
  contactEmail?: string | null;
  credentials: WmClientCredentials | null;
  onClose: () => void;
};

type FieldEntry = {
  key: string;
  label: string;
  value: string;
  mask?: boolean;
};

const pick = (...c: (string | undefined | null)[]): string | null => {
  for (const v of c) if (typeof v === "string" && v.trim()) return v.trim();
  return null;
};

const buildFields = (creds: WmClientCredentials | null): FieldEntry[] => {
  if (!creds) return [];
  const fields: FieldEntry[] = [];
  const email = pick(creds.loginEmail, creds.email);
  if (email) fields.push({ key: "email", label: "Login email", value: email });
  const code = pick(creds.clientCode, creds.clientId);
  if (code) fields.push({ key: "code", label: "Client code", value: code });
  const password = pick(
    creds.temporaryPassword,
    creds.tempPassword,
    creds.password
  );
  if (password)
    fields.push({
      key: "password",
      label: "Temporary password",
      value: password,
      mask: true,
    });
  return fields;
};

export const ClientCredentialsModal = ({
  opened,
  clientName,
  contactEmail,
  credentials,
  onClose,
}: Props) => {
  const fields = useMemo(() => buildFields(credentials), [credentials]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [pwVisible, setPwVisible] = useState(false);

  useEffect(() => {
    if (!opened) return;
    setCopiedKey(null);
    setConfirmed(false);
    setPwVisible(false);
  }, [opened, credentials]);

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(
        () => setCopiedKey((k) => (k === key ? null : k)),
        1600
      );
    } catch {
      /* noop */
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={() => {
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
        <div
          className="relative px-6 py-6 text-white overflow-hidden rounded-t-[12px]"
          style={{
            backgroundImage:
              "radial-gradient(at 18% 22%, rgba(74,222,128,0.55) 0%, transparent 55%), radial-gradient(at 82% 78%, rgba(56,80,217,0.6) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="relative flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              <ShieldTick size={20} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                Credentials issued
              </span>
              <h2 className="text-lg font-bold tracking-tight">
                Client registered successfully
              </h2>
              <p className="text-xs text-white/80 max-w-[28rem]">
                {clientName ?? "The client"} can sign in with these
                credentials. They&apos;ll be prompted to set their own password
                on first sign-in — confirmed by a one-time code we send to
                their inbox.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* "We've also emailed them" reassurance — sets expectations that
              the WM doesn't have to relay the temp password manually. Only
              shown when the form actually captured a contact email. */}
          {contactEmail ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] px-3.5 py-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#067647] flex-shrink-0">
                <TickCircle size={14} color="currentColor" variant="Bold" />
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#085D3A]">
                  Welcome email sent
                </span>
                <p className="text-xs text-[#067647] leading-relaxed">
                  We&apos;ve also emailed these credentials to{" "}
                  <span className="font-semibold">{contactEmail}</span>. You
                  don&apos;t have to relay them yourself — they&apos;ll arrive
                  in the client&apos;s inbox within a minute.
                </p>
              </div>
            </div>
          ) : null}

          <div className="flex items-start gap-2.5 rounded-xl border border-[#FEDF89] bg-[#FFFAEB] px-3.5 py-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#B54708] flex-shrink-0">
              <Warning2 size={14} color="currentColor" variant="Bold" />
            </span>
            <div className="flex flex-col">
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#93370D]">
                Shown only once
              </span>
              <p className="text-xs text-[#7A2E0E] leading-relaxed">
                {contactEmail
                  ? "Keep a copy here too — the client may need help finding the email, and this dialog won't be retrievable after you close it."
                  : "These credentials won't be retrievable after you close this dialog. Copy and share them securely now."}
              </p>
            </div>
          </div>

          {fields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F9FAFB] p-4 text-sm text-[#667085]">
              The client was created, but the server didn&apos;t return login
              credentials in the response.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {fields.map((f) => {
                const isCopied = copiedKey === f.key;
                const show = f.mask ? pwVisible : true;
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
                            label={pwVisible ? "Hide" : "Show"}
                            withArrow
                            color="dark"
                          >
                            <button
                              type="button"
                              onClick={() => setPwVisible((v) => !v)}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#475467] hover:bg-[#F9FAFB] cursor-pointer transition-colors"
                              aria-label={pwVisible ? "Hide" : "Show"}
                            >
                              {pwVisible ? (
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
                            onClick={() => copy(f.key, f.value)}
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
                        f.mask && !show ? "tracking-widest" : ""
                      }`}
                    >
                      {f.mask && !show
                        ? "•".repeat(Math.max(8, f.value.length))
                        : f.value}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <label className="flex items-start gap-2.5 mt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-[#D0D5DD] text-[#4F46E5] focus:ring-[#4F46E5] cursor-pointer"
            />
            <span className="text-xs text-[#344054] leading-relaxed">
              {contactEmail
                ? "I've saved a copy of these credentials. I understand the client also has them in their email, and that this dialog won't be retrievable after I close it."
                : "I've saved these credentials and shared them with the client. I understand they won't be retrievable after I close this dialog."}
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
