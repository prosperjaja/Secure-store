"use client";

import { MantineProvider } from "@mantine/core";
import DrawerProvider from "./drawer-provider";
import RouteProgress from "./route-progress";
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ModalsProvider } from "@mantine/modals";
import { Toaster } from "sonner";
import { theme } from "../ui/theme";
import { AuthProvider } from "../../contexts/auth-context";
import { AuthSessionSync } from "../../contexts/auth-session-sync";

export const Providers = ({ children }: { children: React.ReactNode }) => {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 0,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AuthSessionSync />
        <MantineProvider theme={theme}>
          <ModalsProvider>
            <DrawerProvider>
              <RouteProgress />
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
      </AuthProvider>
    </QueryClientProvider>
  );
};
