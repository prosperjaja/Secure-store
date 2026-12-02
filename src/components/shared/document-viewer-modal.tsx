"use client";

import { useEffect, useState } from "react";
import { Modal, Skeleton } from "@mantine/core";
import { DocumentDownload } from "iconsax-reactjs";

import { api, apiFileUrl } from "../../lib/axios-config";
import { EmptyState } from "./empty-state";
import { ActionButton, ModalFooter, ModalHeader } from "./collateral-ui";

type DocumentViewerModalProps = {
  /** Absolute or API-relative URL of the stored document. null ⇒ closed. */
  url: string | null;
  title: string;
  onClose: () => void;
};

/** What the viewer renders inline. Anything else could run as the app if
 *  shown from a `blob:` URL (it carries the app's origin), so it is never
 *  put in the iframe. */
const isPreviewable = (type: string) =>
  type.startsWith("image/") || type === "application/pdf";

/**
 * In-app viewer for stored documents (license certificates, agreements,
 * court orders). Stored URLs are auth-gated, so a plain <a href>/window.open
 * would 401 — instead we fetch the blob through the axios instance (which
 * attaches the bearer token) and render it from an object URL: PDFs in an
 * iframe (the browser's native viewer), images directly.
 *
 * Only links to our own storage endpoint are fetched (FE-1); any other link
 * shows a placeholder without a request.
 */
export const DocumentViewerModal = ({
  url,
  title,
  onClose,
}: DocumentViewerModalProps) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [contentType, setContentType] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const fileUrl = apiFileUrl(url);

  useEffect(() => {
    if (!fileUrl) return;
    let revoked: string | null = null;
    let cancelled = false;

    setLoading(true);
    setError(false);
    setObjectUrl(null);
    setContentType("");

    api
      .get<Blob>(fileUrl, { responseType: "blob" })
      .then(({ data }) => {
        if (cancelled) return;
        const obj = URL.createObjectURL(data);
        revoked = obj;
        setObjectUrl(obj);
        setContentType((data.type ?? "").toLowerCase());
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [fileUrl]);

  const isImage = contentType.startsWith("image/");

  const download = () => {
    if (!objectUrl) return;
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = title.replace(/\s+/g, "-").toLowerCase();
    a.click();
  };

  return (
    <Modal
      opened={Boolean(url)}
      onClose={onClose}
      centered
      size="xl"
      padding={0}
      withCloseButton={false}
    >
      <ModalHeader title={title} onClose={onClose} />

      <div className="p-5">
        {!fileUrl ? (
          <EmptyState
            compact
            title="Preview not available"
            description="This link doesn't point to a file uploaded to SecureStore, so it isn't opened here. Upload the document again to view it."
          />
        ) : loading ? (
          <Skeleton height={480} radius="md" />
        ) : error ? (
          <EmptyState
            tone="error"
            compact
            title="Couldn't load this document"
            description="The file failed to load. It may have been moved or you may not have access."
          />
        ) : objectUrl && !isPreviewable(contentType) ? (
          <EmptyState
            compact
            title="Preview not available"
            description="Only images and PDFs open here. Download the file to view it."
          />
        ) : objectUrl ? (
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
            {isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={objectUrl}
                alt={title}
                className="max-h-[70vh] w-full object-contain"
              />
            ) : (
              <iframe
                src={objectUrl}
                title={title}
                className="h-[70vh] w-full border-0"
              />
            )}
          </div>
        ) : null}
      </div>

      <ModalFooter>
        {objectUrl && (
          <ActionButton variant="subtle" onClick={download}>
            <DocumentDownload size={16} color="currentColor" />
            Download
          </ActionButton>
        )}
        <ActionButton variant="primary" onClick={onClose}>
          Close
        </ActionButton>
      </ModalFooter>
    </Modal>
  );
};
