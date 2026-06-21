import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import { UploadQuery, UploadResponse } from "../types/storage";

export const storageRoutes = {
  /**
   * Upload a single file. The BE validates kind, MIME and size before
   * persisting and returns `{ key, url, size, contentType, originalName,
   * storedAt }`. Caller stuffs `url` into the relevant DTO.
   */
  upload: (file: File, params: UploadQuery) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post<ApiResponse<UploadResponse>>("/storage/upload", formData, {
      params,
      // Let the browser pick the multipart boundary — axios will set the
      // correct `Content-Type: multipart/form-data; boundary=…` header.
      headers: { "Content-Type": undefined },
    });
  },
};
