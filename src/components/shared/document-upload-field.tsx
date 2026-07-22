"use client";

import { useRef, useState } from "react";
import { CloudAdd, DocumentText, TickCircle, Trash } from "iconsax-reactjs";

import { storageRoutes } from "../../api";
import { STORAGE_KIND_LIMITS, StorageKind } from "../../api/types/storage";
import { notifyError, notifyInfo } from "../../lib/notifications";

export type UploadedDoc = { url: string; name: string };

type DocumentUploadFieldProps = {
  kind: StorageKind;
  label: string;
  /** Renders "(optional)" next to the label. */
  optional?: boolean;
  value: UploadedDoc | null;
  onChange: (next: UploadedDoc | null) => void;
  disabled?: boolean;
};

/**
 * Standard document dropzone: per-kind size/MIME hints from
 * STORAGE_KIND_LIMITS, client-side prevalidation (so oversized/wrong-type
 * files never burn a round trip), an uploading state, and a confirmed card
 * with replace/remove.
 */
export const DocumentUploadField = ({
  kind,
  label,
  optional,
  value,
  onChange,
  disabled,
}: DocumentUploadFieldProps) => {
  const limits = STORAGE_KIND_LIMITS[kind];
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File | null) => {
    if (!file) return;
    if (file.size > limits.maxBytes) {
      notifyInfo(
        `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB — the limit for this document is ${Math.round(limits.maxBytes / (1024 * 1024))} MB.`,
      );
      return;
    }
    if (limits.accept.length > 0 && !limits.accept.includes(file.type)) {
      notifyInfo(`"${file.name}" isn't a supported format. ${limits.hint}.`);
      return;
    }
    setUploading(true);
    try {
      const { data } = await storageRoutes.upload(file, { kind });
      onChange({ url: data.responseData.url, name: file.name });
    } catch (error) {
      notifyError(error, `Could not upload ${label.toLowerCase()}`);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] font-semibold text-[#344054]">
        {label}{" "}
        {optional ? (
          <span className="font-medium text-[#98A2B3]">(optional)</span>
        ) : (
          <span className="text-[#D92D20]">*</span>
        )}
      </span>
      <input
        ref={fileRef}
        type="file"
        accept={limits.accept.join(",")}
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
      />

      {value ? (
        <div className="flex items-center gap-3 rounded-xl ring-1 ring-[#ABEFC6]/70 bg-[radial-gradient(120%_120%_at_100%_0%,#ECFDF3_0%,#FFFFFF_55%)] px-3.5 py-3">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-[#ABEFC6] flex-shrink-0">
            <DocumentText size={16} color="#067647" variant="Bold" />
          </span>
          <span className="flex flex-col gap-0.5 min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101828] min-w-0">
              <span className="truncate">{value.name}</span>
              <TickCircle
                size={14}
                color="#16A34A"
                variant="Bold"
                className="shrink-0"
              />
            </span>
            <span className="text-[11px] text-[#667085]">Uploaded</span>
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={disabled || uploading}
              className="px-2.5 py-1 text-xs font-semibold text-[#5925DC] rounded-md hover:bg-[#F4F3FF] disabled:opacity-50 cursor-pointer"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              disabled={disabled || uploading}
              aria-label={`Remove ${label.toLowerCase()}`}
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#98A2B3] hover:text-[#D92D20] hover:bg-[#FEF3F2] disabled:opacity-50 cursor-pointer"
            >
              <Trash size={14} color="currentColor" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={disabled || uploading}
          className="group flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#E4E7EC] bg-[#FBFAFF]/60 px-4 py-6 transition-all hover:border-[#7a4cff] hover:bg-[#F4F3FF]/50 disabled:opacity-50 cursor-pointer"
        >
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white ring-1 ring-inset ring-[#E4E7EC] shadow-[0_1px_2px_rgba(16,24,40,0.06)] text-[#98A2B3] group-hover:text-[#5925DC] group-hover:ring-[#E0DDFF] transition-colors">
            <CloudAdd size={20} color="currentColor" variant="Bold" />
          </span>
          <span className="flex flex-col items-center gap-0.5">
            <span className="text-sm font-semibold text-[#344054] group-hover:text-[#5925DC] transition-colors">
              {uploading ? "Uploading…" : "Click to upload"}
            </span>
            <span className="text-[11px] text-[#98A2B3]">{limits.hint}</span>
          </span>
        </button>
      )}
    </div>
  );
};
