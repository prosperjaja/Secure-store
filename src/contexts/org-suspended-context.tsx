"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "./auth-context";
import { financierRoutes } from "../api";
import { ORG_SUSPENDED_EVENT } from "../lib/axios-config";
import { notifyError, notifyInfo, notifySuccess } from "../lib/notifications";
import { UserRole } from "../types/auth";

type OrgSuspendedContextType = {
  /** The signed-in bank is suspended. */
  suspended: boolean;
  /** The bank's name, for the banner. */
  bankName: string | null;
  /** Ask the backend again, e.g. after the administrator restores access. */
  checkAgain: () => Promise<void>;
  checking: boolean;
};

const OrgSuspendedContext = createContext<OrgSuspendedContextType>({
  suspended: false,
  bankName: null,
  checkAgain: async () => undefined,
  checking: false,
});

export const FINANCIER_ME_KEY = ["financier", "me"] as const;

/**
 * Whether the signed-in bank is suspended (batch 2C, decision D-3). A
 * suspended bank can still read everything, reject pledges and decide
 * release requests; accepting pledges, onboarding or offboarding warehouses
 * and changing settings answer FINANCIER_ORG_SUSPENDED. So the app shows a
 * banner and disables those actions, rather than locking every page.
 *
 * The status comes from `GET /financier/me`, which answers even while
 * suspended. A refused action (ORG_SUSPENDED_EVENT) means our copy is stale,
 * so it reads it again.
 */
export function OrgSuspendedProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isBank = user?.role === UserRole.FINANCIER;

  const me = useQuery({
    queryKey: FINANCIER_ME_KEY,
    queryFn: async () => (await financierRoutes.me()).data.responseData,
    enabled: isBank,
    staleTime: 60_000,
    retry: false,
  });
  const { refetch } = me;

  // Set by a refusal, in case `/financier/me` can't be read.
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    const onSuspended = () => {
      setRefused(true);
      void refetch();
    };
    window.addEventListener(ORG_SUSPENDED_EVENT, onSuspended);
    return () => window.removeEventListener(ORG_SUSPENDED_EVENT, onSuspended);
  }, [refetch]);

  // Another account or persona starts clean.
  useEffect(() => {
    setRefused(false);
  }, [user?.id, user?.role]);

  const status = me.data?.financierOrg?.status;
  const suspended = isBank && (status ? status === "SUSPENDED" : refused);

  const [checking, setChecking] = useState(false);
  const checkAgain = useCallback(async () => {
    setChecking(true);
    try {
      const data = (await financierRoutes.me()).data.responseData;
      queryClient.setQueryData(FINANCIER_ME_KEY, data);
      if (data?.financierOrg?.status === "SUSPENDED") {
        notifyInfo(
          "Your organisation is still suspended. Contact the platform administrator.",
          "Still suspended"
        );
        return;
      }
      setRefused(false);
      void queryClient.invalidateQueries();
      notifySuccess("Your organisation's access is restored.", "Access restored");
    } catch (err) {
      notifyError(err, "Couldn't check your organisation");
    } finally {
      setChecking(false);
    }
  }, [queryClient]);

  return (
    <OrgSuspendedContext.Provider
      value={{
        suspended,
        bankName: me.data?.financierOrg?.name ?? null,
        checkAgain,
        checking,
      }}
    >
      {children}
    </OrgSuspendedContext.Provider>
  );
}

export const useOrgSuspended = () => useContext(OrgSuspendedContext);

/** Tooltip for an action a suspended bank can't take. */
export const SUSPENDED_ACTION_HINT =
  "Paused while your organisation is suspended.";
