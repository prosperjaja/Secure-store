"use client";

import { useMutation } from "@tanstack/react-query";

import { storageRoutes } from "../../api";
import {
  STORAGE_KIND_LIMITS,
  StorageKind,
  UploadResponse,
} from "../../api/types/storage";
import { notifyError } from "../../lib/notifications";

export interface UploadArgs {
  file: File;
  kind: StorageKind;
  /** WM-on-behalf — scopes the BE's tenant/clientId path on disk. */
  subjectUserId?: string;
}

const formatMb = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/**
 * Client-side guard that mirrors the BE's per-kind validators. Faster
 * feedback (no round-trip), but the BE still has the final say — never
 * trust this alone.
 */
export const validateForKind = (
  file: File,
  kind: StorageKind
): string | null => {
  const limits = STORAGE_KIND_LIMITS[kind];
  if (!limits.accept.includes(file.type)) {
    return `Unsupported file type. ${limits.hint}.`;
  }
  if (file.size > limits.maxBytes) {
    return `File is too large (${formatMb(file.size)}). Max is ${formatMb(
      limits.maxBytes
    )}.`;
  }
  return null;
};

/**
 * Upload a single file via `POST /storage/upload`. Returns the BE's
 * response, the most useful field being `url` — pass that straight into
 * the relevant DTO (`profilePhotoUrl`, `documents[].url`, etc.).
 *
 * The hook does NOT toast on validation errors — the consuming surface
 * (dropzone, form field) shows them inline. Network/server errors do
 * surface via the generic toast, since those usually aren't actionable
 * inline.
 */
export const useUploadFile = () =>
  useMutation<UploadResponse, unknown, UploadArgs>({
    mutationFn: async ({ file, kind, subjectUserId }) => {
      const validation = validateForKind(file, kind);
      if (validation) throw new Error(validation);
      const { data } = await storageRoutes.upload(file, {
        kind,
        ...(subjectUserId ? { subjectUserId } : {}),
      });
      return data.responseData;
    },
    onError: (error) => {
      // Surface only when this looks like a network / server failure, not
      // a pre-flight validation error (the dropzone shows those inline).
      if (
        error instanceof Error &&
        /Unsupported file type|File is too large/.test(error.message)
      ) {
        return;
      }
      notifyError(error, "Couldn't upload file");
    },
  });
