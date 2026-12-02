"use client";

import { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CopyButton, Tooltip } from "@mantine/core";
import { Copy, Money, TickCircle, Unlock } from "iconsax-reactjs";

import { Lien } from "@/src/api/types/collateral";
import { formatDate, formatQty, formatUnit } from "@/src/lib/format";
import { DrawerShell } from "../shared/collateral-ui";
import { formatNaira } from "../financier-dashboard/money";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { brand, gray } from "../ui/tokens";

const Row = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-start justify-between gap-4 px-4 py-2.5">
    <dt className="shrink-0 text-sm text-gray-500">{label}</dt>
    <dd className="min-w-0 text-right text-sm font-medium text-gray-900">
      {value}
    </dd>
  </div>
);

const Figure = ({
  label,
  value,
  caption,
}: {
  label: string;
  value: string;
  caption: string;
}) => (
  <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-gray-200 bg-white p-4">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="text-xl font-semibold text-gray-900 tabular-nums">
      {value}
    </span>
    <span className="text-xs text-gray-500">{caption}</span>
  </div>
);

/**
 * A single lien, in full. There is no action to take on a lien directly —
 * it is created when a pledge is accepted and lifted only through a release
 * request the client raises. The drawer therefore explains where the next
 * move lives rather than offering a button that would fail.
 */
export const LienDetailDrawer = ({
  lien,
  onClose,
}: {
  lien: Lien;
  onClose: () => void;
}) => {
  const router = useRouter();
  const unit = formatUnit(lien.receipt.unit);
  const released = Number(lien.quantity) - Number(lien.remainingQuantity);
  const releasedPct =
    Number(lien.quantity) > 0
      ? Math.round((released / Number(lien.quantity)) * 100)
      : 0;

  return (
    <DrawerShell
      eyebrow="Lien"
      title={lien.receipt.receiptNumber}
      subtitle={`${lien.receipt.commodity}${
        lien.receipt.grade ? ` · ${lien.receipt.grade}` : ""
      }, held against ${lien.client.name}`}
      icon={<Money size={20} color="#fff" />}
      onClose={onClose}
      footer={
        <>
          <Button variant="default" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            leftSection={<Unlock size={16} color="#fff" />}
            onClick={() => {
              onClose();
              router.push("/pledge-requests");
            }}
          >
            Release requests
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Figure
          label="Still held"
          value={`${formatQty(lien.remainingQuantity)} ${unit}`}
          caption={`of ${formatQty(lien.quantity)} ${unit} originally`}
        />
        <Figure
          label="Current value"
          value={formatNaira(lien.currentValuation)}
          caption="At today's market price"
        />
      </div>

      {released > 0 && (
        <section className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold text-gray-900">
              Released so far
            </h3>
            <span className="text-xs text-gray-500">
              {releasedPct}% of the original lien
            </span>
          </div>
          <span className="text-lg font-semibold text-gray-900 tabular-nums">
            {formatQty(released)} {unit}
          </span>
          <span className="h-1.5 overflow-hidden rounded-full bg-gray-100">
            <span
              className="block h-full rounded-full bg-brand-600"
              style={{ width: `${Math.min(100, releasedPct)}%` }}
            />
          </span>
          <p className="text-xs text-gray-500">
            Volume already let go through approved release requests.
          </p>
        </section>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <h3 className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900">
          Collateral
        </h3>
        <dl className="divide-y divide-gray-100">
          <Row label="Borrower" value={lien.client.name} />
          <Row
            label="Receipt"
            value={<span className="tabular-nums">{lien.receipt.receiptNumber}</span>}
          />
          <Row
            label="Commodity"
            value={`${lien.receipt.commodity}${
              lien.receipt.grade ? ` · ${lien.receipt.grade}` : ""
            }`}
          />
          <Row label="Warehouse" value={lien.warehouse.name} />
          <Row label="Lien placed" value={formatDate(lien.placedAt)} />
          {lien.releasedAt ? (
            <Row label="Fully released" value={formatDate(lien.releasedAt)} />
          ) : null}
          <Row label="Status" value={<StatusBadge status={lien.status} />} />
          <Row
            label="Lien ID"
            value={
              <span className="inline-flex items-center gap-1.5">
                <span className="break-all font-mono text-xs text-gray-700">
                  {lien.id}
                </span>
                <CopyButton value={lien.id} timeout={1500}>
                  {({ copied, copy }) => (
                    <Tooltip label={copied ? "Copied" : "Copy lien ID"} withArrow>
                      <button
                        type="button"
                        onClick={copy}
                        aria-label="Copy lien ID"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-gray-100"
                      >
                        {copied ? (
                          <TickCircle size={14} color={brand[600]} />
                        ) : (
                          <Copy size={14} color={gray[500]} />
                        )}
                      </button>
                    </Tooltip>
                  )}
                </CopyButton>
              </span>
            }
          />
        </dl>
      </section>

      <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
        <span className="font-medium text-gray-900">
          A lien can&apos;t be lifted from here.
        </span>{" "}
        When {lien.client.name} repays, they raise a release request and it
        lands in your release requests for approval. That approval is what
        frees the commodities.
      </p>
    </DrawerShell>
  );
};
