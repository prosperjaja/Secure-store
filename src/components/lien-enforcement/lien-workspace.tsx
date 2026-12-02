"use client";

import { ReactNode, useState } from "react";
import clsx from "clsx";
import { AxiosError } from "axios";
import { CopyButton, Skeleton } from "@mantine/core";
import {
  Bank,
  Building,
  Buildings2,
  Calendar,
  Copy,
  Danger,
  DocumentText,
  InfoCircle,
  Judge,
  Lock1,
  Profile,
  TickCircle,
  Unlock,
} from "iconsax-reactjs";

import { AdminLienDetail, AdminLienItem } from "@/src/api/types/admin-liens";
import { LienStatus } from "@/src/api/types/collateral";
import { useAdminLien } from "@/src/hooks/admin-liens/use-admin-liens";
import { formatDate, formatDateTime, formatQtyUnit } from "@/src/lib/format";
import { Notice } from "../shared/collateral-ui";
import { DocumentViewerModal } from "../shared/document-viewer-modal";
import { EmptyState } from "../shared/empty-state";
import { Button } from "../ui/mantine/button";
import { BackLink, Card, Page, PageHeader } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { brand, gray, semantic } from "../ui/tokens";
import { ForceReleaseForm } from "./force-release-form";
import { Bullets, isEnforceable } from "./parts";

/** What the workspace shows, from the detail route or (until it lands)
 *  the list row the admin clicked. */
type LienView = {
  id: string;
  status: LienStatus;
  receiptNumber: string;
  commodity: string;
  unit: string;
  quantity: string;
  remainingQuantity: string;
  client: string;
  bank: string;
  organisation: string;
  warehouse: string;
  placedAt: string;
  releasedAt: string | null;
};

const fromDetail = (d: AdminLienDetail): LienView => ({
  id: d.id,
  status: d.status,
  receiptNumber: d.receipt.receiptNumber,
  commodity: d.receipt.commodity,
  unit: d.receipt.unit,
  quantity: d.quantity,
  remainingQuantity: d.remainingQuantity,
  client: d.client.name,
  bank: d.financier.name,
  organisation: d.tenant.name,
  warehouse: d.warehouse.name,
  placedAt: d.placedAt,
  releasedAt: d.releasedAt,
});

const fromItem = (l: AdminLienItem): LienView => ({
  id: l.id,
  status: l.status,
  receiptNumber: l.receiptNumber,
  commodity: l.commodity,
  unit: l.unit,
  quantity: l.quantity,
  remainingQuantity: l.remainingQuantity,
  client: l.client.name,
  bank: l.financierOrg.name,
  organisation: l.tenant.name,
  warehouse: l.warehouse.name,
  placedAt: l.placedAt,
  releasedAt: l.releasedAt,
});

