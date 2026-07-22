"use client";

import { useEffect, useState } from "react";
import { Modal, Skeleton } from "@mantine/core";
import { DocumentText, DocumentDownload } from "iconsax-reactjs";

import { api } from "../../lib/axios-config";
import { EmptyState } from "./empty-state";
import { ActionButton } from "./collateral-ui";

type DocumentViewerModalProps = {
  /** Absolute or API-relative URL of the stored document. null ⇒ closed. */
  url: string | null;
  title: string;
  onClose: () => void;
};

/**
 * In-app viewer for stored documents (license certificates, agreements,
 * court orders). Stored URLs are auth-gated, so a plain <a href>/window.open
 * would 401 — instead we fetch the blob through the axios instance (which
 * attaches the bearer token) and render it from an object URL: PDFs in an
 * iframe (the browser's native viewer), images directly.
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

  useEffect(() => {
    if (!url) return;
    let revoked: string | null = null;
    let cancelled = false;

    setLoading(true);
    setError(false);
    setObjectUrl(null);

    api
      .get<Blob>(url, { responseType: "blob" })
      .then(({ data }) => {
        if (cancelled) return;
        const obj = URL.createObjectURL(data);
        revoked = obj;
        setObjectUrl(obj);
        setContentType(data.type ?? "");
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
  }, [url]);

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
      radius="lg"
      size="xl"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F4F3FF] border border-[#E0DDFF]">
            <DocumentText size={17} color="#5925DC" variant="Bold" />
          </span>
          <span className="text-base font-semibold tracking-tight text-[#101828]">
            {title}
          </span>
        </div>
      }
      classNames={{
        header: "!border-b !border-gray-100 !pb-3",
        body: "!pt-4",
        content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]",
      }}
    >
      <div className="flex flex-col gap-3">
        {loading ? (
          <Skeleton height={480} radius="md" />
        ) : error ? (
          <EmptyState
            tone="error"
            compact
            title="Couldn't load this document"
            description="The file failed to load — it may have been moved or you may not have access."
          />
        ) : objectUrl ? (
          <div className="rounded-xl border border-gray-100 overflow-hidden bg-[#F9FAFB]">
            {isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={objectUrl}
                alt={title}
                className="w-full max-h-[70vh] object-contain"
              />
            ) : (
              <iframe
                src={objectUrl}
                title={title}
                className="w-full h-[70vh] border-0"
              />
            )}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3">
          {objectUrl && (
            <ActionButton variant="subtle" onClick={download}>
              <DocumentDownload size={15} color="#344054" />
              Download
            </ActionButton>
          )}
          <ActionButton variant="primary" onClick={onClose}>
            Close
          </ActionButton>
        </div>
      </div>
    </Modal>
  );
};
