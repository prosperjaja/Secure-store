"use client";

import { useCallback, useEffect, useRef } from "react";

import {
  DrawerConfig,
  useDrawerContext,
} from "../components/providers/drawer-provider";
import { useUrlParam } from "./use-url-param";

/**
 * An item shown in the shared drawer and named in the URL (`?<name>=<id>`).
 * Opening it from a list adds the parameter, so Back closes it and the
 * address can be shared; a link that arrives with the parameter (a
 * notification) opens the item once `useItem` has loaded it. A link the
 * reader can't open (gone, or not theirs) just leaves the page showing.
 *
 * `useItem` is the item's detail query hook; it's only asked for an id
 * that isn't already on screen.
 */
export const useLinkedDrawer = <T extends { id: string }>(
  name: string,
  useItem: (id: string | null) => { data?: T; isError: boolean },
  drawer: (item: T, close: () => void) => Omit<DrawerConfig, "onClose">,
) => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const [param, setParam, clearParam] = useUrlParam(name);
  const shown = useRef<string | null>(null);

  const wanted = param && shown.current !== param ? param : null;
  const linked = useItem(wanted);

  const drawerRef = useRef(drawer);
  drawerRef.current = drawer;

  const show = useCallback(
    (item: T) => {
      shown.current = item.id;
      const path = window.location.pathname;
      openDrawer({
        ...drawerRef.current(item, closeDrawer),
        onClose: () => {
          // Closed because the URL moved on (Back, another page): leave it.
          if (shown.current !== item.id) return;
          shown.current = null;
          if (window.location.pathname === path) clearParam();
        },
      });
    },
    [openDrawer, closeDrawer, clearParam],
  );

  /** Opens an item the page already has, such as a clicked row. */
  const open = useCallback(
    (item: T) => {
      setParam(item.id);
      show(item);
    },
    [setParam, show],
  );

  // A link names an item: open it once it loads.
  useEffect(() => {
    if (wanted && linked.data?.id === wanted) show(linked.data);
  }, [wanted, linked.data, show]);

  useEffect(() => {
    if (wanted && linked.isError) setParam(null, { replace: true });
  }, [wanted, linked.isError, setParam]);

  // Back or Forward moved off the item on screen: close it.
  useEffect(() => {
    if (param === undefined || !shown.current || shown.current === param)
      return;
    shown.current = null;
    closeDrawer();
  }, [param, closeDrawer]);

  return { open };
};