const Fact = ({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) => (
  <div className="flex min-w-0 items-start gap-3">
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50">
      {icon}
    </span>
    <div className="flex min-w-0 flex-col">
      <dt className="text-xs font-medium text-gray-500">{label}</dt>
      <dd className="break-words text-sm font-medium text-gray-900">
        {value}
      </dd>
    </div>
  </div>
);

/** Custody position: what the lien still holds, and who is party to it. */
const LienFacts = ({ lien }: { lien: LienView }) => {
  const held = Number(lien.remainingQuantity);
  const pledged = Number(lien.quantity);
  const partial = lien.status === "PARTIALLY_RELEASED" && pledged > 0;
  const heldPct = partial
    ? Math.min(100, Math.max(0, (held / pledged) * 100))
    : 0;
  const stillHeld = isEnforceable(lien.status);

  return (
    <Card>
      <div className="flex flex-col gap-5">
        <div className="flex items-start gap-4">
          <span
            className={clsx(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              stillHeld
                ? "bg-gradient-to-br from-brand-500 to-brand-700 shadow-[0_6px_16px_-6px_rgba(23,112,90,0.55)]"
                : "bg-gray-100",
            )}
          >
            {stillHeld ? (
              <Lock1 size={20} color="#fff" />
            ) : (
              <Unlock size={20} color={gray[500]} />
            )}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-medium text-gray-600">
              {stillHeld ? "Under lien" : "Was under lien"}
            </span>
            <span className="text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
              {formatQtyUnit(
                stillHeld ? lien.remainingQuantity : lien.quantity,
                lien.unit,
              )}
            </span>
            <span className="text-xs text-gray-500">
              {partial
                ? `of ${formatQtyUnit(lien.quantity, lien.unit)} pledged. ${formatQtyUnit(pledged - held, lien.unit)} released so far.`
                : stillHeld
                  ? "The whole pledge. Nothing has been released yet."
                  : lien.releasedAt
                    ? `Released on ${formatDate(lien.releasedAt)}.`
                    : "Released."}
            </span>
          </div>
        </div>

        {partial && (
          <div
            className="h-2 overflow-hidden rounded-full bg-gray-100"
            role="img"
            aria-label={`${Math.round(heldPct)}% of the pledge is still under lien`}
          >
            <span
              className="block h-full rounded-full bg-brand-600"
              style={{ width: `${heldPct}%` }}
            />
          </div>
        )}

        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-gray-100 pt-5 sm:grid-cols-2 xl:grid-cols-3">
          <Fact
            icon={<Profile size={16} color={brand[700]} />}
            label="Client"
            value={lien.client}
          />
          <Fact
            icon={<Bank size={16} color={brand[700]} />}
            label="Bank"
            value={lien.bank}
          />
          <Fact
            icon={<Buildings2 size={16} color={brand[700]} />}
            label="Organisation"
            value={lien.organisation}
          />
          <Fact
            icon={<Building size={16} color={brand[700]} />}
            label="Warehouse"
            value={lien.warehouse}
          />
          <Fact
            icon={<Calendar size={16} color={brand[700]} />}
            label="Placed"
            value={formatDate(lien.placedAt)}
          />
          <Fact
            icon={<TickCircle size={16} color={brand[700]} />}
            label="Released"
            value={lien.releasedAt ? formatDate(lien.releasedAt) : "Not yet"}
          />
        </dl>
      </div>
    </Card>
  );
};

/** The immutable force-release audit record. */
const ForceReleaseRecordCard = ({
  record,
  receiptNumber,
}: {
  record: NonNullable<AdminLienDetail["forceRelease"]>;
  receiptNumber: string;
}) => {
  const [viewing, setViewing] = useState(false);

  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <Judge size={18} color={semantic.danger[700]} />
          Force-released under a court order
        </span>
      }
      description={`${formatDateTime(record.createdAt)} by ${record.admin.name}`}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-gray-500">Ruling</span>
          <p className="whitespace-pre-wrap break-words rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-3 text-sm text-gray-800">
            {record.reason}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-gray-500">
            The bank and the client were told at the time. This record
            can&apos;t be changed.
          </span>
          <Button
            variant="default"
            size="sm"
            onClick={() => setViewing(true)}
            leftSection={<DocumentText size={14} color={gray[600]} />}
          >
            View court order
          </Button>
        </div>
      </div>

      <DocumentViewerModal
        url={viewing ? record.courtOrderDocUrl : null}
        title={`Court order · ${receiptNumber}`}
        onClose={() => setViewing(false)}
      />
    </Card>
  );
};

/** Consequences and ground rules beside the force-release form. */
const ConsequencesRail = ({ held, bank }: { held: string; bank: string }) => (
  <aside className="flex flex-col gap-4">
    <section className="flex flex-col gap-3 rounded-2xl border border-danger-200 bg-danger-50 p-5">
      <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-danger-700">
        <Danger size={16} color={semantic.danger[700]} />
        What this does
      </h3>
      <Bullets
        dot="bg-danger-500"
        className="text-gray-700"
        items={[
          `Lifts the lien on the ${held} still held, without ${bank}'s approval.`,
          "Returns the goods to the client's free balance.",
          "Tells the bank and the client straight away.",
          "Can't be undone from this console.",
        ]}
      />
    </section>

    <Card>
      <h3 className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
        <InfoCircle size={16} color={gray[500]} />
        Before you proceed
      </h3>
      <Bullets
        dot="bg-gray-300"
        className="text-gray-600"
        items={[
          "The dispute is between the bank and the client. SecureStore isn't a party to it.",
          "A court order naming the release is required. A client complaint isn't enough.",
          "Ask the bank to approve a release through the normal release request first. That keeps them in control; this doesn't.",
        ]}
      />
    </Card>
  </aside>
);

type Props = {
  lienId: string;
  /** The list row that was clicked, shown while the detail loads. */
  summary: AdminLienItem | null;
  onBack: () => void;
};

/**
 * One lien, in any organisation: who and what it holds, its force-release
 * record if it has one, and, while it still holds goods, the court-order
 * override.
 */
