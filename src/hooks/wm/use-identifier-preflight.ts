"use client";

import { useEffect, useRef, useState } from "react";
import { AxiosError } from "axios";

import { wmRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { WmClientLookupResponse } from "../../api/types/wm";
import { notifyInfo } from "../../lib/notifications";

export type IdentifierKind = "NIN" | "BVN";

export interface IdentifierPreflight {
  loading: boolean;
  /** The 11-digit value that was (or is being) looked up. */
  identifier: string;
  kind: IdentifierKind;
  /** null while loading, or when the lookup failed / found nobody. */
  result: WmClientLookupResponse | null;
}

const DEBOUNCE_MS = 500;
const COMPLETE_LEN = 11;

/**
 * Pre-flight duplicate check for the Add Client form. As the WM finishes
 * typing a NIN or BVN we hit POST /manager/clients/lookup so they learn
 * *before* filling the whole form whether the person already exists — in
 * their own scope (block) or elsewhere in the tenant (offer attach).
 *
 * Best-effort by design: any error resolves to "no result" so a flaky
 * lookup never blocks onboarding — the submit-time 409 is the real
 * correctness backstop. Its limit (10 a minute, 429 `RATE_LIMITED`)
 * surfaces a soft toast.
 *
 * When both NIN and BVN are complete we check NIN; the person is matched by
 * either column server-side, and the 409 backstop catches the rare
 * only-the-other-ID-on-file case.
 */
export const useIdentifierPreflight = (
  nin: string | undefined,
  bvn: string | undefined,
  warehouseId: string | undefined,
  enabled: boolean,
): IdentifierPreflight | null => {
  const ninComplete = (nin ?? "").length === COMPLETE_LEN;
  const bvnComplete = (bvn ?? "").length === COMPLETE_LEN;
  const identifier = ninComplete
    ? (nin as string)
    : bvnComplete
      ? (bvn as string)
      : "";
  const kind: IdentifierKind = ninComplete ? "NIN" : "BVN";
  // A desk session's lookup defaults to the desk's warehouse (AUTH-03).
  const deskSession = Boolean(useAuth().user?.warehouseId);
  const lookupWarehouseId = deskSession ? undefined : warehouseId;

  const [state, setState] = useState<IdentifierPreflight | null>(null);
  const reqId = useRef(0);

  useEffect(() => {
    if (!enabled || !identifier) {
      setState(null);
      return;
    }

    const current = ++reqId.current;
    setState({ loading: true, identifier, kind, result: null });

    const timer = setTimeout(async () => {
      try {
        const { data } = await wmRoutes.lookupClient(
          identifier,
          lookupWarehouseId
        );
        if (reqId.current !== current) return;
        setState({
          loading: false,
          identifier,
          kind,
          result: data.responseData,
        });
      } catch (err) {
        if (reqId.current !== current) return;
        const status =
          err instanceof AxiosError ? err.response?.status : undefined;
        if (status === 429) {
          notifyInfo(
            "Too many checks in the last minute — please wait a moment.",
          );
        }
        // Any failure resolves to "no result" — never block on a flaky
        // lookup; the submit-time 409 is the correctness backstop.
        setState({ loading: false, identifier, kind, result: null });
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [enabled, identifier, kind, lookupWarehouseId]);

  return state;
};
