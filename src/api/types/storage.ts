/**
 * Storage service contract — the BE owns the bytes; callers get back a
 * stable URL they then stuff into the relevant DTO.
 *
 * Today the storage provider is local disk
 * (`LocalDiskStorageProvider` → `./uploads/...` on the BE box). Swapping to
 * S3 / R2 / Spaces later is a one-line `useClass` change on the BE; the
 * URL the FE persists keeps working because it routes through
 * `GET /files/<key>`, not the underlying bucket URL.
 */

/**
 * Per-kind limits live in `storage.types.ts` on the BE. The FE mirrors them
 * so we can prevalidate before burning a round-trip.
 */
export type StorageKind =
  | "PROFILE_PHOTO"
  | "ID_DOCUMENT"
  | "CLIENT_DOCUMENT"
  | "WAREHOUSE_PHOTO"
  | "LICENSE_DOC"
  | "AGREEMENT_DOC"
  | "COURT_ORDER"
  | "OTHER";

export interface StorageKindLimits {
  /** Hard cap in bytes — matches the BE's MulterFileSize gate. */
  maxBytes: number;
  /** Accepted MIME types — matches the BE's MulterMimeType gate. */
  accept: string[];
  /** Human-readable hint for dropzone copy. */
  hint: string;
}

const MB = 1024 * 1024;
const IMG = ["image/jpeg", "image/png", "image/webp"];
const IMG_OR_PDF = [...IMG, "application/pdf"];

export const STORAGE_KIND_LIMITS: Record<StorageKind, StorageKindLimits> = {
  PROFILE_PHOTO: {
    maxBytes: 5 * MB,
    accept: IMG,
    hint: "JPG, PNG or WebP · up to 5 MB",
  },
  ID_DOCUMENT: {
    maxBytes: 10 * MB,
    accept: IMG_OR_PDF,
    hint: "JPG, PNG, WebP or PDF · up to 10 MB",
  },
  CLIENT_DOCUMENT: {
    maxBytes: 15 * MB,
    accept: IMG_OR_PDF,
    hint: "JPG, PNG, WebP or PDF · up to 15 MB",
  },
  WAREHOUSE_PHOTO: {
    maxBytes: 8 * MB,
    accept: IMG,
    hint: "JPG, PNG or WebP · up to 8 MB",
  },
  LICENSE_DOC: {
    maxBytes: 15 * MB,
    accept: IMG_OR_PDF,
    hint: "JPG, PNG, WebP or PDF · up to 15 MB",
  },
  AGREEMENT_DOC: {
    maxBytes: 15 * MB,
    accept: IMG_OR_PDF,
    hint: "JPG, PNG, WebP or PDF · up to 15 MB",
  },
  COURT_ORDER: {
    maxBytes: 25 * MB,
    accept: IMG_OR_PDF,
    hint: "JPG, PNG, WebP or PDF · up to 25 MB",
  },
  OTHER: {
    maxBytes: 10 * MB,
    accept: IMG_OR_PDF,
    hint: "JPG, PNG, WebP or PDF · up to 10 MB",
  },
};

/** Query string for `POST /storage/upload`. */
export interface UploadQuery {
  kind: StorageKind;
  /**
   * When a WM uploads on behalf of a client, the path on disk should be
   * scoped to the client, not the WM. The BE only honours this for
   * actors that have authority over the subject.
   */
  subjectUserId?: string;
}

export interface UploadResponse {
  /** Tenant-scoped storage key. Stable across provider swaps. */
  key: string;
  /** Fully-qualified URL — what the FE persists on the consuming DTO. */
  url: string;
  size: number;
  contentType: string;
  originalName: string;
  storedAt: string;
}
