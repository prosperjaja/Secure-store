"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button as MantineButton } from "@mantine/core";
import { Danger, Home2, Refresh } from "iconsax-reactjs";

import { ErrorScreen } from "@/src/components/shared/error-screen";
import { Button } from "@/src/components/ui/mantine/button";
import { gray, semantic } from "@/src/components/ui/tokens";
import { recentErrorReference } from "@/src/lib/error-reference";

/**
 * A page that broke while rendering, inside the app shell: the sidebar and
 * header stay, so the reader can carry on elsewhere (R-35).
 */
export default function ApplicationError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  const onDashboard = pathname === "/dashboard";
  const reference = error.digest ?? recentErrorReference();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorScreen
      tone="danger"
      icon={<Danger size={22} color={semantic.danger[700]} variant="Bulk" />}
      title="This page ran into a problem"
      description="Nothing you've saved is affected. Try again, and if it keeps happening, let support know."
      reference={reference}
      actions={
        <>
          {onDashboard ? (
            <Button
              variant="default"
              onClick={() => window.location.reload()}
            >
              Reload the page
            </Button>
          ) : (
            <MantineButton
              component={Link}
              href="/dashboard"
              variant="default"
              leftSection={<Home2 size={16} color={gray[600]} />}
            >
              Back to dashboard
            </MantineButton>
          )}
          <Button
            variant="primary"
            onClick={reset}
            leftSection={<Refresh size={16} color="#fff" />}
          >
            Try again
          </Button>
        </>
      }
    />
  );
}
