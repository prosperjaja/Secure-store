"use client";

import { useRef, useState } from "react";
import { CloudAdd, DocumentText, TickCircle, Trash } from "iconsax-reactjs";

import { storageRoutes } from "../../api";
import { STORAGE_KIND_LIMITS, StorageKind } from "../../api/types/storage";
import { notifyError, notifyInfo } from "../../lib/notifications";
import { isUploadCancelled } from "../../hooks/storage/use-upload-file";
import { semantic } from "../ui/tokens";
import { UploadProgress } from "./upload-progress";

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
  const [progress, setProgress] = useState<number | null>(null);
  const controller = useRef<AbortController | null>(null);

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
    setProgress(0);
    controller.current = new AbortController();
    try {
      const { data } = await storageRoutes.upload(
        file,
        { kind },
        { onProgress: setProgress, signal: controller.current.signal },
      );
      onChange({ url: data.responseData.url, name: file.name });
    } catch (error) {
      if (!isUploadCancelled(error)) {
        notifyError(error, `Could not upload ${label.toLowerCase()}`);
      }
    } finally {
      controller.current = null;
      setUploading(false);
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  const cancel = () => controller.current?.abort();

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-gray-700">
        {label}{" "}
        {optional ? (
          <span className="font-normal text-gray-400">(optional)</span>
        ) : (
          <span className="text-danger-600">*</span>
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
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-3.5 py-3 shadow-xs">
          <span className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-success-50">
            <DocumentText size={18} color={semantic.success[700]} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-gray-900">
              <span className="truncate">{value.name}</span>
              <TickCircle
                size={14}
                color={semantic.success[500]}
                variant="Bold"
                className="shrink-0"
              />
            </span>
            {uploading ? (
              <UploadProgress percent={progress} onCancel={cancel} />
            ) : (
              <span className="text-xs text-gray-500">Uploaded</span>
            )}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={disabled || uploading}
              className="cursor-pointer rounded-md px-2.5 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
            >
              {uploading ? "Uploading…" : "Replace"}
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              disabled={disabled || uploading}
              aria-label={`Remove ${label.toLowerCase()}`}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-gray-400 hover:bg-danger-50 hover:text-danger-600 disabled:opacity-50"
            >
              <Trash size={16} color="currentColor" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={disabled || uploading}
          className="group flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 transition-colors hover:border-brand-400 hover:bg-brand-25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-500 shadow-xs ring-1 ring-gray-200 transition-colors group-hover:text-brand-700">
            <CloudAdd size={20} color="currentColor" />
          </span>
          <span className="flex flex-col items-center gap-0.5">
            <span className="text-sm font-medium text-gray-900">
              {uploading ? (
                "Uploading…"
              ) : (
                <>
                  <span className="text-brand-700">Click to upload</span>
                </>
              )}
            </span>
            <span className="text-xs text-gray-500">{limits.hint}</span>
          </span>
        </button>
      )}
      {/* A first upload has no card yet: show its progress here. */}
      {!value && uploading && (
        <UploadProgress percent={progress} onCancel={cancel} />
      )}
    </div>
  );
};
