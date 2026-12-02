"use client";

import { useEffect, useRef, useState } from "react";
import { CloudCross, TickCircle } from "iconsax-reactjs";

import { semantic } from "../ui/tokens";

/**
 * Says so when the connection drops, instead of leaving every save to fail
 * with a vague error, and briefly when it's back. Lists refresh on their
 * own when it returns (TanStack Query refetches on reconnect).
 */
export const ConnectionBanner = () => {
  const [online, setOnline] = useState(true);
  const [backOnline, setBackOnline] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOffline = () => {
      window.clearTimeout(timer.current);
      setBackOnline(false);
      setOnline(false);
    };
    const goOnline = () => {
      setOnline(true);
      setBackOnline(true);
      timer.current = window.setTimeout(() => setBackOnline(false), 3_000);
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
      window.clearTimeout(timer.current);
    };
  }, []);

  if (online && !backOnline) return null;

  return (
    <div
      role="status"
      className={
        online
          ? "shrink-0 border-b border-success-200 bg-success-50 px-3 py-2 sm:px-5 xl:px-6"
          : "shrink-0 border-b border-gray-200 bg-gray-900 px-3 py-2 sm:px-5 xl:px-6"
      }
    >
      <p
        className={
          online
            ? "flex items-center gap-2 text-sm font-medium text-success-800"
            : "flex items-center gap-2 text-sm text-gray-100"
        }
      >
        {online ? (
          <>
            <TickCircle
              size={16}
              color={semantic.success[700]}
              variant="Bold"
              className="shrink-0"
            />
            Back online. Everything&apos;s up to date again.
          </>
        ) : (
          <>
            <CloudCross size={16} color="#fff" className="shrink-0" />
            <span>
              <span className="font-semibold text-white">
                You&apos;re offline.
              </span>{" "}
              Nothing you do now can be saved; this clears when the connection
              returns.
            </span>
          </>
        )}
      </p>
    </div>
  );
};
