"use client";

import { use, useMemo, useState } from "react";
import { TextInput, Menu } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useRouter } from "next/navigation";
import {
  ArrowLeft2,
  SearchNormal1,
  Calendar,
  Filter,
  CloseCircle,
} from "iconsax-reactjs";

import { ClientHeader } from "@/src/components/client-details/client-header";
import { ClientOverviewCards } from "@/src/components/client-details/client-overview-cards";
import { ReceiptsTable } from "@/src/components/client-details/receipts-table";
import { TransactionsTable } from "@/src/components/client-details/transactions-table";
import { ReceiptDetailModal } from "@/src/components/client-details/receipt-detail-modal";
import { ClientDetails } from "@/src/types/transaction";
import { Receipt } from "@/src/types/receipt";
import { useWmClient } from "@/src/hooks/wm/use-wm-client";
import { useWmClientReceipts } from "@/src/hooks/wm/use-wm-client-receipts";
import { useWmClientTransactions } from "@/src/hooks/wm/use-wm-client-transactions";
import { WmTransactionType } from "@/src/api/types/wm";
import {
  WmClientDetail,
  WmClientReceipt,
  wmClientCode,
  wmClientFullName,
  wmClientId,
} from "@/src/api/types/wm";

const fmtDate = (s?: string | null) => {
  if (!s) return "—";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
};

const toClientDetails = (c: WmClientDetail): ClientDetails => {
  const status = (c.status ?? "").toUpperCase();
  const stats = c.receiptStats ?? c.stats ?? {};
  return {
    id: wmClientId(c),
    name: wmClientFullName(c) || "Unnamed client",
    status:
      status === "ACTIVE"
        ? "active"
        : status === "PENDING"
        ? "pending"
        : "inactive",
    phoneNumber: c.phone ?? c.phoneNumber ?? "—",
    clientId: wmClientCode(c),
    occupation: c.occupation ?? (c.type as string) ?? "—",
    lastActivity: fmtDate(c.lastDepositAt ?? c.updatedAt),
    residentialAddress: c.residentialAddress ?? "—",
    activeReceipt: stats.active ?? stats.activeReceipts ?? c.activeReceipts ?? 0,
    totalReceipt:
      stats.total ?? stats.totalReceipts ?? c.totalReceipts ?? c.receiptsCount ?? 0,
    underLien: stats.liened ?? stats.underLien ?? 0,
    cancelled: stats.cancelled ?? 0,
    actionNeeded: c.actionNeeded
      ? {
          withdrawalDispatches: c.actionNeeded.withdrawalDispatches,
          total: c.actionNeeded.total,
        }
      : undefined,
  };
};

const parseGrade = (g?: string | number | null): number => {
  if (typeof g === "number") return g;
  if (typeof g === "string") {
    const m = g.match(/\d+/);
    if (m) return Number(m[0]);
  }
  return 0;
};

const toReceiptRow = (r: WmClientReceipt): Receipt => {
  const qty =
    typeof r.quantity === "number"
      ? r.quantity
      : typeof r.quantity === "string"
      ? Number(r.quantity) || 0
      : 0;
  return {
    id: r.receiptNumber ?? r.receiptCode ?? r.id,
    commodity: r.commodity ?? r.commodityName ?? "—",
    quantity: qty,
    netWeight:
      typeof r.netWeightMt === "number"
        ? `${r.netWeightMt}mt`
        : r.unit
        ? `${qty} ${r.unit}`
        : "—",
    grade: parseGrade(r.grade),
    dateIssued: fmtDate(r.dateIssued ?? r.createdAt),
    status: ((r.group ?? r.status) ?? "")
      .toString()
      .toLowerCase() as Receipt["status"],
  };
};

export default function ClientDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <ClientDetailsPageContent id={id} />;
}

