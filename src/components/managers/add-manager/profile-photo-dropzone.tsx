"use client";

import { useState } from "react";
import { Dropzone, FileWithPath } from "@mantine/dropzone";
import { CloseCircle, Gallery, GalleryAdd, Warning2 } from "iconsax-reactjs";

import { useUploadFile, validateForKind } from "../../../hooks/storage/use-upload-file";
import { STORAGE_KIND_LIMITS, StorageKind } from "../../../api/types/storage";
import { AuthedImage } from "../../shared/authed-image";
import { gray, semantic } from "../../ui/tokens";

type Props = {
  /**
   * Current value — a remote URL we got back from `/storage/upload` (or an
   * older URL on a pre-migration record). Empty string means no photo.
   */
  value: string;
  onChange: (value: string) => void;
  label?: string;
  /**
   * Defaults to PROFILE_PHOTO. Use WAREHOUSE_PHOTO when this is reused for
   * warehouse imagery, etc. The BE's per-kind limits and the inline copy
   * derive from this.
   */
  kind?: StorageKind;
  /** WM-on-behalf — scopes the BE's path to the client, not the WM. */
  subjectUserId?: string;
};

const formatBytes = (bytes?: number) => {
  if (typeof bytes !== "number") return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
};

export const ProfilePhotoDropzone = ({
  value,
  onChange,
  label = "Profile photo",
  kind = "PROFILE_PHOTO",
  subjectUserId,
}: Props) => {
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ name: string; size: number } | null>(null);
  const upload = useUploadFile();
  const busy = upload.isPending;
  const limits = STORAGE_KIND_LIMITS[kind];
  const maxSizeMb = Math.round(limits.maxBytes / 1024 / 1024);

  const hasImage = Boolean(value);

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
      setMeta({ name: res.originalName ?? file.name, size: res.size });
    } catch (e) {
      // useUploadFile's onError already toasted for network/server errors.
      // Surface the message inline too — it's easier to find than the toast.
      setError(
        e instanceof Error
          ? e.message
          : "Upload failed. Please try a different file."
      );
    }
  };

  const handleReject = () => {
    setError(
      `Please drop a single image (JPG/PNG/WebP) under ${maxSizeMb}MB.`
    );
  };

  const handleClear = () => {
    onChange("");
    setMeta(null);
    setError(null);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-gray-700">
        {label}
      </label>

      {hasImage ? (
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3">
          {/* Stored photos need the session token, so no plain <img>. */}
          <AuthedImage
            src={value}
            alt="Profile preview"
            className="h-12 w-12 shrink-0 rounded-lg object-cover"
            fallback={<Gallery size={18} color={gray[400]} />}
          />
          <div className="flex-1 min-w-0 flex flex-col leading-tight">
            <span className="truncate text-sm font-medium text-gray-900">
              {meta?.name ?? "Current photo"}
            </span>
            <span className="text-xs text-gray-500">
              {meta ? formatBytes(meta.size) : "Saved photo"}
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
              activateOnClick
              className="!p-0 !border-0 !bg-transparent"
            >
              <button
                type="button"
                className="inline-flex h-8 items-center rounded-lg px-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Replace
              </button>
            </Dropzone>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Remove photo"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-danger-50"
            >
              <CloseCircle size={16} color={semantic.danger[700]} />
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
          className="!rounded-lg !border-dashed !border-gray-300 hover:!bg-gray-50 !p-5 transition-colors"
        >
          <div className="flex items-center justify-center gap-3 text-center">
            <Dropzone.Accept>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-success-50 text-success-700">
                <GalleryAdd size={20} color="currentColor" variant="Bold" />
              </span>
            </Dropzone.Accept>
            <Dropzone.Reject>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-danger-50 text-danger-700">
                <Warning2 size={20} color="currentColor" variant="Bold" />
              </span>
            </Dropzone.Reject>
            <Dropzone.Idle>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-gray-100 text-gray-600">
                <Gallery size={20} color="currentColor" />
              </span>
            </Dropzone.Idle>
            <div className="flex flex-col items-start leading-tight">
              <span className="text-sm font-medium text-gray-900">
                Drop a photo or{" "}
                <span className="text-brand-700">browse</span>
              </span>
              <span className="text-xs text-gray-500">
                JPG, PNG or WebP · up to {maxSizeMb}MB
              </span>
            </div>
          </div>
        </Dropzone>
      )}

      {error && (
        <div className="flex items-center gap-1.5 text-sm text-danger-700">
          <Warning2 size={14} color={semantic.danger[700]} />
          {error}
        </div>
      )}
    </div>
  );
};
