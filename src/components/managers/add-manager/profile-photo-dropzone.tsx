"use client";

import { useState } from "react";
import { Dropzone, FileWithPath } from "@mantine/dropzone";
import { CloseCircle, Gallery, GalleryAdd, Warning2 } from "iconsax-reactjs";

import { useUploadFile, validateForKind } from "../../../hooks/storage/use-upload-file";
import { STORAGE_KIND_LIMITS, StorageKind } from "../../../api/types/storage";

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
    <div className="flex flex-col gap-1">
      <label className="text-[12px] font-semibold text-[#344054] mb-1">
        {label}
      </label>

      {hasImage ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Profile preview"
            className="w-14 h-14 rounded-xl object-cover ring-2 ring-white shadow-[0_2px_8px_-2px_rgba(16,24,40,0.18)] flex-shrink-0"
          />
          <div className="flex-1 min-w-0 flex flex-col leading-tight">
            <span className="text-sm font-semibold text-[#101828] truncate">
              {meta?.name ?? "Current photo"}
            </span>
            <span className="text-[11px] text-[#667085]">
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
                className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-semibold text-[#5925DC] bg-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF] hover:bg-[#EAE7FF] cursor-pointer transition-colors"
              >
                Replace
              </button>
            </Dropzone>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Remove photo"
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer transition-colors"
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
          className="!rounded-xl !border-dashed !border-[#D0D5DD] hover:!bg-[#FBFAFF] !p-5 transition-colors"
        >
          <div className="flex items-center justify-center gap-3 text-center">
            <Dropzone.Accept>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#067647]">
                <GalleryAdd size={20} color="currentColor" variant="Bold" />
              </span>
            </Dropzone.Accept>
            <Dropzone.Reject>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#FEF3F2] text-[#B42318]">
                <Warning2 size={20} color="currentColor" variant="Bold" />
              </span>
            </Dropzone.Reject>
            <Dropzone.Idle>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F4F3FF] text-[#5925DC]">
                <Gallery size={20} color="currentColor" variant="Bold" />
              </span>
            </Dropzone.Idle>
            <div className="flex flex-col items-start leading-tight">
              <span className="text-sm font-semibold text-[#101828]">
                Drop a photo or{" "}
                <span className="text-[#5925DC]">browse files</span>
              </span>
              <span className="text-[11px] text-[#667085]">
                JPG, PNG, or WebP · up to {maxSizeMb}MB
              </span>
            </div>
          </div>
        </Dropzone>
      )}

      {error && (
        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#B42318]">
          <Warning2 size={12} color="#B42318" variant="Bold" />
          {error}
        </div>
      )}
    </div>
  );
};
