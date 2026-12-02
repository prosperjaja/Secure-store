"use client";

import Link from "next/link";
import { Button as MantineButton } from "@mantine/core";
import { ArrowLeft, Home2, Login, SearchStatus } from "iconsax-reactjs";

import { useAuth } from "../../contexts/auth-context";
import { Button } from "../ui/mantine/button";
import { brand, gray } from "../ui/tokens";
import { ErrorScreen } from "./error-screen";
import { AllBlueLogo } from "./icons";

/** An address that matches no page: signed in, back to work; signed out,
 *  to sign-in or the home page. */
export const NotFoundScreen = () => {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-gradient-to-b from-white via-brand-25 to-white">
      <header className="px-4 py-6 sm:px-8">
        <Link href="/" aria-label="SecureStore home" className="inline-flex">
          <AllBlueLogo width="104" height="52" className="-my-1" />
        </Link>
      </header>
      <ErrorScreen
        code="404"
        icon={<SearchStatus size={22} color={brand[700]} variant="Bulk" />}
        title="We couldn't find that page"
        description="The link may be out of date, or the page may have moved. Check the address, or carry on from somewhere you know."
        actions={
          // Nothing until we know who's reading, so the buttons don't swap.
          isLoading ? null : isAuthenticated ? (
            <>
              <Button
                variant="default"
                onClick={() => window.history.back()}
                leftSection={<ArrowLeft size={16} color={gray[600]} />}
              >
                Go back
              </Button>
              <MantineButton
                component={Link}
                href="/dashboard"
                variant="primary"
                leftSection={<Home2 size={16} color="#fff" />}
              >
                Go to your dashboard
              </MantineButton>
            </>
          ) : (
            <>
              <MantineButton component={Link} href="/" variant="default">
                SecureStore home
              </MantineButton>
              <MantineButton
                component={Link}
                href="/sign-in"
                variant="primary"
                leftSection={<Login size={16} color="#fff" />}
              >
                Sign in
              </MantineButton>
            </>
          )
        }
      />
    </div>
  );
};
