"use client";

import { useCallback, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";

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

/** The person cancelled it: nothing to report. */
export const isUploadCancelled = (error: unknown) => axios.isCancel(error);

/**
 * Upload a single file via `POST /storage/upload`. Returns the BE's
 * response, the most useful field being `url` — pass that straight into
 * the relevant DTO (`profilePhotoUrl`, `documents[].url`, etc.).
 *
 * Also returns `progress` (0–100 while a file goes up, otherwise null) and
 * `cancel()`, so a field can show how far along a large scan is and let
 * the person stop it (R-27).
 *
 * The hook does NOT toast on validation errors — the consuming surface
 * (dropzone, form field) shows them inline. Network/server errors do
 * surface via the generic toast, since those usually aren't actionable
 * inline. A cancelled upload says nothing.
 */
export const useUploadFile = () => {
  const [progress, setProgress] = useState<number | null>(null);
  const controller = useRef<AbortController | null>(null);

  const mutation = useMutation<UploadResponse, unknown, UploadArgs>({
    mutationFn: async ({ file, kind, subjectUserId }) => {
      const validation = validateForKind(file, kind);
      if (validation) throw new Error(validation);
      // The latest upload owns progress and cancel; one that finishes
      // after another started leaves them alone.
      const mine = new AbortController();
      controller.current = mine;
      setProgress(0);
      try {
        const { data } = await storageRoutes.upload(
          file,
          { kind, ...(subjectUserId ? { subjectUserId } : {}) },
          {
            onProgress: (p) => {
              if (controller.current === mine) setProgress(p);
            },
            signal: mine.signal,
          },
        );
        return data.responseData;
      } finally {
        if (controller.current === mine) {
          controller.current = null;
          setProgress(null);
        }
      }
    },
    onError: (error) => {
      if (isUploadCancelled(error)) return;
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

  const cancel = useCallback(() => controller.current?.abort(), []);

  return { ...mutation, progress, cancel };
};