function ClientDetailsPageContent({ id }: { id: string }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"receipts" | "transactions">(
    "receipts"
  );
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(
    null
  );
  const [txType, setTxType] = useState<WmTransactionType | "">("");
  const [txPage, setTxPage] = useState(1);

  const { data, isLoading, isError, refetch } = useWmClient(id);

  const receiptsQuery = useWmClientReceipts(id, {
    search: debouncedSearch || undefined,
    page,
    limit: 10,
  });

  const transactionsQuery = useWmClientTransactions(
    activeTab === "transactions" ? id : null,
    { type: txType || undefined, page: txPage, limit: 10 }
  );

  const client = useMemo(
    () => (data ? toClientDetails(data) : null),
    [data]
  );

  const receiptRows = useMemo(
    () => (receiptsQuery.data?.items ?? []).map(toReceiptRow),
    [receiptsQuery.data]
  );

  const receiptRowIds = useMemo(
    () => (receiptsQuery.data?.items ?? []).map((r) => r.id),
    [receiptsQuery.data]
  );

  if (isLoading) {
    return (
      <div className="flex flex-col p-6 gap-5">
        <div className="h-32 rounded-2xl bg-white border border-gray-100 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-gray-100 animate-pulse"
            />
          ))}
        </div>
        <div className="h-96 rounded-2xl bg-white border border-gray-100 animate-pulse" />
      </div>
    );
  }

  if (isError || !client) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-10 flex flex-col items-center gap-3 max-w-sm text-center">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#FEF3F2] ring-1 ring-inset ring-[#B42318]/15">
            <CloseCircle size={22} color="#D92D20" variant="Bold" />
          </span>
          <p className="text-sm font-semibold text-[#101828]">
            Couldn&apos;t load this client
          </p>
          <p className="text-xs text-[#667085]">
            Something went wrong fetching this profile.
          </p>
          <button
            onClick={() => refetch()}
            className="mt-1 inline-flex items-center h-9 px-4 text-sm font-semibold text-white rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] hover:opacity-95 shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] cursor-pointer"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const TABS: { key: "receipts" | "transactions"; label: string }[] = [
    { key: "receipts", label: "Registered receipt" },
    { key: "transactions", label: "Transaction report" },
  ];

  return (
    <div className="flex flex-col min-w-0 p-6 gap-5 overflow-x-hidden">
      <button
        type="button"
        onClick={() => router.push("/clients")}
        className="group inline-flex items-center self-start gap-2 h-9 pl-1.5 pr-3.5 rounded-full text-xs font-semibold tracking-tight text-[#5925DC] bg-[#F4F3FF]/80 backdrop-blur ring-1 ring-inset ring-[#E0DDFF] hover:bg-[#EEF2FF] hover:text-[#3F1C99] hover:ring-[#C7C0FF] transition-all cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
      >
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white ring-1 ring-inset ring-[#E0DDFF] text-[#5925DC] shadow-[0_1px_2px_rgba(89,37,220,0.12)] group-hover:-translate-x-0.5 group-hover:ring-[#C7C0FF] transition-all">
          <ArrowLeft2 size={12} color="currentColor" variant="Bold" />
        </span>
        Back to clients
      </button>

      <ClientHeader client={client} />

      <ClientOverviewCards
        activeReceipt={client.activeReceipt}
        totalReceipt={client.totalReceipt}
        underLien={client.underLien}
        cancelled={client.cancelled}
      />

      <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-6">
          {/* Segmented tabs */}
          <div className="inline-flex items-center gap-1 bg-[#F2F4F7] rounded-xl p-1 w-fit">
            {TABS.map((t) => {
              const on = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`px-5 py-1.5 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                    on
                      ? "bg-white text-[#101828] shadow-sm ring-1 ring-black/[0.04]"
                      : "text-[#667085] hover:text-[#344054]"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <TextInput
              placeholder="Search receipt"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              rightSection={<SearchNormal1 size={16} color="#667085" />}
              classNames={{
                root: "w-full sm:w-72",
                input: "!h-10 !rounded-lg",
              }}
            />

            <Menu
              shadow="lg"
              width={170}
              radius="md"
              position="bottom-end"
              transitionProps={{ transition: "pop", duration: 150 }}
              classNames={{
                dropdown:
                  "!p-1.5 !border !border-gray-100 !shadow-[0_16px_40px_-16px_rgba(16,24,40,0.28)]",
                item: "!rounded-lg !text-sm !font-medium !text-[#344054] hover:!bg-[#F4F3FF] hover:!text-[#5925DC]",
              }}
            >
              <Menu.Target>
                <button className="inline-flex items-center gap-2 px-3.5 h-10 text-sm font-semibold text-[#344054] hover:bg-gray-50 rounded-lg border border-[#D0D5DD] cursor-pointer bg-white transition-colors">
                  <Calendar size={16} color="#667085" />
                  Last 2 months
                </button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item>Last 7 days</Menu.Item>
                <Menu.Item>Last month</Menu.Item>
                <Menu.Item>Last 2 months</Menu.Item>
              </Menu.Dropdown>
            </Menu>

            <button className="inline-flex items-center gap-2 px-3.5 h-10 cursor-pointer text-sm font-semibold text-[#344054] hover:bg-gray-50 rounded-lg border border-[#D0D5DD] bg-white transition-colors">
              <Filter size={16} color="#667085" />
              Filter
            </button>
          </div>
        </div>

        {activeTab === "receipts" && (
          <ReceiptsTable
            receipts={receiptRows}
            rowIds={receiptRowIds}
            loading={receiptsQuery.isLoading}
            meta={receiptsQuery.data?.meta}
            page={page}
            onPageChange={setPage}
            onView={setSelectedReceiptId}
          />
        )}

        {activeTab === "transactions" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              {(
                [
                  ["", "All"],
                  ["DEPOSIT", "Deposit"],
                  ["WITHDRAWAL", "Withdrawal"],
                  ["LOAN", "Loan"],
                  ["TRADE", "Trade"],
                ] as [WmTransactionType | "", string][]
              ).map(([value, label]) => (
                <button
                  key={label}
                  onClick={() => {
                    setTxType(value);
                    setTxPage(1);
                  }}
                  className={`px-3.5 h-9 text-sm font-semibold rounded-lg border transition-all cursor-pointer ${
                    txType === value
                      ? "bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] text-white border-transparent shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)]"
                      : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F4F3FF] hover:text-[#5925DC]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {transactionsQuery.isError ? (
              <div className="py-16 text-center text-sm text-[#B42318]">
                Couldn&apos;t load transactions.{" "}
                <button
                  className="underline"
                  onClick={() => transactionsQuery.refetch()}
                >
                  Retry
                </button>
              </div>
            ) : (
              <TransactionsTable
                transactions={transactionsQuery.data?.items ?? []}
                loading={transactionsQuery.isLoading}
                meta={transactionsQuery.data?.meta}
                page={txPage}
                onPageChange={setTxPage}
              />
            )}
          </div>
        )}
      </div>

      <ReceiptDetailModal
        receiptId={selectedReceiptId}
        onClose={() => setSelectedReceiptId(null)}
      />
    </div>
  );
}
