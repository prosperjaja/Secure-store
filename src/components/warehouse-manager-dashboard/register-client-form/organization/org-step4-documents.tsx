"use client";

import { useMemo, useState } from "react";
import { MultiSelect } from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import clsx from "clsx";
import {
  Box1,
  Briefcase,
  DocumentUpload,
  Folder2,
  ProfileTick,
  Trash,
  UserOctagon,
  Warning2,
} from "iconsax-reactjs";

import {
  ClientRegistrationFormData,
  OrgDocumentFormData,
} from "../../../../types/client-registration";
import {
  WM_ORG_CLIENT_TYPE_OPTIONS,
  WmOrgDocumentType,
} from "../../../../api/types/wm";
import { SectionHeading } from "../ui";
import { STORAGE_KIND_LIMITS } from "../../../../api/types/storage";
import {
  useUploadFile,
  validateForKind,
} from "../../../../hooks/storage/use-upload-file";
import { brand, semantic } from "../../../ui/tokens";
import { TextInput } from "../../../ui/mantine/TextInput";
import { Select } from "../../../ui/mantine/select";

interface Props {
  formData: ClientRegistrationFormData;
  onFormDataChange: (data: ClientRegistrationFormData) => void;
  commodityOptions?: { value: string; label: string }[];
  /** Edit mode: the documents on file aren't loaded, and the backend
   *  replaces the whole list on save, so they can't be edited here. */
  documentsLocked?: boolean;
}

type DocSlot = {
  type: WmOrgDocumentType;
  label: string;
  hint?: string;
};

/**
 * A composite key that uniquely identifies a doc slot — used to track which
 * row is mid-upload or carrying a per-row error, since the form's primary
 * key is the (scope, type, directorRef) triple, not a flat string.
 */
const slotKey = (
  scope: OrgDocumentFormData["scope"],
  type: WmOrgDocumentType,
  directorRef?: string
) => `${scope}:${type}:${directorRef ?? ""}`;

const COMPANY_DOCS: DocSlot[] = [
  { type: "CERTIFICATE_OF_INCORPORATION", label: "Certificate of Incorporation" },
  { type: "MEMORANDUM_AND_ARTICLES", label: "Memorandum & Articles of Association" },
  { type: "CAC_FORM_2_OR_7", label: "CAC Form 2 / 7", hint: "Or the equivalent CAC status report" },
  { type: "TIN_CERTIFICATE", label: "Federal Inland Revenue TIN Certificate" },
  { type: "BOARD_RESOLUTION", label: "Board Resolution", hint: "Approval to sign up + appointment of representative" },
  { type: "COMPANY_UTILITY_BILL", label: "Utility bill in the company's address" },
];

const REP_DOCS: DocSlot[] = [
  { type: "PASSPORT_PHOTO", label: "Passport photograph" },
  { type: "MEANS_OF_ID", label: "Copy of valid means of identification" },
  { type: "UTILITY_BILL", label: "Utility bill (personal)" },
];

const DIRECTOR_DOCS: DocSlot[] = [
  { type: "PASSPORT_PHOTO", label: "Passport photograph" },
  { type: "MEANS_OF_ID", label: "Copy of valid means of identification" },
];

/**
 * KYC docs are always uploaded as CLIENT_DOCUMENT — that kind accepts both
 * images and PDFs and has the most generous 15 MB cap, which fits the CAC
 * pack (some board resolutions / CAC printouts run large).
 */
const DOC_KIND = "CLIENT_DOCUMENT" as const;
const DOC_LIMITS = STORAGE_KIND_LIMITS[DOC_KIND];


const matchDoc = (
  docs: OrgDocumentFormData[],
  scope: OrgDocumentFormData["scope"],
  type: WmOrgDocumentType,
  directorRef?: string
): OrgDocumentFormData | undefined =>
  docs.find(
    (d) =>
      d.type === type &&
      d.scope === scope &&
      (scope !== "DIRECTOR" || d.directorRef === directorRef)
  );

