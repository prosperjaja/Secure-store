"use client";

import { useRouter } from "next/navigation";
import {
  Buildings2,
  Money,
  People,
  ReceiptItem,
  Unlock,
} from "iconsax-reactjs";

import { Lien } from "@/src/api/types/collateral";
import { formatUnit } from "../request-withdrawal/fee-utils";
import {
  ActionButton,
  DrawerShell,
  PILL,
  PillStyle,
  SectionCard,
  StatusPill,
} from "../shared/collateral-ui";
import { StatTile } from "../shared/analytics-ui";

const STATUS_PILLS: Record<string, PillStyle> = {
  ACTIVE: PILL.green("Active"),
  PARTIALLY_RELEASED: PILL.amber("Partially Released"),
  RELEASED: PILL.gray("Released"),
  FORCE_RELEASED: PILL.red("Force Released"),
};

const naira = (v?: string | null) => {
  const n = Number(v);
  if (v == null || Number.isNaN(n)) return "—";
  if (n >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  return `₦${n.toLocaleString()}`;
};

const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-4 px-3.5 py-2.5">
    <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider pt-0.5">
      {label}
    </span>
    <span className="text-sm font-medium text-[#101828] text-right min-w-0">
      {value}
    </span>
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
      } — held against ${lien.client.name}`}
      icon={<Money size={20} color="#fff" variant="Bold" />}
      onClose={onClose}
      footer={
        <>
          <ActionButton variant="subtle" onClick={onClose}>
            Close
          </ActionButton>
          <ActionButton
            variant="primary"
            onClick={() => {
              onClose();
              router.push("/pledge-requests");
            }}
          >
            <Unlock size={15} color="#fff" />
            Release requests
          </ActionButton>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-2.5">
        <StatTile
          label="Still held"
          value={`${lien.remainingQuantity} ${unit}`}
          sub={`of ${lien.quantity} ${unit} originally`}
          tone="violet"
          icon={<ReceiptItem size={16} color="#fff" variant="Bold" />}
        />
        <StatTile
          label="Current value"
          value={naira(lien.currentValuation)}
          sub="At today's market price"
          tone="amber"
          icon={<Money size={16} color="#fff" variant="Bold" />}
        />
      </div>

      {/* Release progress */}
      {released > 0 && (
        <SectionCard
          icon={<Unlock size={16} color="currentColor" variant="Bold" />}
          iconColor="#0E9384"
          iconBg="bg-[#F0FDF9]"
          tint="bg-white"
          ring="ring-[#E4E7EC]"
          title="Released so far"
          subtitle="Volume you've already let go through approved release requests."
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-bold text-[#0E9384] tabular-nums">
                {released.toLocaleString()} {unit}
              </span>
              <span className="text-xs text-[#667085]">
                {releasedPct}% of the original lien
              </span>
            </div>
            <span className="h-2 rounded-full bg-[#F2F4F7] overflow-hidden">
              <span
                className="block h-full rounded-full bg-[#0E9384]"
                style={{ width: `${Math.min(100, releasedPct)}%` }}
              />
            </span>
          </div>
        </SectionCard>
      )}

      <SectionCard
        icon={<People size={16} color="currentColor" variant="Bold" />}
        iconColor="#5925DC"
        iconBg="bg-[#F4F3FF]"
        tint="bg-white"
        ring="ring-[#E4E7EC]"
        title="Collateral"
      >
        <div className="rounded-xl border border-gray-100 bg-white divide-y divide-gray-100">
          <Row label="Borrower" value={lien.client.name} />
          <Row
            label="Receipt"
            value={
              <span className="font-mono text-xs tracking-wide">
                {lien.receipt.receiptNumber}
              </span>
            }
          />
          <Row
            label="Commodity"
            value={`${lien.receipt.commodity}${
              lien.receipt.grade ? ` · ${lien.receipt.grade}` : ""
            }`}
          />
          <Row
            label="Warehouse"
            value={
              <span className="inline-flex items-center gap-1.5">
                <Buildings2 size={13} color="#98A2B3" />
                {lien.warehouse.name}
              </span>
            }
          />
          <Row label="Lien placed" value={formatDate(lien.placedAt)} />
          {lien.releasedAt ? (
            <Row label="Fully released" value={formatDate(lien.releasedAt)} />
          ) : null}
          <Row
            label="Status"
            value={
              <StatusPill
                style={STATUS_PILLS[lien.status] ?? STATUS_PILLS.ACTIVE}
              />
            }
          />
        </div>
      </SectionCard>

      {/* Where the next action lives */}
      <div className="rounded-xl ring-1 ring-[#E0DDFF]/70 bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)] p-3.5">
        <p className="text-xs text-[#475467] leading-relaxed">
          <span className="font-semibold text-[#101828]">
            A lien can&apos;t be lifted from here.
          </span>{" "}
          When {lien.client.name} repays, they raise a release request and it
          lands in your Release Requests inbox for approval. That approval is
          what frees the commodities.
        </p>
      </div>
    </DrawerShell>
  );
};
