"use client";

import { useId, useState } from "react";
import { Dropzone, FileWithPath } from "@mantine/dropzone";
import clsx from "clsx";
import {
  CloseCircle,
  DocumentText,
  DocumentUpload,
  Warning2,
} from "iconsax-reactjs";

import { AuthedImage } from "../../shared/authed-image";
import { STORAGE_KIND_LIMITS, StorageKind } from "../../../api/types/storage";
import {
  isUploadCancelled,
  useUploadFile,
  validateForKind,
} from "../../../hooks/storage/use-upload-file";
import { semantic } from "../../ui/tokens";
import { UploadProgress } from "../../shared/upload-progress";

interface Props {
  /** Real `/files/<key>` URL the BE returned, or "" when empty. */
  value: string;
  onChange: (value: string) => void;
  /**
   * Controls the BE's per-kind size + MIME validation, and toggles the
   * preview between image (AuthedImage) and document (icon + filename).
   */
  kind: StorageKind;
  label?: string;
  /** Defaults to "Click to upload or drag and drop". */
  emptyHint?: string;
  /** WM-on-behalf — scopes the BE's path. Omit when creating a new client. */
  subjectUserId?: string;
}

const formatBytes = (bytes?: number) => {
  if (typeof bytes !== "number") return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
};

/**
 * File picker for the individual client-creation flow. Uploads on drop,
 * shows an inline preview (image thumbnail or doc icon + filename), and
 * exposes a Remove button. Mirrors the ergonomics of the org-step-4 doc
 * slots but generalised so the same component drives both
 * `profilePhotoUrl` (image-only) and `idDocumentUrl` (image or PDF).
 */
export const ClientFileField = ({
  value,
  onChange,
  kind,
  label,
  emptyHint,
  subjectUserId,
}: Props) => {
  const limits = STORAGE_KIND_LIMITS[kind];
  // Image-only kinds (PROFILE_PHOTO / WAREHOUSE_PHOTO) get a thumbnail
  // preview; document kinds get a labelled icon since browsers can't
  // render PDFs in an <img>.
  const imageOnly = limits.accept.every((m) => m.startsWith("image/"));

  const [meta, setMeta] = useState<{
    name: string;
    size: number;
    contentType?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const upload = useUploadFile();
  const busy = upload.isPending;
  const filled = Boolean(value);
  // The label names the dropzone's file input, so clicking it picks a file.
  const inputId = useId();

  const handleDrop = async (files: FileWithPath[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    const validation = validateForKind(file, kind);
    if (validation) {
      setError(validation);
      return;
    }
    try {
      const res = await upload.mutateAsync({ file, kind, subjectUserId });
      onChange(res.url);
      setMeta({
        name: res.originalName ?? file.name,
        size: res.size,
        contentType: res.contentType,
      });
    } catch (e) {
      // Cancelled on purpose: nothing went wrong.
      if (isUploadCancelled(e)) return;
      setError(
        e instanceof Error
          ? e.message
          : "Upload failed. Try a different file."
      );
    }
  };

  const handleReject = () => {
    setError(`Unsupported file. ${limits.hint}.`);
  };

  const handleClear = () => {
    onChange("");
    setMeta(null);
    setError(null);
  };

  const isImagePreview =
    filled &&
    (imageOnly ||
      (meta?.contentType ?? "").startsWith("image/") ||
      /\.(jpe?g|png|webp)(\?|$)/i.test(value));

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
          {label}
        </label>
      )}

      {filled ? (
        <div
          className={clsx(
            "flex items-center gap-3 rounded-xl border bg-white p-3 transition-colors",
            error
              ? "border-danger-200 bg-danger-50/40"
              : "border-gray-200"
          )}
        >
          {isImagePreview ? (
            <AuthedImage
              src={value}
              alt={meta?.name ?? "Uploaded file"}
              className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
            />
          ) : (
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-lg bg-brand-50 text-brand-700 flex-shrink-0">
              <DocumentText size={24} color="currentColor" variant="Bold" />
            </span>
          )}
          <div className="flex-1 min-w-0 flex flex-col leading-tight">
            <span className="text-sm font-medium text-gray-900 truncate">
              {meta?.name ?? "Uploaded file"}
            </span>
            <span className="text-xs text-gray-500">
              {meta?.size ? formatBytes(meta.size) : "Stored to your account"}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Dropzone
              onDrop={handleDrop}
              onReject={handleReject}
              accept={limits.accept}
              maxSize={limits.maxBytes}
              multiple={false}
              loading={busy}
              disabled={busy}
              activateOnClick
              inputProps={{ id: inputId }}
              className="!p-0 !border-0 !bg-transparent"
            >
              <button
                type="button"
                className="inline-flex items-center px-2 py-1 rounded-md text-sm font-medium text-brand-700 hover:bg-brand-50 cursor-pointer transition-colors disabled:opacity-60"
                disabled={busy}
              >
                {busy ? "Uploading…" : "Replace"}
              </button>
            </Dropzone>
            <button
              type="button"
              onClick={handleClear}
              disabled={busy}
              aria-label="Remove file"
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-danger-700 hover:bg-danger-50 cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <CloseCircle size={14} color="currentColor" variant="Bold" />
            </button>
          </div>
        </div>
      ) : (
        <Dropzone
          onDrop={handleDrop}
          onReject={handleReject}
          accept={limits.accept}
          maxSize={limits.maxBytes}
          multiple={false}
          loading={busy}
          disabled={busy}
          inputProps={{ id: inputId }}
          className={clsx(
            "cursor-pointer rounded-xl border border-dashed p-6 transition-colors",
            error
              ? "border-danger-200 bg-danger-50/40 hover:bg-danger-50"
              : "border-gray-300 bg-gray-50 hover:border-brand-300 hover:bg-brand-25"
          )}
        >
          <div className="flex flex-col items-center justify-center gap-2 text-center">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white text-brand-700 border border-gray-200">
              <DocumentUpload size={18} color="currentColor" />
            </span>
            <p className="text-sm text-gray-600">
              {busy
                ? "Uploading…"
                : emptyHint ?? "Click to upload or drag and drop"}
            </p>
            <p className="text-xs text-gray-500">{limits.hint}</p>
          </div>
        </Dropzone>
      )}

      {busy && (
        <UploadProgress percent={upload.progress} onCancel={upload.cancel} />
      )}

      {error && (
        <span className="inline-flex items-center gap-1.5 text-xs text-danger-700">
          <Warning2 size={11} color={semantic.danger[700]} variant="Bold" />
          {error}
        </span>
      )}
    </div>
  );
};
