import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

/*
 * The API address is baked into the bundle at build time, so a build
 * without it ships an app whose every call goes to the wrong place, and
 * files only load when they share the API's origin (R-31). Fail the build
 * instead, and require https for anything but a backend on this machine.
 * ALLOW_INSECURE_API_URL=true allows plain http for a test server.
 */
const checkApiBaseUrl = () => {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!raw) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL is not set. Set it to the API's address, e.g. https://api.example.com.",
    );
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`NEXT_PUBLIC_API_BASE_URL isn't a valid URL: "${raw}".`);
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const insecureAllowed = process.env.ALLOW_INSECURE_API_URL === "true";
  if (url.protocol !== "https:" && !local && !insecureAllowed) {
    throw new Error(
      `NEXT_PUBLIC_API_BASE_URL must use https:// (it's ${url.origin}). For a test server, set ALLOW_INSECURE_API_URL=true.`,
    );
  }
};

/** The API's origin, for the policy below ("" when unset or invalid). */
const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? "").origin;
  } catch {
    return "";
  }
})();

/*
 * Content Security Policy, for production builds (development tooling needs
 * eval). The session token lives in the browser, so the policy's main job
 * is containment: requests and images may only go to this app and its API,
 * scripts may only come from this app, and nobody may frame it. Inline
 * scripts and styles stay allowed because Next's hydration and Mantine use
 * them; React escapes everything it renders, so there's no HTML injection
 * to exploit them with. Frames: the document viewer's blob: previews and the
 * warehouse location map.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${apiOrigin}`,
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin}`,
  "frame-src 'self' blob: https://www.google.com",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/* Baseline hardening headers for every route. */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  ...(process.env.NODE_ENV === "production"
    ? [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        // Browsers only ever use https for this app once they've seen it.
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) checkApiBaseUrl();
  return nextConfig;
}
