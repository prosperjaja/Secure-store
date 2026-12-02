"use client";

import { useState } from "react";
import { Modal } from "@mantine/core";

import {
  ReleaseRequest,
  ReleaseRequestLine,
  ReleaseRequestStatus,
} from "@/src/api/types/collateral";
import {
  useCancelReleaseRequest,
  useMyReleaseRequests,
} from "@/src/hooks/collateral/use-release-requests";
import { Button } from "../ui/mantine/button";
import { Column, DataTable } from "../ui/data-table";
import { FilterMenu } from "../ui/filters";
import { StatusBadge } from "../ui/status-badge";
import { Toolbar } from "../ui/page";
import { formatDate, formatDateTime, formatQtyUnit } from "../../lib/format";
import { closeIfStale } from "../../lib/conflicts";
import { RELEASE_STATUS_LABEL } from "./shared";

const STATUS_OPTIONS: { value: ReleaseRequestStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Awaiting financier" },
  { value: "APPROVED", label: "Released" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

const lineLabel = (l: ReleaseRequestLine) =>
  `${formatQtyUnit(l.quantity, l.receipt?.unit)}${
    l.receipt?.receiptNumber ? ` from ${l.receipt.receiptNumber}` : ""
  }`;

/** First line in full, the rest summarised. */
const Lines = ({ lines }: { lines: ReleaseRequestLine[] }) => {
  if (!lines.length) return <span className="text-gray-400">—</span>;
  const [first, ...rest] = lines;
  const commodity = first.receipt?.commodity;
  return (
    <div className="flex min-w-0 flex-col">
      <span className="truncate font-medium text-gray-900 tabular-nums">
        {formatQtyUnit(first.quantity, first.receipt?.unit)}
        {commodity ? ` ${commodity}` : ""}
      </span>
      <span className="truncate text-xs text-gray-500 tabular-nums">
        {first.receipt?.receiptNumber ?? "Lien"}
        {rest.length > 0 &&
          ` + ${rest.length} more line${rest.length === 1 ? "" : "s"}`}
      </span>
    </div>
  );
};

/**
 * The client's own release requests (GET /me/release-requests): what they
 * asked each financier to release, where each request stands, and a
 * cancel action while the financier hasn't decided.
 */
export const ReleaseRequests = () => {
  const [status, setStatus] = useState<ReleaseRequestStatus | "">("");
  const [page, setPage] = useState(1);
  const [detailFor, setDetailFor] = useState<ReleaseRequest | null>(null);
  const [confirmFor, setConfirmFor] = useState<ReleaseRequest | null>(null);

  const query = useMyReleaseRequests({
    status: status || undefined,
    page,
  });
  const cancel = useCancelReleaseRequest();

  const confirmCancel = () => {
    if (!confirmFor) return;
    cancel.mutate(confirmFor.id, {
      onSuccess: () => {
        setConfirmFor(null);
        setDetailFor(null);
      },
      // Decided first: nothing left to cancel.
      onError: closeIfStale(() => {
        setConfirmFor(null);
        setDetailFor(null);
      }),
    });
  };

  const columns: Column<ReleaseRequest>[] = [
    {
      key: "financier",
      header: "Financier",
      cell: (r) => (
        <span className="font-medium text-gray-900">{r.financier.name}</span>
      ),
    },
    {
      key: "lines",
      header: "To release",
      cell: (r) => <Lines lines={r.lines ?? []} />,
    },
    {
      key: "requestedDate",
      header: "Release by",
      hideOnMobile: true,
      cell: (r) => formatDate(r.requestedDate),
    },
    {
      key: "createdAt",
      header: "Submitted",
      hideOnMobile: true,
      cell: (r) => formatDate(r.createdAt),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <StatusBadge status={r.status} label={RELEASE_STATUS_LABEL[r.status]} />
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) =>
        r.status === "PENDING" ? (
          <Button
            variant="subtle"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setConfirmFor(r);
            }}
          >
            Cancel
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <Toolbar
        actions={
          <FilterMenu
            label="Status"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(v) => {
              setStatus(v as ReleaseRequestStatus | "");
              setPage(1);
            }}
          />
        }
      >
        <p className="text-sm text-gray-500">
          Requests you sent to lift a lien. Start one from a receipt under
          Receipt management.
        </p>
      </Toolbar>

      <DataTable
        columns={columns}
        rows={query.data?.items}
        getRowId={(r) => r.id}
        loading={query.isLoading}
        error={query.isError}
        onRetry={() => query.refetch()}
        onRowClick={setDetailFor}
        minWidth={640}
        empty={
          status
            ? {
                title: "No release requests with this status",
                description: "Try another status.",
              }
            : {
                title: "No release requests yet",
                description:
                  "When you ask a financier to release a lien, the request and its outcome appear here.",
              }
        }
        pagination={{
          page,
          totalPages: query.data?.totalPages ?? 1,
          total: query.data?.total,
          onChange: setPage,
        }}
      />

      <ReleaseRequestDetailModal
        request={detailFor}
        onClose={() => setDetailFor(null)}
        onCancel={() => detailFor && setConfirmFor(detailFor)}
      />

      <Modal
        opened={!!confirmFor}
        onClose={cancel.isPending ? () => undefined : () => setConfirmFor(null)}
        centered
        radius="lg"
        size="sm"
        title={
          <span className="text-base font-semibold text-gray-900">
            Cancel this release request?
          </span>
        }
      >
        <div className="flex flex-col gap-5">
          <p className="text-sm text-gray-500">
            {confirmFor?.financier.name ?? "The financier"} will no longer be
            asked to release this volume. The lien stays in place, and you can
            send a new request later.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="default"
              onClick={() => setConfirmFor(null)}
              disabled={cancel.isPending}
            >
              Keep request
            </Button>
            <Button
              variant="danger"
              onClick={confirmCancel}
              loading={cancel.isPending}
            >
              Cancel request
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

const ReleaseRequestDetailModal = ({
  request,
  onClose,
  onCancel,
}: {
  request: ReleaseRequest | null;
  onClose: () => void;
  onCancel: () => void;
}) => (
  <Modal
    opened={!!request}
    onClose={onClose}
    centered
    radius="lg"
    size="md"
    title={
      <div className="flex flex-col">
        <span className="text-base font-semibold text-gray-900">
          Release request
        </span>
        {request && (
          <span className="text-sm font-normal text-gray-500">
            To {request.financier.name}
          </span>
        )}
      </div>
    }
    classNames={{ header: "!border-b !border-gray-100", body: "!pt-4" }}
  >
    {request && (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-gray-500">
            Submitted {formatDateTime(request.createdAt)}
          </span>
          <StatusBadge
            status={request.status}
            label={RELEASE_STATUS_LABEL[request.status]}
          />
        </div>

        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-gray-900">Lines</h4>
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {(request.lines ?? []).map((l, i) => (
              <li
                key={l.id ?? `${l.lienId}-${i}`}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-gray-900 tabular-nums">
                    {l.receipt?.receiptNumber ?? "Lien"}
                  </span>
                  {l.receipt?.commodity && (
                    <span className="text-xs text-gray-500">
                      {l.receipt.commodity}
                      {l.receipt.grade ? ` · ${l.receipt.grade}` : ""}
                    </span>
                  )}
                </span>
                <span
                  className="shrink-0 font-medium text-gray-900 tabular-nums"
                  title={lineLabel(l)}
                >
                  {formatQtyUnit(l.quantity, l.receipt?.unit)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <dt className="text-xs text-gray-500">Release by</dt>
            <dd className="text-sm font-medium text-gray-900">
              {formatDate(request.requestedDate)}
            </dd>
          </div>
          {request.decidedAt && (
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-gray-500">Decided</dt>
              <dd className="text-sm font-medium text-gray-900">
                {formatDateTime(request.decidedAt)}
              </dd>
            </div>
          )}
        </dl>

        {request.note && (
          <div className="rounded-lg border border-gray-200 px-4 py-3">
            <span className="mb-1 block text-xs text-gray-500">Your note</span>
            <p className="text-sm text-gray-700">{request.note}</p>
          </div>
        )}

        {request.decisionReason && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3">
            <span className="mb-1 block text-xs text-danger-700">
              Financier&apos;s reason
            </span>
            <p className="text-sm text-gray-700">{request.decisionReason}</p>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button variant="default" onClick={onClose}>
            Close
          </Button>
          {request.status === "PENDING" && (
            <Button variant="danger" onClick={onCancel}>
              Cancel request
            </Button>
          )}
        </div>
      </div>
    )}
  </Modal>
);
