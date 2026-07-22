"use client";

import { useState } from "react";
import { TextInput, Textarea } from "@mantine/core";
import { Judge, ShieldTick } from "iconsax-reactjs";

import { useForceReleaseLien } from "@/src/hooks/admin-financiers/use-force-release";
import {
  ActionButton,
  PageHeader,
  fieldClasses,
  textareaClasses,
} from "../shared/collateral-ui";
import {
  DocumentUploadField,
  UploadedDoc,
} from "../shared/document-upload-field";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Global-admin court-order path: force-release a lien when a court has ruled
 * against the financier and the normal approval flow can't be used. This is
 * the exceptional, fully audited override — not day-to-day operations.
 */
export const LienEnforcement = () => {
  const forceRelease = useForceReleaseLien();

  const [lienId, setLienId] = useState("");
  const [reason, setReason] = useState("");
  const [courtOrder, setCourtOrder] = useState<UploadedDoc | null>(null);

  const validId = UUID_RE.test(lienId.trim());
  const canSubmit = validId && reason.trim().length > 0 && Boolean(courtOrder);

  const submit = () => {
    if (!canSubmit || !courtOrder) return;
    forceRelease.mutate(
      {
        lienId: lienId.trim(),
        reason: reason.trim(),
        courtOrderDocUrl: courtOrder.url,
      },
      {
        onSuccess: () => {
          setLienId("");
          setReason("");
          setCourtOrder(null);
        },
      },
    );
  };

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      <PageHeader
        eyebrow="Exceptional powers"
        title="Lien Enforcement"
        subtitle="Court-order override — force-release a lien when a court has ruled the commodities must be released. Every action is permanently audited."
        icon={<Judge size={20} color="#fff" variant="Bold" />}
      />

      <div className="max-w-xl bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-6 flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-xl ring-1 ring-[#FEDF89]/60 bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)] p-3.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#FEDF89] flex-shrink-0">
            <ShieldTick size={16} color="#B54708" variant="Bold" />
          </span>
          <p className="text-sm text-[#B54708] leading-relaxed">
            This bypasses the financier&apos;s approval. Use only with a valid
            court order — the financier and client are both notified.
          </p>
        </div>

        <TextInput
          label="Lien ID"
          withAsterisk
          placeholder="UUID of the lien to release"
          value={lienId}
          onChange={(e) => setLienId(e.currentTarget.value)}
          error={
            lienId.trim() && !validId ? "Enter a valid lien UUID" : undefined
          }
          classNames={{
            ...fieldClasses,
            input: `${fieldClasses.input} font-mono`,
          }}
        />

        <Textarea
          label="Reason"
          withAsterisk
          placeholder="Court, case number, ruling summary…"
          minRows={3}
          value={reason}
          onChange={(e) => setReason(e.currentTarget.value)}
          classNames={textareaClasses}
        />

        <DocumentUploadField
          kind="COURT_ORDER"
          label="Court order document"
          value={courtOrder}
          onChange={setCourtOrder}
          disabled={forceRelease.isPending}
        />

        <div className="flex items-center justify-end pt-1">
          <ActionButton
            variant="dangerSolid"
            onClick={submit}
            disabled={!canSubmit || forceRelease.isPending}
          >
            {forceRelease.isPending ? "Releasing…" : "Force Release Lien"}
          </ActionButton>
        </div>
      </div>
    </div>
  );
};
