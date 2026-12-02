"use client";

import { useEffect, useRef } from "react";

import {
  DrawerConfig,
  useDrawerContext,
} from "../components/providers/drawer-provider";

/**
 * Shows a detail view in the shared drawer while `openKey` is set (an id,
 * often from the URL), as the bank's pledge and lien views do. The parent
 * keeps owning which item is open: a new key swaps the content, `null`
 * closes it, and closing the drawer (its close button, Esc, a click
 * outside) calls `onClose`.
 */
export const useDetailDrawer = (
  openKey: string | null | undefined,
  render: () => Omit<DrawerConfig, "onClose">,
  onClose: () => void,
) => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const shown = useRef<string | null>(null);
  const renderRef = useRef(render);
  renderRef.current = render;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const key = openKey ?? null;
    if (key === shown.current) return;
    if (key === null) {
      shown.current = null;
      closeDrawer();
      return;
    }
    shown.current = key;
    openDrawer({
      ...renderRef.current(),
      onClose: () => {
        // Swapped for another item, or closed from here: nothing to report.
        if (shown.current !== key) return;
        shown.current = null;
        onCloseRef.current();
      },
    });
  }, [openKey, openDrawer, closeDrawer]);

  // Leaving the page takes the drawer with it.
  useEffect(
    () => () => {
      if (shown.current === null) return;
      shown.current = null;
      closeDrawer();
    },
    [closeDrawer],
  );
};
