"use client";

import { useState } from "react";
import { TextInput, Textarea } from "@mantine/core";
import {
  Danger,
  DocumentText,
  Judge,
  Lock1,
  ShieldTick,
  TickCircle,
} from "iconsax-reactjs";
import clsx from "clsx";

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

const CONFIRM_PHRASE = "FORCE RELEASE";

/** Numbered step wrapper — turns green once its requirement is satisfied. */
const Step = ({
  index,
  title,
  hint,
  done,
  children,
}: {
  index: number;
  title: string;
  hint: string;
  done: boolean;
  children: React.ReactNode;
}) => (
  <section className="relative flex gap-4">
    {/* Rail */}
    <div className="flex flex-col items-center flex-shrink-0">
      <span
        className={clsx(
          "inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold transition-colors",
          done
            ? "bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#ABEFC6]"
            : "bg-white text-[#667085] ring-1 ring-inset ring-[#E4E7EC]",
        )}
      >
        {done ? <TickCircle size={16} color="#067647" variant="Bold" /> : index}
      </span>
      <span className="w-px flex-1 my-1.5 bg-gray-100" />
    </div>

    <div className="flex flex-col gap-3 pb-6 min-w-0 flex-1">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold text-[#101828]">{title}</h3>
        <p className="text-xs text-[#667085]">{hint}</p>
      </div>
      {children}
    </div>
  </section>
);

/**
 * Global-admin court-order path: force-release a lien when a court has ruled
 * against the financier and the normal approval flow can't be used. This is
 * the exceptional, fully audited override — not day-to-day operations, so
 * the page is deliberately staged and ends on a typed confirmation.
 */
export const LienEnforcement = () => {
  const forceRelease = useForceReleaseLien();

  const [lienId, setLienId] = useState("");
  const [reason, setReason] = useState("");
  const [courtOrder, setCourtOrder] = useState<UploadedDoc | null>(null);
  const [confirm, setConfirm] = useState("");

  const validId = UUID_RE.test(lienId.trim());
  const hasReason = reason.trim().length >= 10;
  const hasDoc = Boolean(courtOrder);
  const confirmed = confirm.trim().toUpperCase() === CONFIRM_PHRASE;
  const canSubmit = validId && hasReason && hasDoc && confirmed;

  const reset = () => {
    setLienId("");
    setReason("");
    setCourtOrder(null);
    setConfirm("");
  };

  const submit = () => {
    if (!canSubmit || !courtOrder) return;
    forceRelease.mutate(
      {
        lienId: lienId.trim(),
        reason: reason.trim(),
        courtOrderDocUrl: courtOrder.url,
      },
      { onSuccess: reset },
    );
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-auto">
      <div className="relative z-10 flex flex-col gap-5 p-6">
        <PageHeader
          eyebrow="Exceptional powers"
          title="Lien Enforcement"
          subtitle="Court-order override — release collateral when a court has ruled it must be released and the financier will not act. Permanently audited."
          icon={<Judge size={20} color="#fff" variant="Bold" />}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {/* Form */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-5">
            <Step
              index={1}
              title="Identify the lien"
              hint="Paste the lien's ID — find it on the financier's lien portfolio or the client's receipt."
              done={validId}
            >
              <TextInput
                placeholder="00000000-0000-0000-0000-000000000000"
                value={lienId}
                onChange={(e) => setLienId(e.currentTarget.value)}
                error={
                  lienId.trim() && !validId
                    ? "That isn't a valid lien ID"
                    : undefined
                }
                classNames={{
                  ...fieldClasses,
                  input: `${fieldClasses.input} font-mono tracking-tight`,
                }}
              />
            </Step>

            <Step
              index={2}
              title="Record the ruling"
              hint="Court, case number and what was ordered. This text is kept on the permanent audit record."
              done={hasReason}
            >
              <Textarea
                placeholder="e.g. Federal High Court, Lagos — Suit FHC/L/CS/441/2026. Court ordered release of 40 MT maize held under lien to the depositor."
                minRows={3}
                value={reason}
                onChange={(e) => setReason(e.currentTarget.value)}
                classNames={textareaClasses}
              />
              <span className="text-[11px] text-[#98A2B3]">
                {reason.trim().length < 10
                  ? "Give enough detail for an auditor reading this in a year."
                  : `${reason.trim().length} characters`}
              </span>
            </Step>

            <Step
              index={3}
              title="Attach the court order"
              hint="The signed order itself. Stored against the audit entry."
              done={hasDoc}
            >
              <DocumentUploadField
                kind="COURT_ORDER"
                label="Court order document"
                value={courtOrder}
                onChange={setCourtOrder}
                disabled={forceRelease.isPending}
              />
            </Step>

            {/* Final confirmation */}
            <section className="flex gap-4">
              <div className="flex flex-col items-center flex-shrink-0">
                <span
                  className={clsx(
                    "inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors",
                    confirmed
                      ? "bg-[#FEF3F2] ring-1 ring-inset ring-[#FDA29B]"
                      : "bg-white ring-1 ring-inset ring-[#E4E7EC]",
                  )}
                >
                  <Lock1
                    size={15}
                    color={confirmed ? "#D92D20" : "#667085"}
                    variant="Bold"
                  />
                </span>
              </div>

              <div className="flex flex-col gap-3 min-w-0 flex-1">
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-sm font-semibold text-[#101828]">
                    Confirm the override
                  </h3>
                  <p className="text-xs text-[#667085]">
                    Type{" "}
                    <span className="font-mono font-semibold text-[#B42318]">
                      {CONFIRM_PHRASE}
                    </span>{" "}
                    to unlock the action.
                  </p>
                </div>
                <TextInput
                  placeholder={CONFIRM_PHRASE}
                  value={confirm}
                  onChange={(e) => setConfirm(e.currentTarget.value)}
                  disabled={!validId || !hasReason || !hasDoc}
                  classNames={{
                    ...fieldClasses,
                    input: `${fieldClasses.input} font-mono tracking-wider`,
                  }}
                />

                <div className="flex items-center justify-end gap-3 pt-1">
                  <ActionButton
                    variant="subtle"
                    onClick={reset}
                    disabled={forceRelease.isPending}
                  >
                    Clear
                  </ActionButton>
                  <ActionButton
                    variant="dangerSolid"
                    onClick={submit}
                    disabled={!canSubmit || forceRelease.isPending}
                  >
                    {forceRelease.isPending
                      ? "Releasing…"
                      : "Force Release Lien"}
                  </ActionButton>
                </div>
              </div>
            </section>
          </div>

          {/* Consequences rail */}
          <aside className="flex flex-col gap-3">
            <div className="rounded-2xl ring-1 ring-[#FDA29B]/60 bg-[radial-gradient(140%_140%_at_0%_0%,#FEF3F2_0%,#FFFFFF_55%)] p-4 flex flex-col gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#B42318]">
                <Danger size={16} color="#B42318" variant="Bold" />
                What this does
              </span>
              <ul className="flex flex-col gap-2.5">
                {[
                  "Lifts the lien without the financier's approval.",
                  "Returns the commodities to the depositor's free balance.",
                  "Notifies both the financier and the client immediately.",
                  "Cannot be undone from this console.",
                ].map((line) => (
                  <li
                    key={line}
                    className="flex items-start gap-2 text-xs text-[#475467] leading-relaxed"
                  >
                    <span
                      aria-hidden
                      className="w-1.5 h-1.5 rounded-full bg-[#F04438] mt-1.5 flex-shrink-0"
                    />
                    {line}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-4 flex flex-col gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#101828]">
                <ShieldTick size={16} color="#5925DC" variant="Bold" />
                Before you proceed
              </span>
              <ul className="flex flex-col gap-2.5">
                {[
                  "The dispute is between the financier and the depositor — SecureStore is not a party to it.",
                  "A court order naming the release is required; a client complaint is not enough.",
                  "Ask the financier to release it themselves first — that path is reversible, this one isn't.",
                ].map((line) => (
                  <li
                    key={line}
                    className="flex items-start gap-2 text-xs text-[#667085] leading-relaxed"
                  >
                    <DocumentText
                      size={12}
                      color="#98A2B3"
                      className="mt-0.5 flex-shrink-0"
                    />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
