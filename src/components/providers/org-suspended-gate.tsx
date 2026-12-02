"use client";

import { ReactNode } from "react";
import { Tooltip } from "@mantine/core";
import { PauseCircle } from "iconsax-reactjs";

import {
  SUSPENDED_ACTION_HINT,
  useOrgSuspended,
} from "../../contexts/org-suspended-context";
import { Button } from "../ui/mantine/button";
import { semantic } from "../ui/tokens";

/**
 * Shown across the app while the signed-in bank is suspended. It can still
 * work through what it has (liens, pledges, release requests), so this
 * explains what's paused instead of hiding the pages (batch 2C, D-3).
 */
export const OrgSuspendedBanner = () => {
  const { suspended, bankName, checkAgain, checking } = useOrgSuspended();
  if (!suspended) return null;

  return (
    <div
      role="status"
      className="shrink-0 border-b border-warning-200 bg-warning-50 px-3 py-3 sm:px-5 xl:px-6"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <PauseCircle
            size={18}
            color={semantic.warning[700]}
            variant="Bold"
            className="mt-px shrink-0"
          />
          <p className="min-w-0 text-sm text-warning-800">
            <span className="font-semibold text-warning-900">
              {bankName ? `${bankName} is suspended.` : "Your organisation is suspended."}
            </span>{" "}
            You can still review everything, reject pledges and decide release
            requests. Accepting pledges, onboarding or offboarding warehouses
            and changing settings are paused until the platform administrator
            restores access.
          </p>
        </div>
        <Button
          variant="default"
          size="xs"
          onClick={() => void checkAgain()}
          loading={checking}
          className="ml-7 sm:ml-0"
        >
          Check again
        </Button>
      </div>
    </div>
  );
};

/**
 * Wraps an action a suspended bank can't take, which the caller disables
 * while `paused`, and says why on hover (disabled buttons get no events).
 */
export const PausedWhileSuspended = ({
  paused,
  children,
}: {
  paused: boolean;
  children: ReactNode;
}) =>
  paused ? (
    <Tooltip label={SUSPENDED_ACTION_HINT} withArrow>
      <span className="inline-flex">{children}</span>
    </Tooltip>
  ) : (
    <>{children}</>
  );
