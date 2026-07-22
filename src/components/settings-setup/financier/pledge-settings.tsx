"use client";

import { useEffect, useState } from "react";
import { NumberInput, Skeleton, Switch } from "@mantine/core";
import { Timer1 } from "iconsax-reactjs";

import {
  useFinancierSettings,
  useUpdateFinancierSettings,
} from "../../../hooks/financier/use-financier-settings";
import { ActionButton, fieldClasses } from "../../shared/collateral-ui";

const PLATFORM_DEFAULT_DAYS = 7;

/**
 * Per-financier pledge expiry window (decision Q1). Pledges that aren't
 * decided within this window auto-expire and the volume returns to the
 * client. Changes apply to new pledges only.
 */
export const PledgeSettings = () => {
  const settings = useFinancierSettings();
  const update = useUpdateFinancierSettings();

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
      <div className="flex flex-col gap-3 max-w-xl">
        <Skeleton height={22} width={220} radius="xl" />
        <Skeleton height={13} width={340} radius="xl" />
        <Skeleton height={110} radius="lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 max-w-xl">
      <div className="flex items-start gap-3">
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F4F3FF] border border-[#E0DDFF] flex-shrink-0">
          <Timer1 size={18} color="#5925DC" variant="Bold" />
        </span>
        <div>
          <h3 className="text-base font-semibold text-[#101828]">
            Pledge expiry window
          </h3>
          <p className="text-sm text-[#667085] mt-0.5 leading-relaxed">
            How long an incoming pledge waits for your decision before it
            auto-expires and the volume returns to the client. Applies to
            pledges created after you save.
          </p>
        </div>
      </div>

      {settings.isError ? (
        <div className="rounded-xl border border-gray-100 bg-[#F9FAFB] p-4 text-sm text-[#667085]">
          Couldn&apos;t load your current setting.{" "}
          <button
            onClick={() => settings.refetch()}
            className="text-[#5925DC] font-semibold hover:underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-2xl ring-1 ring-gray-100 bg-[radial-gradient(120%_120%_at_100%_0%,#FBFAFF_0%,#FFFFFF_60%)] p-4 flex flex-col gap-4">
            <Switch
              label={`Use the platform default (${PLATFORM_DEFAULT_DAYS} days)`}
              checked={useDefault}
              onChange={(e) => setUseDefault(e.currentTarget.checked)}
              color="violet"
              classNames={{
                label: "!text-sm !font-medium !text-[#344054]",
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
            <ActionButton
              variant="primary"
              onClick={save}
              disabled={!dirty || update.isPending}
            >
              {update.isPending ? "Saving…" : "Save changes"}
            </ActionButton>
          </div>
        </>
      )}
    </div>
  );
};
