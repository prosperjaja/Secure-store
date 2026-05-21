"use client";

import { useState } from "react";
import { Dropzone, IMAGE_MIME_TYPE, FileWithPath } from "@mantine/dropzone";
import { CloseCircle, Gallery, GalleryAdd, Warning2 } from "iconsax-reactjs";

type Props = {
  /**
   * Current value — either a data URL (from a freshly-dropped file) or a remote
   * URL. Empty string means no photo.
   */
  value: string;
  onChange: (value: string) => void;
  /** Max file size in MB. Default 5MB. */
  maxSizeMb?: number;
  label?: string;
};

const readFileAsDataUrl = (file: FileWithPath): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Read failed"));
    reader.readAsDataURL(file);
  });

const formatBytes = (bytes?: number) => {
  if (typeof bytes !== "number") return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
};

export const ProfilePhotoDropzone = ({
  value,
  onChange,
  maxSizeMb = 5,
  label = "Profile photo",
}: Props) => {
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ name: string; size: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const hasImage = Boolean(value);

  const handleDrop = async (files: FileWithPath[]) => {
    const file = files[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      onChange(dataUrl);
      setMeta({ name: file.name, size: file.size });
    } catch {
      setError("Couldn't read that image. Please try a different file.");
    } finally {
      setBusy(false);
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
              accept={IMAGE_MIME_TYPE}
              maxSize={maxSizeMb * 1024 ** 2}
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
          accept={IMAGE_MIME_TYPE}
          maxSize={maxSizeMb * 1024 ** 2}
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
