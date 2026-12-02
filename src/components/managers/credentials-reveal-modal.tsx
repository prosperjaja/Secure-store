"use client";

import { ReactNode, useEffect, useState } from "react";
import { Modal, Tooltip } from "@mantine/core";
import { Copy, Eye, EyeSlash, TickCircle, Warning2 } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { Checkbox } from "../ui/mantine/checkbox";
import { gray, semantic } from "../ui/tokens";

export type CredentialField = {
  key: string;
  label: string;
  value: string;
  /** Mask until the viewer clicks "Show" (passwords). */
  mask?: boolean;
};

type Props = {
  opened: boolean;
  title: string;
  description: string;
  fields: CredentialField[];
  /** Shown when the server returned nothing to reveal. */
  emptyMessage: string;
  /** Checkbox copy the viewer must tick before closing. Leave it out when
   *  nothing secret is shown: the dialog then closes like any other. */
  acknowledgement?: string;
  /** In place of the "shown only once" warning, e.g. where a link to set
   *  a password went. */
  notice?: ReactNode;
  onClose: () => void;
};

/**
 * One-time credentials reveal. The plaintext is only ever shown here, so
 * the dialog can't be dismissed (outside click / Esc) until the viewer
 * confirms they've saved it. Per-field copy, "Copy all" and show/hide for
 * masked values. Without `acknowledgement` it shows sign-in details that
 * aren't secret (a manager's, whose password is set from a link).
 */
export const CredentialsRevealModal = ({
  opened,
  title,
  description,
  fields,
  emptyMessage,
  acknowledgement,
  notice,
  onClose,
}: Props) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [visible, setVisible] = useState(false);
  const mustConfirm = Boolean(acknowledgement);

  // Reset transient state every time the modal opens with new values.
  useEffect(() => {
    if (!opened) return;
    setCopiedKey(null);
    setConfirmed(false);
    setVisible(false);
  }, [opened, fields]);

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(
        () => setCopiedKey((k) => (k === key ? null : k)),
        1600
      );
    } catch {
      /* clipboard unavailable — nothing to do */
    }
  };

  const copyAll = () =>
    copy("__all__", fields.map((f) => `${f.label}: ${f.value}`).join("\n"));

  return (
    <Modal
      opened={opened}
      onClose={() => {
        // Credentials appear once: only close after acknowledgement.
        if (mustConfirm && !confirmed) return;
        onClose();
      }}
      withCloseButton={false}
      centered
      size="md"
      radius="lg"
      padding={0}
      closeOnClickOutside={!mustConfirm}
      closeOnEscape={!mustConfirm}
    >
      <div className="flex flex-col gap-5 p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-500">{description}</p>
        </div>

        {notice ?? (
          <div className="flex items-start gap-2.5 rounded-lg bg-warning-50 px-3 py-2.5">
            <Warning2
              size={16}
              color={semantic.warning[700]}
              className="mt-0.5 shrink-0"
            />
            <p className="text-sm text-warning-700">
              Shown only once. Copy these now and share them through a secure
              channel; they can&apos;t be retrieved after you close this
              dialog.
            </p>
          </div>
        )}

        {fields.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
            {emptyMessage}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200">
              {fields.map((f) => {
                const isCopied = copiedKey === f.key;
                const hidden = f.mask && !visible;
                return (
                  <div
                    key={f.key}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <dt className="text-xs text-gray-500">{f.label}</dt>
                      <dd
                        className={`break-all font-mono text-sm text-gray-900 ${
                          hidden ? "tracking-widest" : ""
                        }`}
                      >
                        {hidden
                          ? "•".repeat(Math.max(8, f.value.length))
                          : f.value}
                      </dd>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {f.mask && (
                        <Tooltip label={visible ? "Hide" : "Show"} withArrow>
                          <button
                            type="button"
                            onClick={() => setVisible((v) => !v)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-gray-100"
                            aria-label={
                              visible
                                ? `Hide ${f.label.toLowerCase()}`
                                : `Show ${f.label.toLowerCase()}`
                            }
                          >
                            {visible ? (
                              <EyeSlash size={16} color={gray[500]} />
                            ) : (
                              <Eye size={16} color={gray[500]} />
                            )}
                          </button>
                        </Tooltip>
                      )}
                      <Tooltip label={isCopied ? "Copied" : "Copy"} withArrow>
                        <button
                          type="button"
                          onClick={() => copy(f.key, f.value)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-gray-100"
                          aria-label={`Copy ${f.label.toLowerCase()}`}
                        >
                          {isCopied ? (
                            <TickCircle
                              size={16}
                              color={semantic.success[700]}
                              variant="Bold"
                            />
                          ) : (
                            <Copy size={16} color={gray[500]} />
                          )}
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                );
              })}
            </dl>

            <Button
              variant="default"
              size="sm"
              onClick={copyAll}
              className="self-start"
              leftSection={
                copiedKey === "__all__" ? (
                  <TickCircle
                    size={14}
                    color={semantic.success[700]}
                    variant="Bold"
                  />
                ) : (
                  <Copy size={14} color={gray[600]} />
                )
              }
            >
              {copiedKey === "__all__" ? "Copied all" : "Copy all"}
            </Button>
          </div>
        )}

        {mustConfirm && (
          <Checkbox
            checked={confirmed}
            onChange={(e) => setConfirmed(e.currentTarget.checked)}
            label={acknowledgement}
          />
        )}

        <Button
          variant="primary"
          onClick={onClose}
          disabled={mustConfirm && !confirmed}
          fullWidth
        >
          Done
        </Button>
      </div>
    </Modal>
  );
};
