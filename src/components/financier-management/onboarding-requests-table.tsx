"use client";

import { ReactNode, useState } from "react";
import { Modal, Textarea } from "@mantine/core";
import { DocumentText } from "iconsax-reactjs";

import {
  AdminWarehouseLink,
  WarehouseLink,
} from "@/src/api/types/collateral";
import {
  useApproveWarehouseLink,
  useRejectWarehouseLink,
} from "@/src/hooks/admin-financiers/use-admin-warehouse-links";
import { formatDate } from "@/src/lib/format";
import { closeIfStale } from "@/src/lib/conflicts";
import { DocumentViewerModal } from "../shared/document-viewer-modal";
import { Column, DataTable, PaginationState } from "../ui/data-table";
import { Button } from "../ui/mantine/button";
import { brand } from "../ui/tokens";
import { LinkStatusBadge } from "./parts";

/**
 * A request as `GET /admin/warehouse-links` sends it: the warehouse also
 * names its organisation (`tenantName`), which matters to a global admin,
 * who sees every organisation's requests.
 */
export type OnboardingRequest = AdminWarehouseLink & {
  warehouse: Pick<WarehouseLink["warehouse"], "tenantId" | "tenantName">;
};

type OnboardingRequestsTableProps = {
  links: OnboardingRequest[] | undefined;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  empty?: { title: string; description?: string; action?: ReactNode };
  pagination?: PaginationState;
  /**
   * False for a global admin: the warehouse's own tenant admins approve or
   * reject (the backend answers 403 to anyone else), so the table only
   * shows each request and the decision note.
   */
  canDecide?: boolean;
  /** Adds the warehouse's organisation, for a view across organisations. */
  showOrganisation?: boolean;
};

export const OnboardingRequestsTable = ({
  links,
  loading,
  error,
  onRetry,
  empty,
  pagination,
  canDecide = true,
  showOrganisation = false,
}: OnboardingRequestsTableProps) => {
  const approve = useApproveWarehouseLink();
  const reject = useRejectWarehouseLink();

  const [rejecting, setRejecting] = useState<OnboardingRequest | null>(null);
  const [reason, setReason] = useState("");
  const [agreementDoc, setAgreementDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const closeReject = () => {
    setRejecting(null);
    setReason("");
  };

  /** Rejected requests carry the tenant admin's reason. */
  const decisionNote = (link: OnboardingRequest) => (
    <span
      className="ml-auto block max-w-[200px] truncate text-xs text-gray-500"
      title={link.decisionReason ?? undefined}
    >
      {link.decisionReason ?? "—"}
    </span>
  );

  const columns: Column<OnboardingRequest>[] = [
    {
      key: "financier",
      header: "Financier",
      cell: (link) => (
        <span className="whitespace-nowrap font-medium text-gray-900">
          {link.financier.name}
        </span>
      ),
    },
    {
      key: "license",
      header: "License no.",
      hideOnMobile: true,
      cell: (link) =>
        link.financier.licenseNumber?.trim() ? (
          <span className="font-mono text-xs text-gray-600">
            {link.financier.licenseNumber}
          </span>
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
    {
      key: "warehouse",
      header: "Warehouse",
      cell: (link) => (
        <div className="flex min-w-0 flex-col">
          <span className="whitespace-nowrap text-gray-900">
            {link.warehouse.name}
          </span>
          {link.warehouse.location ? (
            <span className="text-xs text-gray-500">
              {link.warehouse.location}
            </span>
          ) : null}
          {/* Phones hide the organisation column: it rides here instead. */}
          {showOrganisation && link.warehouse.tenantName ? (
            <span className="text-xs text-gray-500 md:hidden">
              {link.warehouse.tenantName}
            </span>
          ) : null}
        </div>
      ),
    },
    ...(showOrganisation
      ? [
          {
            key: "organisation",
            header: "Organisation",
            hideOnMobile: true,
            cell: (link: OnboardingRequest) =>
              link.warehouse.tenantName ? (
                <span className="whitespace-nowrap text-gray-900">
                  {link.warehouse.tenantName}
                </span>
              ) : (
                <span className="text-gray-400">—</span>
              ),
          },
        ]
      : []),
    {
      key: "agreement",
      header: "Agreement",
      cell: (link) =>
        link.agreementDocUrl ? (
          <button
            type="button"
            onClick={() =>
              setAgreementDoc({
                url: link.agreementDocUrl as string,
                title: `${link.financier.name} × ${link.warehouse.name} agreement`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <DocumentText size={14} color={brand[700]} />
            View
          </button>
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
    {
      key: "submitted",
      header: "Submitted",
      hideOnMobile: true,
      cell: (link) => formatDate(link.createdAt),
    },
    {
      key: "status",
      header: "Status",
      cell: (link) => <LinkStatusBadge link={link} />,
    },
    canDecide
      ? {
          key: "actions",
          header: (
            // `relative` keeps the absolutely-positioned sr-only label inside
            // the table's scroll box so it can't widen the page.
            <span className="relative">
              <span className="sr-only">Actions</span>
            </span>
          ),
          align: "right",
          // Contains the sr-only header so it can't widen the page on mobile.
          className: "relative",
          cell: (link) =>
            link.status === "PENDING" ? (
              <div className="flex items-center justify-end gap-1">
                <Button
                  variant="subtle"
                  size="xs"
                  disabled={reject.isPending || approve.isPending}
                  onClick={() => setRejecting(link)}
                >
                  Reject
                </Button>
                <Button
                  variant="default"
                  size="xs"
                  disabled={approve.isPending && approve.variables !== link.id}
                  loading={approve.isPending && approve.variables === link.id}
                  onClick={() => approve.mutate(link.id)}
                >
                  Approve
                </Button>
              </div>
            ) : (
              decisionNote(link)
            ),
        }
      : {
          // Read-only: the organisation's own admins decide.
          key: "note",
          header: "Decision note",
          align: "right",
          hideOnMobile: true,
          cell: decisionNote,
        },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={links}
        getRowId={(l) => l.id}
        loading={loading}
        error={error}
        onRetry={onRetry}
        empty={empty}
        minWidth={680}
        pagination={pagination}
      />

      <Modal
        opened={Boolean(rejecting)}
        onClose={reject.isPending ? () => undefined : closeReject}
        centered
        radius="lg"
        size="md"
        title={
          <span className="text-base font-semibold text-gray-900">
            Reject onboarding request
          </span>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-500">
            <span className="font-medium text-gray-900">
              {rejecting?.financier.name}
            </span>{" "}
            asked to onboard{" "}
            <span className="font-medium text-gray-900">
              {rejecting?.warehouse.name}
            </span>
            . They&apos;ll be notified with your reason.
          </p>
          <Textarea
            label="Reason"
            withAsterisk
            placeholder="Why this onboarding is being declined"
            minRows={3}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
          />
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="default"
              onClick={closeReject}
              disabled={reject.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={!reason.trim()}
              loading={reject.isPending}
              onClick={() => {
                if (!rejecting || !reason.trim()) return;
                reject.mutate(
                  { id: rejecting.id, reason: reason.trim() },
                  // Already decided (LINK_NOT_PENDING): nothing to reject.
                  { onSuccess: closeReject, onError: closeIfStale(closeReject) },
                );
              }}
            >
              Reject request
            </Button>
          </div>
        </div>
      </Modal>

      <DocumentViewerModal
        url={agreementDoc?.url ?? null}
        title={agreementDoc?.title ?? "Document"}
        onClose={() => setAgreementDoc(null)}
      />
    </>
  );
};