export const LienWorkspace = ({ lienId, summary, onBack }: Props) => {
  const detailQuery = useAdminLien(lienId);
  const detail = detailQuery.data;
  const lien = detail
    ? fromDetail(detail)
    : summary?.id === lienId
      ? fromItem(summary)
      : null;

  const back = <BackLink label="All liens" onClick={onBack} />;

  if (!lien) {
    const missing =
      detailQuery.error instanceof AxiosError &&
      detailQuery.error.response?.status === 404;
    return (
      <Page>
        <div className="flex flex-col">
          {back}
          <PageHeader eyebrow="Lien enforcement" title="Lien" />
        </div>
        {detailQuery.isError ? (
          <Card>
            <EmptyState
              tone={missing ? "neutral" : "error"}
              title={
                missing ? "We couldn't find this lien" : "Couldn't load this lien"
              }
              description={
                missing
                  ? "The link may be wrong. Search for it by receipt number, client or bank instead."
                  : "Something went wrong talking to the server."
              }
              action={
                missing ? (
                  <Button variant="default" size="sm" onClick={onBack}>
                    Search liens
                  </Button>
                ) : (
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => detailQuery.refetch()}
                  >
                    Try again
                  </Button>
                )
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-3">
            <div className="flex flex-col gap-4 lg:col-span-2">
              <Skeleton height={236} radius="lg" />
              <Skeleton height={320} radius="lg" />
            </div>
            <Skeleton height={260} radius="lg" />
          </div>
        )}
      </Page>
    );
  }

  const enforceable = isEnforceable(lien.status);
  const held = formatQtyUnit(lien.remainingQuantity, lien.unit);
  const record = detail?.forceRelease ?? null;

  return (
    <Page>
      <div className="flex flex-col">
        {back}
        <PageHeader
          eyebrow="Lien enforcement"
          title={lien.receiptNumber}
          description={`${lien.commodity} at ${lien.warehouse}, pledged by ${lien.client} to ${lien.bank}.`}
          meta={<StatusBadge status={lien.status} />}
          actions={
            <CopyButton value={lien.id}>
              {({ copied, copy }) => (
                <Button
                  variant="default"
                  size="sm"
                  onClick={copy}
                  leftSection={
                    copied ? (
                      <TickCircle size={14} color={brand[600]} />
                    ) : (
                      <Copy size={14} color={gray[600]} />
                    )
                  }
                >
                  {copied ? "Copied" : "Copy lien ID"}
                </Button>
              )}
            </CopyButton>
          }
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-3">
        <div
          className={clsx(
            "flex min-w-0 flex-col gap-4 sm:gap-5",
            enforceable ? "lg:col-span-2" : "lg:col-span-3",
          )}
        >
          <LienFacts lien={lien} />

          {enforceable ? (
            // Wait for the detail: it may show the lien changed meanwhile.
            detail ? (
              <ForceReleaseForm
                key={lien.id}
                lienId={lien.id}
                held={held}
                bankName={lien.bank}
              />
            ) : detailQuery.isError ? (
              <Notice
                tone="danger"
                icon={<Danger size={16} color={semantic.danger[700]} />}
                title="Couldn't load the latest state of this lien"
              >
                <span>
                  Force release needs it.{" "}
                  <button
                    type="button"
                    onClick={() => detailQuery.refetch()}
                    className="font-medium underline underline-offset-2"
                  >
                    Try again
                  </button>
                </span>
              </Notice>
            ) : (
              <Skeleton height={320} radius="lg" />
            )
          ) : record ? (
            <ForceReleaseRecordCard
              record={record}
              receiptNumber={lien.receiptNumber}
            />
          ) : lien.status === "FORCE_RELEASED" ? (
            detailQuery.isLoading ? (
              <Skeleton height={180} radius="lg" />
            ) : (
              <Notice
                tone="neutral"
                icon={<Judge size={16} color={gray[600]} />}
                title="Force-released"
              >
                The release record isn&apos;t available right now.
              </Notice>
            )
          ) : (
            <Notice
              tone="success"
              icon={<TickCircle size={16} color={semantic.success[700]} />}
              title="Released through the normal flow"
            >
              {lien.bank} approved the release
              {lien.releasedAt ? ` on ${formatDate(lien.releasedAt)}` : ""}.
              There&apos;s nothing to force-release.
            </Notice>
          )}
        </div>

        {enforceable && <ConsequencesRail held={held} bank={lien.bank} />}
      </div>
    </Page>
  );
};
