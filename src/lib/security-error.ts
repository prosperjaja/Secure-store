import { AxiosError } from "axios";

import { SecurityErrorBody } from "../api/types/security";

/**
 * Pull the SEC_ERR `code` (and optional `attemptsRemaining`) off an axios
 * error so security callers can branch deterministically without parsing
 * `message` strings. Backends ship the code at the top level of the body;
 * we also tolerate `error.code` / nested shapes for older surfaces.
 */
export const extractSecurityError = (
  error: unknown
): SecurityErrorBody | null => {
  if (!(error instanceof AxiosError)) return null;
  const data = error.response?.data as
    | (SecurityErrorBody & {
        error?: SecurityErrorBody | string;
      })
    | undefined;
  if (!data) return null;

  if (typeof data.code === "string") {
    return {
      code: data.code,
      message: data.message,
      attemptsRemaining:
        typeof data.attemptsRemaining === "number"
          ? data.attemptsRemaining
          : undefined,
    };
  }

  // Some legacy surfaces nest the code under `error`.
  if (typeof data.error === "object" && data.error && data.error.code) {
    return {
      code: data.error.code,
      message: data.error.message ?? data.message,
      attemptsRemaining: data.error.attemptsRemaining,
    };
  }

  return null;
};
