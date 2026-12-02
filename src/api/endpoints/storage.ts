import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import { UploadQuery, UploadResponse } from "../types/storage";

/**
 * How long an upload may take: 30 s plus 10 s a megabyte, so a 15 MB
 * licence on a slow phone connection isn't cut off at the 30 s every other
 * call gets (R-27).
 */
export const uploadTimeoutMs = (bytes: number) =>
  30_000 + Math.ceil(bytes / (1024 * 1024)) * 10_000;

export interface UploadOptions {
  /** 0–100, as the bytes go out. */
  onProgress?: (percent: number) => void;
  /** Aborting it cancels the upload. */
  signal?: AbortSignal;
}

export const storageRoutes = {
  /**
   * Upload a single file. The BE validates kind, MIME and size before
   * persisting and returns `{ key, url, size, contentType, originalName,
   * storedAt }`. Caller stuffs `url` into the relevant DTO.
   */
  upload: (file: File, params: UploadQuery, options: UploadOptions = {}) => {
    const formData = new FormData();
    formData.append("file", file);
    const { onProgress, signal } = options;
    return api.post<ApiResponse<UploadResponse>>("/storage/upload", formData, {
      params,
      // Let the browser pick the multipart boundary — axios will set the
      // correct `Content-Type: multipart/form-data; boundary=…` header.
      headers: { "Content-Type": undefined },
      timeout: uploadTimeoutMs(file.size),
      signal,
      onUploadProgress: onProgress
        ? (e) => {
            if (e.total) onProgress(Math.round((e.loaded / e.total) * 100));
          }
        : undefined,
    });
  },
};
