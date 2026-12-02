import clsx from "clsx";
import { ReactNode } from "react";

/*
 * An example warehouse receipt, drawn the way the app shows one: who owns
 * it, what it is, how much of it is free, and its history. Plain markup
 * with no state, so the journey on "How it works" can drive it.
 */

export type ReceiptTone = "success" | "warning" | "financed";

export type LedgerLine = { date: string; text: string; by: string };

const PILL: Record<ReceiptTone, string> = {
  success: "bg-success-50 text-success-700 ring-success-200/70",
  warning: "bg-warning-50 text-warning-700 ring-warning-200/70",
  financed: "bg-financed-50 text-financed-700 ring-financed-500/20",
};

const DOT: Record<ReceiptTone, string> = {
  success: "bg-success-500",
  warning: "bg-warning-500",
  financed: "bg-financed-500",
};

/** A numbered pin tying a part of the receipt to its explanation. */
export const Marker = ({ n, className }: { n: number; className?: string }) => (
  <span
    aria-hidden
    className={clsx(
      "inline-flex size-[18px] shrink-0 items-center justify-center rounded-full bg-brand-900 font-mono text-[10px] font-medium text-white",
      className,
    )}
  >
    {n}
  </span>
);

const Row = ({
  label,
  marker,
  children,
}: {
  label: string;
  marker?: number;
  children: ReactNode;
}) => (
  <div className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] gap-4 py-3 text-[14px] sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]">
    <dt className="flex items-center gap-2 text-gray-500">
      {marker !== undefined && <Marker n={marker} />}
      {label}
    </dt>
    <dd className="min-w-0 font-medium text-gray-900">{children}</dd>
  </div>
);

export const ReceiptCard = ({
  status,
  free,
  pending = 0,
  liened = 0,
  grade = "Grade 2",
  ledger,
  markers = false,
  className,
}: {
  status: { label: string; tone: ReceiptTone };
  /** Tonnes of the 100 that are free to use; the rest is pending or liened. */
  free: number;
  pending?: number;
  liened?: number;
  grade?: string;
  /** Newest first. */
  ledger: LedgerLine[];
  /** Number each part, for the annotated receipt. */
  markers?: boolean;
  className?: string;
}) => {
  const n = (i: number) => (markers ? i : undefined);
  const held = 100 - free - pending - liened;
  return (
    <div
      className={clsx(
        "overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0_32px_64px_-40px_rgba(6,36,30,0.35)]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-gray-500">
            Warehouse receipt
          </p>
          <p className="mt-1 font-mono text-[16px] font-medium text-gray-900">
            WR-2026-00142
          </p>
        </div>
        <span
          className={clsx(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ring-1 ring-inset",
            PILL[status.tone],
          )}
        >
          <span className={clsx("size-1.5 rounded-full", DOT[status.tone])} />
          {status.label}
        </span>
      </div>

      <dl className="divide-y divide-gray-100 px-5 sm:px-6">
        <Row label="Issued to" marker={n(1)}>
          Amina Bello
        </Row>
        <Row label="Commodity" marker={n(2)}>
          White maize · {grade}
          {markers && (
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              {["Moisture 12.8%", "Foreign matter 0.9%", "Broken 2.1%"].map(
                (m) => (
                  <span
                    key={m}
                    className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[11.5px] font-normal text-gray-600"
                  >
                    {m}
                  </span>
                ),
              )}
            </span>
          )}
        </Row>
        <Row label="Quantity" marker={n(3)}>
          <span className="tabular-nums">100.000 MT</span>
        </Row>
        <Row label="Held at" marker={n(4)}>
          Kano Central Store · Bay 3
        </Row>
        <Row label="Status" marker={n(5)}>
          <span className="flex h-1.5 overflow-hidden rounded-full bg-gray-100">
            <span
              className="h-full bg-brand-500 transition-[width] duration-700 ease-out"
              style={{ width: `${free}%` }}
            />
            <span
              className="h-full bg-warning-400 transition-[width] duration-700 ease-out"
              style={{ width: `${pending}%` }}
            />
            <span
              className="h-full bg-financed-500 transition-[width] duration-700 ease-out"
              style={{ width: `${liened}%` }}
            />
          </span>
          <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-normal text-gray-600 tabular-nums">
            {held > 0 && <span>Awaiting approval</span>}
            {free > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-brand-500" />
                {free} MT free
              </span>
            )}
            {pending > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-warning-400" />
                {pending} MT pledge pending
              </span>
            )}
            {liened > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-financed-500" />
                {liened} MT under lien to Harvest Bank
              </span>
            )}
          </span>
        </Row>
      </dl>

      <div className="border-t border-gray-100 bg-gray-50/70 px-5 py-4 sm:px-6">
        <p className="flex items-center gap-2 text-[12px] font-medium text-gray-500">
          {markers && <Marker n={6} />}
          History
        </p>
        <ol className="mt-3 flex flex-col gap-2.5">
          {ledger.map((line, i) => (
            <li
              key={line.text}
              className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3 text-[13px]"
            >
              <span className="font-mono text-[12px] leading-5 text-gray-400 tabular-nums">
                {line.date}
              </span>
              <span className="min-w-0 leading-5">
                <span className={i === 0 ? "text-gray-900" : "text-gray-600"}>
                  {line.text}
                </span>
                <span className="text-gray-400"> · {line.by}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};
