import React from "react";
import { toast } from "sonner";
import { AxiosError } from "axios";

import { BrandedToast } from "../components/shared/branded-toast";

type ApiErrorPayload = {
  status?: boolean;
  statusCode?: number;
  responseCode?: string;
  responseMessage?: string;
  message?: string;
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

    if (error.response?.status === 401) {
      return "Your session has expired. Please sign in again.";
    }
    if (error.response?.status === 403) {
      return "You don't have permission to perform this action.";
    }
    if (error.response?.status === 404) {
      return "We couldn't find what you were looking for.";
    }
    if (error.response?.status && error.response.status >= 500) {
      return "Our servers are having issues. Please try again shortly.";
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
const showBranded = (
  tone: "success" | "error" | "info",
  title: string | undefined,
  description: string | undefined
) =>
  toast.custom((id) =>
    React.createElement(BrandedToast, {
      id,
      tone,
      title,
      description,
    })
  );

export const notifyError = (error: unknown, fallback?: string) => {
  const message = resolveErrorMessage(error) || fallback || DEFAULT_ERROR_TITLE;
  // The fallback (when supplied by the caller) is the title — usually a
  // short noun phrase ("Couldn't change password"); the resolved message
  // becomes the description with the BE specifics.
  showBranded("error", fallback ?? DEFAULT_ERROR_TITLE, message);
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
