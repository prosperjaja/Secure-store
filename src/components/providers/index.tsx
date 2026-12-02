"use client";

import { MantineProvider } from "@mantine/core";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import DrawerProvider from "./drawer-provider";
import RouteProgress from "./route-progress";
import { IdleSignOutGate } from "./idle-sign-out";
import React from "react";
import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { ModalsProvider } from "@mantine/modals";
import { Toaster } from "sonner";
import { theme } from "../ui/theme";
import { AuthProvider } from "../../contexts/auth-context";
import { AuthSessionSync } from "../../contexts/auth-session-sync";
import { OrgSuspendedProvider } from "../../contexts/org-suspended-context";
import { isStaleRecordError } from "../../lib/conflicts";
import { shouldRetryQuery } from "../../lib/query-retry";

// Date fields read typed dates with their own format (e.g. DD/MM/YYYY);
// without this, dayjs reads "01/10/2026" as 10 January.
dayjs.extend(customParseFormat);

export const Providers = ({ children }: { children: React.ReactNode }) => {
  const [queryClient] = React.useState(() => {
    const client: QueryClient = new QueryClient({
      // A request that lost a race to someone else's change (phase-1 409s)
      // leaves every screen showing the old state: refetch what's on
      // screen. Mutations are never retried (TanStack's default).
      mutationCache: new MutationCache({
        onError: (error) => {
          if (isStaleRecordError(error)) void client.invalidateQueries();
        },
      }),
      // Retry only what a retry can fix; data is fresh for 30 s; queues
      // catch up when someone comes back to the tab (R-28).
      defaultOptions: {
        queries: {
          retry: shouldRetryQuery,
          staleTime: 30_000,
          refetchOnWindowFocus: true,
        },
      },
    });
    return client;
  });

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OrgSuspendedProvider>
          <AuthSessionSync />
          <MantineProvider theme={theme}>
            <ModalsProvider>
              <DrawerProvider>
                <RouteProgress />
                {/* Signs an idle session out, after a minute's warning (R-26). */}
                <IdleSignOutGate />
                {/*
                  BrandedToast owns its entire chrome — sonner's default
                  theme (dark / light) would render a card behind ours and
                  bleed at the corners. Force a transparent wrapper and
                  strip the default styles so only the branded card paints.
                */}
                <Toaster
                  visibleToasts={6}
                  position="top-right"
                  offset={20}
                  toastOptions={{
                    unstyled: true,
                    classNames: {
                      toast: "bg-transparent shadow-none p-0 border-0",
                    },
                  }}
                />
                {children}
              </DrawerProvider>
            </ModalsProvider>
          </MantineProvider>
        </OrgSuspendedProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};
