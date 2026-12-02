"use client";

import { useEffect, useState } from "react";
import { NumberInput, Skeleton, Switch } from "@mantine/core";

import {
  useFinancierSettings,
  useUpdateFinancierSettings,
} from "../../../hooks/financier/use-financier-settings";
import { fieldClasses } from "../../shared/collateral-ui";
import { Button } from "../../ui/mantine/button";
import { PausedWhileSuspended } from "../../providers/org-suspended-gate";
import { useOrgSuspended } from "../../../contexts/org-suspended-context";

const PLATFORM_DEFAULT_DAYS = 7;

/**
 * Per-financier pledge expiry window (decision Q1). Pledges that aren't
 * decided within this window auto-expire and the volume returns to the
 * client. Changes apply to new pledges only.
 */
export const PledgeSettings = () => {
  const settings = useFinancierSettings();
  const update = useUpdateFinancierSettings();
  // A suspended bank can read its settings but not change them (2C, D-3).
  const { suspended } = useOrgSuspended();

  const [useDefault, setUseDefault] = useState(true);
  const [days, setDays] = useState<number>(PLATFORM_DEFAULT_DAYS);

  useEffect(() => {
    if (!settings.data) return;
    setUseDefault(settings.data.isDefault);
    setDays(settings.data.pledgeTtlDays ?? PLATFORM_DEFAULT_DAYS);
  }, [settings.data]);

  const dirty = settings.data
    ? useDefault !== settings.data.isDefault ||
      (!useDefault &&
        days !== (settings.data.pledgeTtlDays ?? PLATFORM_DEFAULT_DAYS))
    : false;

  const save = () => update.mutate({ pledgeTtlDays: useDefault ? null : days });

  if (settings.isLoading) {
    return (
      <div className="flex max-w-xl flex-col gap-3">
        <Skeleton height={20} width={220} radius="xl" />
        <Skeleton height={13} width={340} radius="xl" />
        <Skeleton height={110} radius="lg" />
      </div>
    );
  }

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold text-gray-900">
          Pledge expiry window
        </h3>
        <p className="text-sm text-gray-500">
          How long an incoming pledge waits for your decision before it
          auto-expires and the volume returns to the client. Applies to
          pledges created after you save.
        </p>
      </div>

      {settings.isError ? (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
          Couldn&apos;t load your current setting.{" "}
          <button
            type="button"
            onClick={() => settings.refetch()}
            className="font-medium text-brand-700 hover:underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4 rounded-lg bg-gray-50 p-4">
            <Switch
              label={`Use the platform default (${PLATFORM_DEFAULT_DAYS} days)`}
              checked={useDefault}
              onChange={(e) => setUseDefault(e.currentTarget.checked)}
              color="brand"
              classNames={{
                label: "!text-sm !font-medium !text-gray-700",
              }}
            />
            {!useDefault && (
              <NumberInput
                label="Custom window (days)"
                description="Between 1 and 90 days"
                min={1}
                max={90}
                w={220}
                value={days}
                onChange={(v) =>
                  setDays(typeof v === "number" ? v : PLATFORM_DEFAULT_DAYS)
                }
                classNames={fieldClasses}
              />
            )}
          </div>

          <div>
            <PausedWhileSuspended paused={suspended}>
              <Button
                variant="primary"
                onClick={save}
                disabled={!dirty || suspended}
                loading={update.isPending}
              >
                Save changes
              </Button>
            </PausedWhileSuspended>
          </div>
        </>
      )}
    </div>
  );
};
