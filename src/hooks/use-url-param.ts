"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * One query parameter as state, kept in the URL: Back undoes a change, and
 * a refresh or a shared link reopens the same view. Reads
 * `window.location` rather than `useSearchParams`, so pages need no
 * Suspense boundary.
 *
 * Returns `[value, set, clear]`. The value is `undefined` until the URL has
 * been read (there's no URL on the server), then the parameter or `null`.
 * `clear` steps back when this page added the entry (opening a detail from
 * a list), and otherwise just removes the parameter (a detail that arrived
 * with a link), so closing never leaves Back pointing at the closed item.
 */
export const useUrlParam = (name: string) => {
  const [value, setValue] = useState<string | null | undefined>(undefined);
  const pushed = useRef(false);

  useEffect(() => {
    const sync = () =>
      setValue(new URLSearchParams(window.location.search).get(name));
    // Back or Forward moved off the entry this page added, so a later
    // `clear` mustn't step back again.
    const onPop = () => {
      pushed.current = false;
      sync();
    };
    sync();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [name]);

  const set = useCallback(
    (next: string | null, opts: { replace?: boolean } = {}) => {
      const url = new URL(window.location.href);
      if (next) url.searchParams.set(name, next);
      else url.searchParams.delete(name);
      if (url.href !== window.location.href) {
        if (opts.replace) {
          window.history.replaceState(window.history.state, "", url);
        } else {
          window.history.pushState(window.history.state, "", url);
          pushed.current = Boolean(next);
        }
      }
      setValue(next);
    },
    [name],
  );

  const clear = useCallback(() => {
    const present = new URLSearchParams(window.location.search).has(name);
    // Only step back from the entry this page added, and only while it's
    // still the one showing (not after navigating elsewhere).
    if (pushed.current && present) {
      pushed.current = false;
      window.history.back();
      return;
    }
    pushed.current = false;
    set(null, { replace: true });
  }, [name, set]);

  return [value, set, clear] as const;
};