export const OrgStep4Documents = ({
  formData,
  onFormDataChange,
  commodityOptions,
  documentsLocked = false,
}: Props) => {
  const docs = formData.documents ?? [];
  const directors = formData.directors ?? [];
  const selectedCommodityIds = formData.focusCommodityIds ?? [];
  // Per-slot upload state. A slot can be either uploading or carrying an
  // inline error — both are keyed by (scope, type, directorRef) so a
  // failure on one row doesn't blank another row's UI.
  const [busyKeys, setBusyKeys] = useState<Set<string>>(new Set());
  const [errorBySlot, setErrorBySlot] = useState<Record<string, string>>({});
  const upload = useUploadFile();

  const setDocs = (next: OrgDocumentFormData[]) =>
    onFormDataChange({ ...formData, documents: next });

  const setBusy = (key: string, busy: boolean) =>
    setBusyKeys((prev) => {
      const next = new Set(prev);
      if (busy) next.add(key);
      else next.delete(key);
      return next;
    });

  const setSlotError = (key: string, msg: string | null) =>
    setErrorBySlot((prev) => {
      const next = { ...prev };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });

  const handlePick = async (
    scope: OrgDocumentFormData["scope"],
    type: WmOrgDocumentType,
    file: File,
    directorRef?: string
  ) => {
    const key = slotKey(scope, type, directorRef);
    setSlotError(key, null);

    // Pre-flight validation — quicker than waiting for the BE round-trip.
    const validation = validateForKind(file, DOC_KIND);
    if (validation) {
      setSlotError(key, validation);
      return;
    }

    // Stage the File handle immediately so the row reflects the user's
    // action while we upload. `url` stays whatever the existing row had
    // (null on first pick) until the upload completes — we don't want
    // form state pointing at a blob URL the BE would reject.
    const existing = matchDoc(docs, scope, type, directorRef);
    const staged: OrgDocumentFormData = {
      type,
      scope,
      directorRef,
      file,
      url: existing?.url,
    };
    const stagedDocs = existing
      ? docs.map((d) =>
          d.type === type && d.scope === scope && d.directorRef === directorRef
            ? staged
            : d
        )
      : [...docs, staged];
    setDocs(stagedDocs);

    setBusy(key, true);
    try {
      const res = await upload.mutateAsync({ file, kind: DOC_KIND });
      // Re-resolve docs from `stagedDocs` so two parallel uploads against
      // different slots don't clobber each other when their setStates land
      // out of order. Using the stale `docs` here would race.
      const final = stagedDocs.map((d) =>
        d.type === type && d.scope === scope && d.directorRef === directorRef
          ? { ...d, url: res.url, file }
          : d
      );
      setDocs(final);
    } catch (e) {
      setSlotError(
        key,
        e instanceof Error ? e.message : "Upload failed. Try again."
      );
      // Roll the staged row back to whatever was on file before — we don't
      // want a half-set row carrying a File without a url.
      setDocs(docs);
    } finally {
      setBusy(key, false);
    }
  };

  const handleRemove = (
    scope: OrgDocumentFormData["scope"],
    type: WmOrgDocumentType,
    directorRef?: string
  ) => {
    const key = slotKey(scope, type, directorRef);
    setSlotError(key, null);
    setDocs(
      docs.filter(
        (d) =>
          !(
            d.type === type &&
            d.scope === scope &&
            d.directorRef === directorRef
          )
      )
    );
  };

  const totalUploaded = docs.length;
  const totalSlots = useMemo(
    () =>
      COMPANY_DOCS.length +
      REP_DOCS.length +
      directors.length * DIRECTOR_DOCS.length,
    [directors.length]
  );

  return (
    <div className="flex flex-col gap-6">
      {documentsLocked ? (
        <div className="flex flex-col gap-3">
          <SectionHeading
            icon={Folder2}
            title="Required documentation"
            subtitle="Documents on file stay as they are"
          />
          <div className="rounded-xl border border-info-200 bg-info-50 p-3.5 flex items-start gap-2.5">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-info-700 flex-shrink-0">
              <DocumentUpload size={14} color="currentColor" />
            </span>
            <p className="text-xs text-info-700 leading-relaxed">
              KYC documents can&apos;t be changed while editing a client yet.
              Saving keeps the documents already on file.
            </p>
          </div>
        </div>
      ) : (
        <>
          <SectionHeading
            icon={Folder2}
            title="Required documentation"
            subtitle={`Upload the KYC pack — ${totalUploaded} of ${totalSlots} slots filled`}
          />

          {/* Note */}
          <div className="rounded-xl border border-info-200 bg-info-50 p-3.5 flex items-start gap-2.5">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-info-700 flex-shrink-0">
              <DocumentUpload size={14} color="currentColor" />
            </span>
            <p className="text-xs text-info-700 leading-relaxed">
              Documents upload as soon as you drop them — we store the file and
              attach the link to this client&apos;s record on save. {DOC_LIMITS.hint}
              .
            </p>
          </div>

          {/* Company-scoped docs */}
          <DocGroup
            title="Company documents"
            Icon={Briefcase}
          >
            {COMPANY_DOCS.map((slot) => {
              const key = slotKey("COMPANY", slot.type);
              return (
                <DocSlotRow
                  key={slot.type}
                  slot={slot}
                  doc={matchDoc(docs, "COMPANY", slot.type)}
                  busy={busyKeys.has(key)}
                  error={errorBySlot[key]}
                  onPick={(file) => handlePick("COMPANY", slot.type, file)}
                  onRemove={() => handleRemove("COMPANY", slot.type)}
                />
              );
            })}
          </DocGroup>

          {/* Representative-scoped docs */}
          <DocGroup
            title="Authorised representative documents"
            Icon={ProfileTick}
          >
            {REP_DOCS.map((slot) => {
              const key = slotKey("REPRESENTATIVE", slot.type);
              return (
                <DocSlotRow
                  key={slot.type}
                  slot={slot}
                  doc={matchDoc(docs, "REPRESENTATIVE", slot.type)}
                  busy={busyKeys.has(key)}
                  error={errorBySlot[key]}
                  onPick={(file) => handlePick("REPRESENTATIVE", slot.type, file)}
                  onRemove={() => handleRemove("REPRESENTATIVE", slot.type)}
                />
              );
            })}
          </DocGroup>

          {/* Director-scoped docs (per director) */}
          {directors.length > 0 && (
            <DocGroup
              title="Director documents"
              Icon={UserOctagon}
              subtitle="Each director needs their own ID + photo"
            >
              {directors.map((d, idx) => (
                <div key={d.ref} className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 pt-1">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-brand-50 text-brand-700 text-xs font-semibold">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {[d.firstName, d.lastName].filter(Boolean).join(" ") ||
                        `Director ${idx + 1}`}
                    </span>
                  </div>
                  <div className="flex flex-col gap-2 pl-9">
                    {DIRECTOR_DOCS.map((slot) => {
                      const key = slotKey("DIRECTOR", slot.type, d.ref);
                      return (
                        <DocSlotRow
                          key={`${d.ref}-${slot.type}`}
                          slot={slot}
                          doc={matchDoc(docs, "DIRECTOR", slot.type, d.ref)}
                          busy={busyKeys.has(key)}
                          error={errorBySlot[key]}
                          onPick={(file) =>
                            handlePick("DIRECTOR", slot.type, file, d.ref)
                          }
                          onRemove={() =>
                            handleRemove("DIRECTOR", slot.type, d.ref)
                          }
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </DocGroup>
          )}
        </>
      )}

      {/* Account linking — focus commodities */}
      <div className="flex flex-col gap-4">
        <SectionHeading
          icon={Box1}
          title="Account linking"
          subtitle="Which commodities will this client deposit?"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-gray-200 bg-white p-5">
          <MultiSelect
            className="sm:col-span-2"
            label="Focus commodities"
            data={commodityOptions ?? []}
            value={selectedCommodityIds}
            onChange={(v) =>
              onFormDataChange({ ...formData, focusCommodityIds: v })
            }
            placeholder="Pick one or more commodities"
            searchable
            clearable
            hidePickedOptions
          />

          <Dropdown
            label="Classification (optional)"
            data={WM_ORG_CLIENT_TYPE_OPTIONS}
            value={(formData.type as string) || ""}
            onChange={(v) => onFormDataChange({ ...formData, type: v })}
          />

          <TextInput
            label="Notes (optional)"
            placeholder="Anything else worth noting"
            value={formData.description || ""}
            onChange={(e) =>
              onFormDataChange({ ...formData, description: e.target.value })
            }
          />
        </div>
      </div>
    </div>
  );
};

/* ── helpers ──────────────────────────────────────────────────────────── */

const DocGroup = ({
  title,
  subtitle,
  Icon,
  children,
}: {
  title: string;
  subtitle?: string;
  Icon: typeof DocumentUpload;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-3">
    <div className="flex items-center gap-3">
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50">
        <Icon size={16} color={brand[700]} />
      </span>
      <div className="flex flex-col">
        <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
        {subtitle && (
          <span className="text-xs text-gray-500">{subtitle}</span>
        )}
      </div>
    </div>
    <div className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4">
      {children}
    </div>
  </div>
);

const DocSlotRow = ({
  slot,
  doc,
  busy,
  error,
  onPick,
  onRemove,
}: {
  slot: DocSlot;
  doc?: OrgDocumentFormData;
  /** True while the file is mid-upload to /storage/upload. */
  busy?: boolean;
  /** Inline error from validation or upload failure. */
  error?: string;
  onPick: (file: File) => void;
  onRemove: () => void;
}) => {
  const fileName = doc?.file?.name;
  // Row is "filled" only when the BE accepted the upload (we have a real
  // URL). Mid-upload rows aren't filled yet, so the Remove button stays
  // hidden and the row reads as in-flight.
  const filled = Boolean(doc?.url);

  return (
    <div className="flex flex-col gap-1.5">
      <Dropzone
        onDrop={(files) => files[0] && onPick(files[0])}
        maxSize={DOC_LIMITS.maxBytes}
        accept={DOC_LIMITS.accept}
        multiple={false}
        loading={busy}
        disabled={busy}
        className={clsx(
          "cursor-pointer rounded-lg border border-dashed px-4 py-3 transition-colors",
          error
            ? "border-danger-200 bg-danger-50/40 hover:bg-danger-50"
            : filled
            ? "border-success-200 bg-success-50 hover:bg-success-50"
            : "border-gray-300 bg-gray-50 hover:border-brand-300 hover:bg-brand-25"
        )}
      >
        <div className="flex items-center gap-3">
          <span
            className={clsx(
              "inline-flex items-center justify-center w-9 h-9 rounded-lg flex-shrink-0",
              error
                ? "bg-danger-50 text-danger-700"
                : filled
                ? "bg-success-50 text-success-700"
                : "bg-brand-50 text-brand-700"
            )}
          >
            <DocumentUpload size={16} color="currentColor" />
          </span>
          <div className="flex-1 min-w-0 flex flex-col">
            <span className="text-sm font-medium text-gray-900 truncate">
              {slot.label}
            </span>
            <span className="text-xs text-gray-500 truncate">
              {busy
                ? "Uploading…"
                : filled
                ? fileName ?? "File attached"
                : slot.hint ?? "Click or drop to upload"}
            </span>
          </div>
          {filled && !busy ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              aria-label="Remove uploaded file"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-danger-700 hover:bg-white cursor-pointer transition-colors"
            >
              <Trash size={14} color="currentColor" />
            </button>
          ) : (
            !busy && (
              <span className="text-xs font-semibold text-brand-700">
                Upload
              </span>
            )
          )}
        </div>
      </Dropzone>
      {error && (
        <span className="inline-flex items-center gap-1.5 text-xs text-danger-700 pl-1">
          <Warning2 size={11} color={semantic.danger[700]} variant="Bold" />
          {error}
        </span>
      )}
    </div>
  );
};

/** Classification picker (empty selection clears the value). */
const Dropdown = ({
  label,
  data,
  value,
  onChange,
}: {
  label: string;
  data: { value: string; label: string }[];
  value: string;
  onChange: (v: string | undefined) => void;
}) => (
  <Select
    label={label}
    placeholder="Select classification"
    data={data}
    value={value || null}
    onChange={(v) => onChange(v || undefined)}
    clearable
  />
);
