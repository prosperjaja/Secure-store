"use client";

import { useMemo, useState } from "react";
import { Modal, Skeleton } from "@mantine/core";
import { Buildings2, DocumentText } from "iconsax-reactjs";

import { FinancierOrgAdminItem } from "@/src/api/types/collateral";
import { useAdminWarehouseLinks } from "@/src/hooks/admin-financiers/use-admin-warehouse-links";
import { DocumentViewerModal } from "../shared/document-viewer-modal";
import {
  PILL,
  PillStyle,
  StatusPill,
} from "../shared/collateral-ui";

const pillFor = (status: string, decisionReason?: string | null): PillStyle => {
  if (status === "OFFBOARDED" && decisionReason) return PILL.red("Rejected");
  if (status === "PENDING") return PILL.amber("Awaiting Review");
  if (status === "ACTIVE") return PILL.green("Active");
  return PILL.gray("Offboarded");
};

type FinancierWarehousesModalProps = {
  financier: FinancierOrgAdminItem | null;
  onClose: () => void;
};

/** TA view: every warehouse this financier is (or was) linked to. Filters
 *  the org's links client-side — the admin links endpoint has no
 *  financier filter yet. */
export const FinancierWarehousesModal = ({
  financier,
  onClose,
}: FinancierWarehousesModalProps) => {
  const linksQuery = useAdminWarehouseLinks();
  const [agreementDoc, setAgreementDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const links = useMemo(
    () =>
      (linksQuery.data?.items ?? []).filter(
        (l) => l.financier.id === financier?.id,
      ),
    [linksQuery.data, financier],
  );

  return (
    <Modal
      opened={Boolean(financier)}
      onClose={onClose}
      centered
      radius="lg"
      size="md"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#EFF8FF] border border-[#B2DDFF]">
            <Buildings2 size={17} color="#175CD3" variant="Bold" />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-base font-semibold tracking-tight text-[#101828]">
              {financier?.name ?? ""}
            </span>
            <span className="text-xs text-[#667085]">Linked warehouses</span>
          </div>
        </div>
      }
      classNames={{
        header: "!border-b !border-gray-100 !pb-3",
        body: "!pt-4 max-h-[70vh] overflow-y-auto",
      }}
    >
      {linksQuery.isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} height={60} radius="md" />
          ))}
        </div>
      ) : links.length === 0 ? (
        <p className="text-sm text-[#667085] text-center py-4">
          This financier hasn&apos;t onboarded any warehouses yet. They can
          submit an onboarding request from their portal.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {links.map((link) => (
            <div
              key={link.id}
              className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#EFF8FF] flex-shrink-0">
                <Buildings2 size={16} color="#175CD3" variant="Bold" />
              </span>
              <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                <span className="text-sm font-semibold text-[#101828] truncate">
                  {link.warehouse.name}
                  {link.warehouse.location ? (
                    <span className="font-normal text-[#667085]">
                      {" "}
                      · {link.warehouse.location}
                    </span>
                  ) : null}
                </span>
                <span className="text-xs text-[#667085]">
                  Submitted{" "}
                  {new Date(link.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                  {link.agreementDocUrl ? (
                    <>
                      {" · "}
                      <button
                        type="button"
                        onClick={() =>
                          setAgreementDoc({
                            url: link.agreementDocUrl as string,
                            title: `${link.warehouse.name} — Agreement`,
                          })
                        }
                        className="inline-flex items-center gap-1 font-semibold text-[#5925DC] hover:underline cursor-pointer"
                      >
                        <DocumentText size={11} color="#5925DC" />
                        Agreement
                      </button>
                    </>
                  ) : null}
                </span>
              </div>
              <StatusPill
                style={pillFor(link.status, link.decisionReason)}
              />
            </div>
          ))}
        </div>
      )}

      <DocumentViewerModal
        url={agreementDoc?.url ?? null}
        title={agreementDoc?.title ?? "Document"}
        onClose={() => setAgreementDoc(null)}
      />
    </Modal>
  );
};
