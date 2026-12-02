"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, Tooltip } from "@mantine/core";
import { Copy, ShieldTick, TickCircle, Warning2 } from "iconsax-reactjs";

import { SentLink } from "../../../api/types/auth";
import { WmClientCredentials } from "../../../api/types/wm";
import { useSendWmClientPasswordLink } from "../../../hooks/wm/use-send-wm-client-password-link";
import { formatDateTime } from "../../../lib/format";
import { Button } from "../../ui/mantine/button";
import { semantic } from "../../ui/tokens";

type Props = {
  opened: boolean;
  clientName?: string | null;
  credentials: WmClientCredentials | null;
  onClose: () => void;
};

type FieldEntry = {
  key: string;
  label: string;
  value: string;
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
  // The code only: `clientId` is a raw id, never shown.
  const code = pick(creds.clientCode);
  if (code) fields.push({ key: "code", label: "Client code", value: code });
  return fields;
};

/**
 * After a client is registered: their login email and code, and where the
 * link to set their password went. Nobody but the client sees a password
 * (SEC-09). When the email couldn't be sent, "Send link again" asks for
 * another. Only Done closes it, so that way out isn't lost to a stray click.
 */
export const ClientCredentialsModal = ({
  opened,
  clientName,
  credentials,
  onClose,
}: Props) => {
  const fields = useMemo(() => buildFields(credentials), [credentials]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const sendLink = useSendWmClientPasswordLink();
  // A link sent again from here stands in for the invite that didn't go.
  const [resent, setResent] = useState<SentLink | null>(null);
  const link = resent ?? credentials?.invite ?? null;
  const clientId = credentials?.clientId;

  useEffect(() => {
    if (!opened) return;
    setCopiedKey(null);
    setResent(null);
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
      onClose={onClose}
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
        <div className="flex items-start gap-3 border-b border-gray-100 px-5 py-5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-success-50">
            <ShieldTick size={18} color={semantic.success[700]} />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold text-gray-900">
              Client registered
            </h2>
            <p className="text-sm text-gray-500">
              {clientName ?? "The client"} sets their own password from a link
              we email them, then signs in with the login email below.
            </p>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {link ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-success-200 bg-success-50 px-3.5 py-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-success-700 flex-shrink-0">
                <TickCircle size={14} color="currentColor" variant="Bold" />
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-success-700">
                  Email sent
                </span>
                <p className="text-xs text-success-700 leading-relaxed">
                  We&apos;ve emailed them a link to set their password, to{" "}
                  <span className="font-semibold break-words">
                    {link.sentTo}
                  </span>
                  . It works until {formatDateTime(link.expiresAt)}. You
                  don&apos;t have to pass anything on yourself.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-warning-200 bg-warning-50 px-3.5 py-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-warning-700 flex-shrink-0">
                <Warning2 size={14} color="currentColor" variant="Bold" />
              </span>
              <div className="flex flex-col items-start gap-2">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-warning-700">
                    The email couldn&apos;t be sent
                  </span>
                  <p className="text-xs text-warning-700 leading-relaxed">
                    The client is registered, but they can&apos;t sign in
                    until they get a link to set their password.
                  </p>
                </div>
                {clientId && (
                  <Button
                    variant="default"
                    size="xs"
                    loading={sendLink.isPending}
                    onClick={() =>
                      sendLink.mutate(clientId, {
                        onSuccess: (sent) => setResent(sent),
                      })
                    }
                  >
                    Send link again
                  </Button>
                )}
              </div>
            </div>
          )}

          {fields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
              The client was created, but the server didn&apos;t return their
              sign-in details in the response.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {fields.map((f) => {
                const isCopied = copiedKey === f.key;
                return (
                  <div
                    key={f.key}
                    className="rounded-xl border border-gray-200 bg-white p-3 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-500">
                        {f.label}
                      </span>
                      <div className="flex items-center gap-1">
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
                                ? "bg-success-50 text-success-700"
                                : "text-gray-600 hover:bg-gray-50"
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
                    <span className="font-mono text-sm text-gray-900 break-all">
                      {f.value}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <Button variant="primary" fullWidth onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
};
