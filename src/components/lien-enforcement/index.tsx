"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminLienItem } from "@/src/api/types/admin-liens";
import { LienSearch } from "./lien-search";
import { LienWorkspace } from "./lien-workspace";
import { LienFilters, NO_LIEN_FILTERS } from "./parts";

/** `?lien=<id>` names the open lien, so the browser's back button returns
 *  to the list and a lien can be linked to. */
const LIEN_PARAM = "lien";

const lienInUrl = () =>
  new URLSearchParams(window.location.search).get(LIEN_PARAM);

const setLienInUrl = (id: string | null) => {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set(LIEN_PARAM, id);
  else url.searchParams.delete(LIEN_PARAM);
  window.history.pushState(null, "", url);
};

/**
 * Global admin › Lien enforcement. Search liens across every organisation,
 * open one, and force-release it when a court has ordered it and the bank
 * won't act: the exceptional, fully audited override, never day-to-day
 * operations.
 */
export const LienEnforcement = () => {
  const [filters, setFilters] = useState<LienFilters>(NO_LIEN_FILTERS);
  /** `undefined` until the URL has been read (it isn't there on the server). */
  const [openId, setOpenId] = useState<string | null | undefined>(undefined);
  const [summary, setSummary] = useState<AdminLienItem | null>(null);

  // `window.location` rather than `useSearchParams`, so the route page
  // needs no Suspense boundary.
  useEffect(() => {
    const sync = () => setOpenId(lienInUrl());
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const changeFilters = useCallback(
    (next: Partial<LienFilters>) =>
      setFilters((prev) => ({
        ...prev,
        ...next,
        page: next.page ?? 1,
      })),
    [],
  );

  const open = (lien: AdminLienItem) => {
    setSummary(lien);
    setOpenId(lien.id);
    setLienInUrl(lien.id);
  };

  const backToList = () => {
    setOpenId(null);
    setLienInUrl(null);
  };

  // One frame, so a linked lien doesn't flash the list first.
  if (openId === undefined) return null;

  return openId ? (
    <LienWorkspace lienId={openId} summary={summary} onBack={backToList} />
  ) : (
    <LienSearch
      filters={filters}
      onFiltersChange={changeFilters}
      onOpen={open}
    />
  );
};
