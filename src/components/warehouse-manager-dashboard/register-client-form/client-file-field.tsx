"use client";

import { useState } from "react";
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
  useUploadFile,
  validateForKind,
} from "../../../hooks/storage/use-upload-file";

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
        <label className="text-sm font-medium text-[#344054]">{label}</label>
      )}

      {filled ? (
        <div
          className={clsx(
            "flex items-center gap-3 rounded-xl border bg-white p-3 transition-colors",
            error
              ? "border-[#FECDCA] bg-[#FEF3F2]/40"
              : "border-[#ABEFC6] bg-[#ECFDF3]/40"
          )}
        >
          {isImagePreview ? (
            <AuthedImage
              src={value}
              alt={meta?.name ?? "Uploaded file"}
              className="w-14 h-14 rounded-xl object-cover ring-2 ring-white shadow-[0_2px_8px_-2px_rgba(16,24,40,0.18)] flex-shrink-0"
            />
          ) : (
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-white text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF] shadow-[0_2px_8px_-2px_rgba(16,24,40,0.18)] flex-shrink-0">
              <DocumentText size={24} color="currentColor" variant="Bold" />
            </span>
          )}
          <div className="flex-1 min-w-0 flex flex-col leading-tight">
            <span className="text-sm font-semibold text-[#101828] truncate">
              {meta?.name ?? "Uploaded file"}
            </span>
            <span className="text-[11px] text-[#667085]">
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
              className="!p-0 !border-0 !bg-transparent"
            >
              <button
                type="button"
                className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-semibold text-[#5925DC] bg-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF] hover:bg-[#EAE7FF] cursor-pointer transition-colors disabled:opacity-60"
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
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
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
          className={clsx(
            "border-2 border-dashed rounded-xl p-6 cursor-pointer transition-colors",
            error
              ? "border-[#FECDCA] bg-[#FEF3F2]/40 hover:bg-[#FEF3F2]"
              : "border-[#E5E7EB] bg-[#FBFAFF] hover:border-[#C7C0FF] hover:bg-[#F4F3FF]/60"
          )}
        >
          <div className="flex flex-col items-center justify-center gap-2 text-center">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#F5F3FF] text-[#5925DC]">
              <DocumentUpload size={22} color="currentColor" variant="Bold" />
            </span>
            <p className="text-sm text-[#475467]">
              {busy
                ? "Uploading…"
                : emptyHint ?? "Click to upload or drag and drop"}
            </p>
            <p className="text-[11px] text-[#667085]">{limits.hint}</p>
          </div>
        </Dropzone>
      )}

      {error && (
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#B42318]">
          <Warning2 size={11} color="#B42318" variant="Bold" />
          {error}
        </span>
      )}
    </div>
  );
};
