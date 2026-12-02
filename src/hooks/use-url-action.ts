"use client";

import { useEffect, useRef } from "react";

import { useUrlParam } from "./use-url-param";

/**
 * Runs a page's action when the URL asks for it (`?action=<name>`), then
 * drops the parameter so Back and refresh don't repeat it. The command
 * palette and dashboard shortcuts start tasks this way, e.g.
 * `/clients?action=register` opens the registration form.
 */
export const useUrlAction = (name: string, run: () => void) => {
  const [action, setAction] = useUrlParam("action");
  const runRef = useRef(run);
  runRef.current = run;

  useEffect(() => {
    if (action !== name) return;
    setAction(null, { replace: true });
    runRef.current();
  }, [action, name, setAction]);
};
