import clsx from "clsx";

/*
 * Product illustrations built from real UI vocabulary (receipt, statuses,
 * ledger lineage). HTML rather than raster so they stay crisp and on-token.
 * Sample values are illustrative, not customer data.
 */

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex items-center justify-between gap-6 text-[13px]">
    <span className="text-gray-500">{k}</span>
    <span className="font-medium text-gray-900 tabular-nums">{v}</span>
  </div>
);

const Pill = ({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: "success" | "financed" | "warning" | "neutral";
}) => (
  <span
    className={clsx(
      "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
      tone === "success" && "bg-success-50 text-success-700",
      tone === "financed" && "bg-financed-50 text-financed-700",
      tone === "warning" && "bg-warning-50 text-warning-700",
      tone === "neutral" && "bg-gray-100 text-gray-600"
    )}
  >
    <span
      aria-hidden
      className={clsx(
        "h-1.5 w-1.5 rounded-full",
        tone === "success" && "bg-success-500",
        tone === "financed" && "bg-financed-500",
        tone === "warning" && "bg-warning-500",
        tone === "neutral" && "bg-gray-400"
      )}
    />
    {children}
  </span>
);

/** A warehouse receipt as the platform issues it. */
export const ReceiptCard = ({
  className,
  status = "financed",
}: {
  className?: string;
  status?: "active" | "financed";
}) => (
  <div
    className={clsx(
      "w-[300px] rounded-2xl border border-gray-200 bg-white p-5 shadow-lg",
      className
    )}
  >
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-brand-700">
          Warehouse receipt
        </p>
        <p className="mt-1 text-sm font-semibold tabular-nums text-gray-900">
          WR-2026-ACB58669-A
        </p>
      </div>
      {status === "financed" ? (
        <Pill tone="financed">Under lien</Pill>
      ) : (
        <Pill tone="success">Active</Pill>
      )}
    </div>
    <div className="my-4 h-px bg-gray-100" />
    <div className="flex flex-col gap-2">
      <Row k="Commodity" v="White maize" />
      <Row k="Grade" v="Grade 2" />
      <Row k="Quantity" v="25 MT" />
      <Row k="Warehouse" v="Kano Central · Bay 3" />
      <Row k="Deposited" v="9 Jun 2026" />
    </div>
    {status === "financed" && (
      <div className="mt-4 flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-[12px]">
        <span className="text-gray-500">Lienholder</span>
        <span className="font-medium text-gray-800">Harvest Bank</span>
      </div>
    )}
  </div>
);

/** Ledger lineage: a partial pledge splits the receipt, nothing is lost. */
export const LedgerCard = ({ className }: { className?: string }) => (
  <div
    className={clsx(
      "w-[280px] rounded-2xl border border-gray-200 bg-white p-4 shadow-lg",
      className
    )}
  >
    <p className="text-[13px] font-semibold text-gray-900">Receipt lineage</p>
    <div className="mt-3 flex flex-col gap-2 text-[12px]">
      <div className="flex items-center justify-between rounded-lg border border-gray-200 px-2.5 py-2">
        <span className="tabular-nums text-gray-700">…58669 · 100 MT</span>
        <Pill tone="neutral">Split</Pill>
      </div>
      <div className="ml-4 flex items-center justify-between rounded-lg border border-gray-200 px-2.5 py-2">
        <span className="tabular-nums text-gray-700">…58669-A · 25 MT</span>
        <Pill tone="financed">Under lien</Pill>
      </div>
      <div className="ml-4 flex items-center justify-between rounded-lg border border-gray-200 px-2.5 py-2">
        <span className="tabular-nums text-gray-700">…58669-B · 75 MT</span>
        <Pill tone="success">Active</Pill>
      </div>
    </div>
  </div>
);

/** A pledge decision as a financier sees it. */
export const PledgeCard = ({ className }: { className?: string }) => (
  <div
    className={clsx(
      "w-[280px] rounded-2xl border border-gray-200 bg-white p-4 shadow-lg",
      className
    )}
  >
    <div className="flex items-center justify-between">
      <p className="text-[13px] font-semibold text-gray-900">Pledge request</p>
      <Pill tone="warning">Pending</Pill>
    </div>
    <div className="mt-3 flex flex-col gap-2">
      <Row k="Collateral" v="25 MT maize" />
      <Row k="Valuation" v="₦ 21,250,000" />
      <Row k="Expires in" v="6 days" />
    </div>
    <div className="mt-4 grid grid-cols-2 gap-2">
      <span className="inline-flex h-8 items-center justify-center rounded-lg border border-gray-300 text-[12px] font-medium text-gray-700">
        Decline
      </span>
      <span className="inline-flex h-8 items-center justify-center rounded-lg bg-brand-600 text-[12px] font-medium text-white">
        Accept · 2FA
      </span>
    </div>
  </div>
);
