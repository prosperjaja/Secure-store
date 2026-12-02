"use client";

import { useEffect } from "react";
import "./globals.css";

/**
 * The last resort, when the root layout itself fails: it replaces the whole
 * document, so it brings its own <html> and <body> and leans on nothing
 * that might be what broke (no providers, no component library) (R-35).
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="antialiased">
        <main className="flex min-h-[100dvh] items-center justify-center bg-gradient-to-b from-white via-brand-25 to-white px-4 py-16 text-center font-sans">
          <div className="flex w-full max-w-[440px] flex-col items-center">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-brand-700">
              SecureStore
            </p>
            <h1 className="mt-3 text-xl font-semibold tracking-tight text-balance text-gray-900">
              Something went wrong on our side
            </h1>
            <p className="mt-2 text-sm text-pretty text-gray-500">
              Nothing you&apos;ve saved is affected. Try again, or reload the
              page in a moment.
            </p>
            <div className="mt-6 flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => window.location.assign("/")}
                className="h-10 rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Go to the home page
              </button>
              <button
                type="button"
                onClick={reset}
                className="h-10 rounded-lg bg-brand-700 px-4 text-sm font-medium text-white hover:bg-brand-800"
              >
                Try again
              </button>
            </div>
            {error.digest && (
              <p className="mt-8 text-xs text-gray-500">
                If you contact support, quote{" "}
                <code className="font-mono text-gray-700 select-all">
                  {error.digest}
                </code>
              </p>
            )}
          </div>
        </main>
      </body>
    </html>
  );
}
