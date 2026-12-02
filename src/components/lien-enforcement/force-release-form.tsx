"use client";

import { useState } from "react";
import clsx from "clsx";
import { useQueryClient } from "@tanstack/react-query";
import { TextInput, Textarea } from "@mantine/core";
import { Lock1 } from "iconsax-reactjs";

import { API_ERR } from "@/src/api/types/common";
import { useForceReleaseLien } from "@/src/hooks/admin-financiers/use-force-release";
import { OVERVIEW_KEY } from "@/src/hooks/admin-global/use-platform";
import { ADMIN_LIENS_KEY } from "@/src/hooks/admin-liens/use-admin-liens";
import { errorCode } from "@/src/lib/notifications";
import { fieldClasses, textareaClasses } from "../shared/collateral-ui";
import {
  DocumentUploadField,
  UploadedDoc,
} from "../shared/document-upload-field";
import { Button } from "../ui/mantine/button";
import { Card } from "../ui/page";
import { gray, semantic } from "../ui/tokens";
import { Step } from "./parts";

const CONFIRM_PHRASE = "FORCE RELEASE";
const MIN_RULING = 10;
/** The backend's limit for the ruling. */
const MAX_RULING = 2000;

type Props = {
  lienId: string;
  /** What's still under lien, e.g. "50 MT". */
  held: string;
  bankName: string;
};

/**
 * The court-order override for the lien on screen: record the ruling,
 * attach the signed order, then type the phrase to unlock the action. The
 * lien is already chosen, so the flow starts at the ruling.
 */
export const ForceReleaseForm = ({ lienId, held, bankName }: Props) => {
  const queryClient = useQueryClient();
  const forceRelease = useForceReleaseLien();

  const [reason, setReason] = useState("");
  const [courtOrder, setCourtOrder] = useState<UploadedDoc | null>(null);
  const [confirm, setConfirm] = useState("");

  const ruling = reason.trim();
  const hasReason = ruling.length >= MIN_RULING;
  const hasDoc = Boolean(courtOrder);
  const ready = hasReason && hasDoc;
  const confirmed = confirm.trim().toUpperCase() === CONFIRM_PHRASE;
  const busy = forceRelease.isPending;

  const reset = () => {
    setReason("");
    setCourtOrder(null);
    setConfirm("");
  };

  const submit = () => {
    if (!ready || !confirmed || !courtOrder || busy) return;
    forceRelease.mutate(
      { lienId, reason: ruling, courtOrderDocUrl: courtOrder.url },
      {
        onSuccess: () => {
          reset();
          // The hook refreshes the bank's and the client's views; this page
          // reads the lien search, the platform totals and the audit feed.
          queryClient.invalidateQueries({ queryKey: ADMIN_LIENS_KEY });
          queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY });
          queryClient.invalidateQueries({ queryKey: ["admin", "activity"] });
        },
        onError: (error) => {
          // The stored order couldn't be used: ask for it again.
          const code = errorCode(error);
          if (
            code === API_ERR.FILE_NOT_ACCEPTED ||
            code === API_ERR.FILE_NOT_FOUND
          ) {
            setCourtOrder(null);
            setConfirm("");
          }
        },
      },
    );
  };

  return (
    <Card
      title="Force release"
      description={`Only under a court order. This releases the ${held} still under lien without ${bankName}'s approval.`}
      bodyClassName="p-5 sm:p-6"
    >
      <Step
        index={1}
        title="Record the ruling"
        hint="Court, case number and what was ordered. This text is kept on the permanent audit record."
        done={hasReason}
      >
        <Textarea
          label="Ruling"
          placeholder="e.g. Federal High Court, Lagos, Suit FHC/L/CS/441/2026. Court ordered release of 40 MT maize held under lien to the depositor."
          minRows={3}
          autosize
          maxLength={MAX_RULING}
          value={reason}
          onChange={(e) => setReason(e.currentTarget.value)}
          disabled={busy}
          classNames={textareaClasses}
        />
        <span className="text-xs text-gray-500 tabular-nums">
          {ruling.length < MIN_RULING
            ? "At least 10 characters. Give enough detail for an auditor reading this in a year."
            : `${ruling.length.toLocaleString()} of ${MAX_RULING.toLocaleString()} characters`}
        </span>
      </Step>

      <Step
        index={2}
        title="Attach the court order"
        hint="The signed order itself. It's stored with the audit record."
        done={hasDoc}
      >
        <DocumentUploadField
          kind="COURT_ORDER"
          label="Court order document"
          value={courtOrder}
          onChange={setCourtOrder}
          disabled={busy}
        />
      </Step>

      {/* Final confirmation */}
      <section className="flex gap-4">
        <div className="flex shrink-0 flex-col items-center">
          <span
            className={clsx(
              "inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors",
              confirmed ? "bg-danger-50" : "border border-gray-200 bg-white",
            )}
          >
            <Lock1
              size={14}
              color={confirmed ? semantic.danger[700] : gray[500]}
            />
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-sm font-semibold text-gray-900">
              Confirm the override
            </h3>
            <p className="text-sm text-gray-500">
              Type{" "}
              <span className="font-mono font-semibold text-danger-700">
                {CONFIRM_PHRASE}
              </span>{" "}
              to unlock the action.
            </p>
          </div>
          <TextInput
            aria-label="Confirmation phrase"
            placeholder={CONFIRM_PHRASE}
            value={confirm}
            onChange={(e) => setConfirm(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
            disabled={!ready || busy}
            description={
              ready ? undefined : "Record the ruling and attach the order first."
            }
            classNames={{
              ...fieldClasses,
              input: `${fieldClasses.input} font-mono`,
            }}
          />

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <Button
              variant="default"
              onClick={reset}
              disabled={busy || (!reason && !courtOrder && !confirm)}
            >
              Clear
            </Button>
            <Button
              variant="danger"
              onClick={submit}
              disabled={!ready || !confirmed}
              loading={busy}
            >
              Force release lien
            </Button>
          </div>
        </div>
      </section>
    </Card>
  );
};
