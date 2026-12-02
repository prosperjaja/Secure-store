import React from "react";
import { toast } from "sonner";
import { AxiosError } from "axios";

import { BrandedToast } from "../components/shared/branded-toast";
import { ApiErrorResponse } from "../api/types/common";
import {
  ErrorBody,
  isSilentCode,
  messageForCode,
  needsReference,
  titleForCode,
} from "./error-copy";

/** Error body as received. Mirrors ApiErrorResponse (the current backend
 *  shape) and still tolerates the legacy envelope fields. */
type ApiErrorPayload = {
  state?: ApiErrorResponse["state"];
  status?: number | boolean;
  statusCode?: number;
  code?: string;
  field?: string;
  message?: string;
  technicalMessage?: string;
  requestId?: string;
  responseMessage?: string;
  error?:
    | string
    | {
        code?: string;
        message?: string;
        details?: unknown;
      };
  errors?: Record<string, string[] | string> | string[];
};

type ApiSuccessPayload = {
  status?: boolean;
  responseMessage?: string;
  responseData?: unknown;
  message?: string;
};

const DEFAULT_ERROR_TITLE = "Something went wrong";
const DEFAULT_SUCCESS_TITLE = "Success";

const flattenFieldErrors = (
  errors: ApiErrorPayload["errors"]
): string | null => {
  if (!errors) return null;

  if (Array.isArray(errors)) {
    return errors.filter(Boolean).join("\n");
  }

  const lines: string[] = [];
  for (const [field, value] of Object.entries(errors)) {
    const msgs = Array.isArray(value) ? value : [value];
    msgs.filter(Boolean).forEach((m) => lines.push(`${field}: ${m}`));
  }

  return lines.length ? lines.join("\n") : null;
};

export const resolveErrorMessage = (error: unknown): string => {
  if (!error) return DEFAULT_ERROR_TITLE;

  if (typeof error === "string") return error;

  if (error instanceof AxiosError) {
    if (error.code === "ERR_NETWORK" || error.message === "Network Error") {
      return "Network error — please check your internet connection.";
    }
    if (error.code === "ECONNABORTED") {
      return "Request timed out. Please try again.";
    }

    const data = error.response?.data as ApiErrorPayload | undefined;
    const status = error.response?.status;

    // Every code the backend lists has our own copy: its `message` is
    // developer text (ids, statuses) and can change (api-error-codes.md).
    const copy = messageForCode(data?.code, (data ?? {}) as ErrorBody);
    if (copy) return copy;

    // Without a code, these statuses carry nothing worth showing
    // ("Forbidden resource", "<Record> not found: <id>").
    if (!data?.code) {
      if (status === 403) return "You don't have access to do this.";
      if (status === 404) {
        return "We couldn't find that. It may have been removed, or you may not have access.";
      }
      if (status && status >= 500) {
        return "Something went wrong on our side. Please try again.";
      }
    }

    if (data) {
      if (data.responseMessage) return data.responseMessage;
      if (typeof data.error === "object" && data.error?.message) {
        return data.error.message;
      }
      if (typeof data.error === "string") return data.error;
      if (data.message) return data.message;

      const fieldErrors = flattenFieldErrors(data.errors);
      if (fieldErrors) return fieldErrors;
    }

    if (status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    return error.message || DEFAULT_ERROR_TITLE;
  }

  if (error instanceof Error) return error.message;

  return DEFAULT_ERROR_TITLE;
};

/**
 * All three notify helpers funnel through `toast.custom(...)` so the
 * BrandedToast component owns the entire chrome. We use
 * React.createElement (not JSX) here because this file stays .ts to keep
 * every existing import-without-extension working — toast.custom only
 * needs a function returning a ReactNode.
 */
/** Long enough to read: errors longer, and an error with a support
 *  reference stays until dismissed, so it can be copied. */
const DURATION_MS = { success: 4_000, info: 6_000, error: 10_000 } as const;

const showBranded = (
  tone: "success" | "error" | "info",
  title: string | undefined,
  description: string | undefined,
  options: { sticky?: boolean } = {}
) =>
  toast.custom(
    (id) =>
      React.createElement(BrandedToast, {
        id,
        tone,
        title,
        description,
      }),
    { duration: options.sticky ? Infinity : DURATION_MS[tone] }
  );

/** Support reference (`requestId`, also sent as `X-Request-Id`). */
export const errorReference = (error: unknown): string | null => {
  if (!(error instanceof AxiosError)) return null;
  const body = error.response?.data as ApiErrorPayload | undefined;
  const fromBody = typeof body?.requestId === "string" ? body.requestId : null;
  const fromHeader = error.response?.headers?.["x-request-id"];
  return fromBody ?? (typeof fromHeader === "string" ? fromHeader : null);
};

/** Backend error code, when there is one. */
export const errorCode = (error: unknown): string | null => {
  if (!(error instanceof AxiosError)) return null;
  const code = (error.response?.data as ApiErrorPayload | undefined)?.code;
  return typeof code === "string" ? code : null;
};

export const notifyError = (error: unknown, fallback?: string) => {
  let message = resolveErrorMessage(error) || fallback || DEFAULT_ERROR_TITLE;
  const code = errorCode(error);
  // An offboarded or suspended bank gets its own screen instead.
  if (isSilentCode(code)) return message;
  // Codes with their own copy name what happened better than the action.
  const title = titleForCode(code) ?? fallback;
  // Server-side failures carry a reference support can look up (FE-23).
  const status = error instanceof AxiosError ? error.response?.status : undefined;
  const reference = errorReference(error);
  const withReference =
    Boolean(reference) && (!status || status >= 500 || needsReference(code));
  if (withReference) {
    message = `${message}\nReference: ${reference}`;
  }
  // The fallback (when supplied by the caller) is the title — usually a
  // short noun phrase ("Couldn't change password"); the resolved message
  // becomes the description with the BE specifics.
  showBranded("error", title ?? DEFAULT_ERROR_TITLE, message, {
    sticky: withReference,
  });
  return message;
};

export const notifySuccess = (
  messageOrResponse?: string | ApiSuccessPayload,
  title: string = DEFAULT_SUCCESS_TITLE
) => {
  let description: string | undefined;

  if (typeof messageOrResponse === "string") {
    description = messageOrResponse;
  } else if (messageOrResponse && typeof messageOrResponse === "object") {
    description = messageOrResponse.responseMessage ?? messageOrResponse.message;
  }

  showBranded("success", title, description);
};

export const notifyInfo = (message: string, title = "Heads up") => {
  showBranded("info", title, message);
};
