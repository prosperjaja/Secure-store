"use client";

import { useState } from "react";
import { Modal, Skeleton } from "@mantine/core";
import { DocumentText } from "iconsax-reactjs";

import { FinancierOrgAdminItem } from "@/src/api/types/collateral";
import { LIST_PAGE_SIZE } from "@/src/api/types/common";
import { useAdminWarehouseLinks } from "@/src/hooks/admin-financiers/use-admin-warehouse-links";
import { formatDate } from "@/src/lib/format";
import { DocumentViewerModal } from "../shared/document-viewer-modal";
import { EmptyState } from "../shared/empty-state";
import { Pagination } from "../ui/data-table";
import { brand } from "../ui/tokens";
import { LinkStatusBadge } from "./parts";

type FinancierWarehousesModalProps = {
  financier: FinancierOrgAdminItem | null;
  onClose: () => void;
};

/** Every warehouse this financier is (or was) linked to, a page at a time
 *  (R-17). */
export const FinancierWarehousesModal = ({
  financier,
  onClose,
}: FinancierWarehousesModalProps) => {
  const [page, setPage] = useState(1);
  const linksQuery = useAdminWarehouseLinks(
    { financierOrgId: financier?.id, page, limit: LIST_PAGE_SIZE },
    { enabled: Boolean(financier) },
  );
  const [agreementDoc, setAgreementDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const links = linksQuery.data?.items ?? [];
  const totalPages = linksQuery.data?.totalPages ?? 1;
  // Rows kept from another bank or page while these load aren't shown.
  const loading = linksQuery.isLoading || linksQuery.isPlaceholderData;

  // The next bank opens on its first page.
  const close = () => {
    setPage(1);
    onClose();
  };

  return (
    <Modal
      opened={Boolean(financier)}
      onClose={close}
      centered
      radius="lg"
      size="lg"
      title={
        <span className="flex flex-col gap-0.5">
          <span className="text-base font-semibold text-gray-900">
            {financier?.name ?? ""}
          </span>
          <span className="text-sm font-normal text-gray-500">
            Linked warehouses
          </span>
        </span>
      }
      classNames={{ body: "max-h-[70vh] overflow-y-auto" }}
    >
      {loading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} height={56} radius="md" />
          ))}
        </div>
      ) : links.length === 0 ? (
        <EmptyState
          compact
          title="No warehouses yet"
          description="This financier hasn't onboarded any warehouses. They can submit an onboarding request from their portal."
        />
      ) : (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
          {links.map((link) => (
            <li
              key={link.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-medium text-gray-900">
                  {link.warehouse.name}
                  {link.warehouse.location ? (
                    <span className="font-normal text-gray-500">
                      {" "}
                      · {link.warehouse.location}
                    </span>
                  ) : null}
                </span>
                <span className="flex flex-wrap items-center gap-x-1 text-xs text-gray-500">
                  Submitted {formatDate(link.createdAt)}
                  {link.agreementDocUrl ? (
                    <>
                      <span aria-hidden>·</span>
                      <button
                        type="button"
                        onClick={() =>
                          setAgreementDoc({
                            url: link.agreementDocUrl as string,
                            title: `${link.warehouse.name} agreement`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-600"
                      >
                        <DocumentText size={12} color={brand[700]} />
                        Agreement
                      </button>
                    </>
                  ) : null}
                </span>
              </div>
              <span className="shrink-0">
                <LinkStatusBadge link={link} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          total={linksQuery.data?.total}
          onChange={setPage}
        />
      )}

      <DocumentViewerModal
        url={agreementDoc?.url ?? null}
        title={agreementDoc?.title ?? "Document"}
        onClose={() => setAgreementDoc(null)}
      />
    </Modal>
  );
};
