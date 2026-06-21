"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";

import { TOKEN_STORAGE_KEY } from "../../lib/axios-config";

interface Props
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> {
  /**
   * The URL the BE returned from `/storage/upload`. We fetch it with the
   * caller's JWT, blob-ify the response, and feed it to <img> via an
   * objectURL. The src never appears on the wire as a bareword.
   */
  src: string | null | undefined;
  /**
   * Fallback shown while the image is loading or when the fetch fails.
   * Defaults to an empty grey block sized like the image; pass a node
   * (e.g. an initials avatar) when you have something better.
   */
  fallback?: React.ReactNode;
}

/**
 * Display an image hosted on the storage service. The BE requires
 * `Authorization: Bearer <jwt>` on every `GET /files/<key>`, so we can't
 * just set `<img src="...">` — the browser doesn't attach the header.
 * Pattern: fetch with the token, build a blob, render the blob via
 * `URL.createObjectURL`.
 *
 * Cleans up the objectURL on src change / unmount so we don't leak.
 * If the BE later flips to public CDN URLs, we can fall back to plain
 * `<img src>` when the URL doesn't match the storage prefix.
 */
export const AuthedImage = ({ src, fallback, className, ...rest }: Props) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!src) {
      setObjectUrl(null);
      setFailed(false);
      return;
    }
    let active = true;
    let createdUrl: string | null = null;
    setFailed(false);

    const token =
      typeof window === "undefined"
        ? null
        : window.localStorage.getItem(TOKEN_STORAGE_KEY);

    (async () => {
      try {
        const res = await fetch(src, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (!res.ok) throw new Error(`Failed to load ${res.status}`);
        const blob = await res.blob();
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      } catch {
        if (!active) return;
        setFailed(true);
      }
    })();

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [src]);

  if (!src || failed) {
    return (
      <span
        className={clsx(
          "inline-flex items-center justify-center bg-[#F2F4F7] text-[#98A2B3] text-[10px] font-semibold",
          className
        )}
        aria-label={typeof rest.alt === "string" ? rest.alt : undefined}
      >
        {fallback ?? null}
      </span>
    );
  }

  if (!objectUrl) {
    return (
      <span
        className={clsx(
          "inline-flex items-center justify-center bg-[#F2F4F7] animate-pulse",
          className
        )}
        aria-hidden
      />
    );
  }

  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img src={objectUrl} className={className} {...rest} />;
};
