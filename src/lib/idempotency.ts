"use client";

import { useMemo, useRef } from "react";

/** Never part of a key: a header can end up in logs. */
const SECRET_FIELDS = new Set(["pin", "otp", "password", "currentPin", "newPin"]);

/** FNV-1a, as 8 hex digits: a fingerprint, not a secret. */
const fingerprint = (text: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
};

/** The body as text, keys sorted and secrets left out. */
const canonical = (body: unknown) =>
  JSON.stringify(body, (key, value) =>
    SECRET_FIELDS.has(key)
      ? undefined
      : value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(
            Object.entries(value).sort(([a], [b]) => a.localeCompare(b)),
          )
        : value,
  ) ?? "";

/** One submission's key: the form's session plus the body's fingerprint. */
export const idempotencyKeyFor = (session: string, body: unknown) =>
  `${session}:${fingerprint(canonical(body))}`;

const randomId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

/**
 * `Idempotency-Key`s for one form's creates (S-8). The same submission
 * sent again, say after a dropped connection, gets the same key, so the
 * server answers with the first result instead of creating it twice. A
 * changed form gets a new key, and so does the next record after a
 * success (call `renew`).
 */
export const useIdempotencyKeys = () => {
  const session = useRef(randomId());
  return useMemo(
    () => ({
      keyFor: (body: unknown) => idempotencyKeyFor(session.current, body),
      renew: () => {
        session.current = randomId();
      },
    }),
    [],
  );
};

/** Request options carrying the key, for `api.post`. */
export const withIdempotencyKey = (key?: string) =>
  key ? { headers: { "Idempotency-Key": key } } : undefined;
