"use client";

import { useState } from "react";
import { Modal, Textarea } from "@mantine/core";
import { Buildings2, DocumentText } from "iconsax-reactjs";

import { AdminWarehouseLink } from "@/src/api/types/collateral";
import {
  useApproveWarehouseLink,
  useRejectWarehouseLink,
} from "@/src/hooks/admin-financiers/use-admin-warehouse-links";
import { DocumentViewerModal } from "../shared/document-viewer-modal";
import {
  ActionButton,
  PILL,
  PillStyle,
  StatusPill,
  TableShell,
  cellClass,
  cellMuted,
  rowClass,
  textareaClasses,
} from "../shared/collateral-ui";

const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

/** BE folds rejections into OFFBOARDED + decisionReason. */
const pillFor = (link: AdminWarehouseLink): PillStyle => {
  if (link.status === "OFFBOARDED" && link.decisionReason)
    return PILL.red("Rejected");
  if (link.status === "PENDING") return PILL.amber("Awaiting Review");
  if (link.status === "ACTIVE") return PILL.green("Active");
  return PILL.gray("Offboarded");
};

type OnboardingRequestsTableProps = {
  links: AdminWarehouseLink[];
};

export const OnboardingRequestsTable = ({
  links,
}: OnboardingRequestsTableProps) => {
  const approve = useApproveWarehouseLink();
  const reject = useRejectWarehouseLink();

  const [rejecting, setRejecting] = useState<AdminWarehouseLink | null>(null);
  const [reason, setReason] = useState("");
  const [agreementDoc, setAgreementDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const closeReject = () => {
    setRejecting(null);
    setReason("");
  };

  return (
    <>
      <TableShell
        minWidth={900}
        headers={[
          "Financier",
          "License No.",
          "Warehouse",
          "Agreement",
          "Submitted",
          "Status",
          "",
        ]}
      >
        {links.map((link) => (
          <tr key={link.id} className={rowClass}>
            <td className={`${cellClass} font-semibold`}>
              {link.financier.name}
            </td>
            <td className={`${cellMuted} font-mono text-xs tracking-wider`}>
              {link.financier.licenseNumber ?? "—"}
            </td>
            <td className={cellClass}>
              <span className="inline-flex items-center gap-2">
                <Buildings2 size={14} color="#98A2B3" />
                <span>
                  {link.warehouse.name}
                  {link.warehouse.location ? (
                    <span className="text-[#667085]">
                      {" "}
                      · {link.warehouse.location}
                    </span>
                  ) : null}
                </span>
              </span>
            </td>
            <td className="py-3.5 px-4">
              {link.agreementDocUrl ? (
                <button
                  type="button"
                  onClick={() =>
                    setAgreementDoc({
                      url: link.agreementDocUrl as string,
                      title: `${link.financier.name} × ${link.warehouse.name} — Agreement`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5925DC] hover:underline cursor-pointer"
                >
                  <DocumentText size={14} color="#5925DC" />
                  View
                </button>
              ) : (
                <span className="text-sm text-[#98A2B3]">—</span>
              )}
            </td>
            <td className={cellMuted}>{formatDate(link.createdAt)}</td>
            <td className="py-3.5 px-4">
              <StatusPill style={pillFor(link)} />
            </td>
            <td className="py-3.5 px-4">
              {link.status === "PENDING" ? (
                <div className="flex items-center justify-end gap-2">
                  <ActionButton
                    variant="primary"
                    size="sm"
                    disabled={approve.isPending}
                    onClick={() => approve.mutate(link.id)}
                  >
                    Approve
                  </ActionButton>
                  <ActionButton
                    variant="ghostDanger"
                    size="sm"
                    disabled={reject.isPending}
                    onClick={() => setRejecting(link)}
                  >
                    Reject
                  </ActionButton>
                </div>
              ) : (
                <span
                  className="block text-xs text-[#667085] max-w-[200px] truncate text-right"
                  title={link.decisionReason ?? undefined}
                >
                  {link.decisionReason ?? "—"}
                </span>
              )}
            </td>
          </tr>
        ))}
      </TableShell>

      <Modal
        opened={Boolean(rejecting)}
        onClose={reject.isPending ? () => undefined : closeReject}
        centered
        radius="lg"
        size="sm"
        overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
        transitionProps={{ transition: "pop", duration: 220 }}
        title={
          <span className="text-base font-semibold tracking-tight text-[#101828]">
            Reject Onboarding
          </span>
        }
        classNames={{
          header: "!border-b !border-gray-100 !pb-3",
          body: "!pt-4",
        }}
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[#667085]">
            Rejecting{" "}
            <span className="font-semibold text-[#101828]">
              {rejecting?.financier.name}
            </span>
            &apos;s request to onboard{" "}
            <span className="font-semibold text-[#101828]">
              {rejecting?.warehouse.name}
            </span>
            . They&apos;ll be notified with your reason.
          </p>
          <Textarea
            label="Reason"
            withAsterisk
            placeholder="Why this onboarding is being declined…"
            minRows={3}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
            classNames={textareaClasses}
          />
          <div className="flex items-center justify-end gap-3">
            <ActionButton
              variant="subtle"
              onClick={closeReject}
              disabled={reject.isPending}
            >
              Cancel
            </ActionButton>
            <ActionButton
              variant="dangerSolid"
              disabled={!reason.trim() || reject.isPending}
              onClick={() => {
                if (!rejecting || !reason.trim()) return;
                reject.mutate(
                  { id: rejecting.id, reason: reason.trim() },
                  { onSuccess: closeReject },
                );
              }}
            >
              {reject.isPending ? "Rejecting…" : "Reject Request"}
            </ActionButton>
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
