"use client";

import { Suspense, useMemo, useState } from "react";
import { WithdrawalOverviewCards } from "@/src/components/withdrawal-management/overview-cards";
import { WithdrawalRequestsTable } from "@/src/components/withdrawal-management/withdrawal-requests-table";
import { Modal } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useSearchParams } from "next/navigation";

import { Page, PageHeader, Toolbar } from "@/src/components/ui/page";
import { SearchField } from "@/src/components/ui/filters";
import { Button } from "@/src/components/ui/mantine/button";
import { PillTabs } from "@/src/components/shared/collateral-ui";
import { formatDate, formatQty, formatQtyUnit } from "@/src/lib/format";

import { useWmWithdrawals } from "@/src/hooks/wm/use-wm-withdrawals";
import { useWmWithdrawalsStats } from "@/src/hooks/wm/use-wm-withdrawals-stats";
import { useCancelPendingWithdrawal } from "@/src/hooks/withdrawals/use-cancel-pending-withdrawal";
import { WithdrawalDetailDrawer } from "@/src/components/withdrawal-management/withdrawal-detail-modal";
import { useUrlParam } from "@/src/hooks/use-url-param";
import { WmWithdrawal } from "@/src/api/types/wm";

type Tab = "all" | "pending" | "approved" | "completed";

const fmtDate = formatDate;

const toRow = (w: WmWithdrawal) => ({
  id: w.id,
  receiptId:
    w.receiptNumber ??
    w.withdrawalNumber ??
    w.withdrawalCode ??
    w.reference ??
    w.id,
  name: w.clientName ?? w.name ?? w.clientCode ?? "—",
  commodity: w.commodity ?? "—",
  quantity: formatQty(w.quantity),
  netWeight:
    typeof w.netWeightMt === "number"
      ? `${w.netWeightMt}mt`
      : w.unit && w.quantity != null
      ? formatQtyUnit(w.quantity, w.unit)
      : "—",
  grade: w.grade ?? "—",
  requestDate: fmtDate(w.requestedAt ?? w.requestDate ?? w.createdAt),
  // Raw timestamp threaded down so the row can compute the 30-min
  // PENDING_PAYMENT TTL hint without re-parsing the localised string.
  requestedAtIso: w.requestedAt ?? w.requestDate ?? w.createdAt ?? null,
  status: w.status ?? undefined,
});

const TAB_VALUES: Tab[] = ["all", "pending", "approved", "completed"];
const parseTab = (raw: string | null): Tab => {
  if (raw && (TAB_VALUES as string[]).includes(raw)) return raw as Tab;
  return "all";
};

/**
 * `useSearchParams()` (used inside `WithdrawalManagementPageInner` to read the
 * `?tab=` / `?search=` deep-link state) requires a Suspense boundary above it
 * for Next.js's static prerender to succeed — otherwise the build fails with
 * "useSearchParams() should be wrapped in a suspense boundary". Wrap the
 * actual page contents in Suspense and export that as the route default.
 */
export default function WithdrawalManagementPage() {
  return (
    <Suspense fallback={null}>
      <WithdrawalManagementPageInner />
    </Suspense>
  );
}

function WithdrawalManagementPageInner() {
  // Read deep-link state from URL — lets surfaces like the client-detail
  // "Action needed" button drop the WM straight onto the right tab with the
  // search pre-filled for that client.
  const searchParams = useSearchParams();
  const initialTab = parseTab(searchParams.get("tab"));
  const initialSearch = searchParams.get("search") ?? "";

  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  // `?id=<id>` opens a withdrawal: notifications and shared links land here.
  const [selectedWithdrawalId, setSelectedWithdrawalId, closeWithdrawal] =
    useUrlParam("id");
  // Cancel-confirmation state. We hold the id of the row the WM clicked
  // "Cancel request" on so the modal can preview which one is about to be
  // killed before the hit fires.
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const cancelMutation = useCancelPendingWithdrawal();

  const statsQuery = useWmWithdrawalsStats();
  // "approved" is a UI-only tab — the backend's `tab` param only knows
  // all/pending/completed, so we translate to the real status filter.
  // The list endpoint accepts `status` directly per WmWithdrawalListParams.
  const isApprovedTab = activeTab === "approved";
  const { data, isLoading, isError, refetch } = useWmWithdrawals({
    tab: isApprovedTab ? undefined : activeTab,
    status: isApprovedTab ? "APPROVED" : undefined,
    search: debouncedSearch || undefined,
    page,
    limit: 10,
  });

  const rows = useMemo(() => (data?.items ?? []).map(toRow), [data]);

  const tabCount = (tab: Tab): number | undefined => {
    const s = statsQuery.data;
    if (!s) return undefined;
    if (tab === "all") return s.all ?? s.total;
    if (tab === "pending") return s.pending;
    if (tab === "approved") return s.approved;
    return s.completed;
  };

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: "all", label: "All", count: tabCount("all") },
    { key: "pending", label: "Pending", count: tabCount("pending") },
    { key: "approved", label: "Awaiting dispatch", count: tabCount("approved") },
    { key: "completed", label: "Completed", count: tabCount("completed") },
  ];

  return (
    <Page>
      <PageHeader
        eyebrow="Warehouse desk"
        title="Withdrawal management"
        description="Review withdrawal requests, follow approvals and dispatch released commodity."
      />

      <WithdrawalOverviewCards
        stats={statsQuery.data}
        loading={statsQuery.isLoading}
      />

      <section className="flex flex-col gap-3">
        <Toolbar
          actions={
            <SearchField
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search receipt, client or commodity"
            />
          }
        >
          <PillTabs
            tabs={TABS}
            active={activeTab}
            onChange={(k) => {
              setActiveTab(k);
              setPage(1);
            }}
            layoutId="wm-withdrawal-tabs"
          />
        </Toolbar>

        <WithdrawalRequestsTable
          requests={rows}
          loading={isLoading}
          error={isError}
          onRetry={() => refetch()}
          filtered={search !== ""}
          meta={data?.meta}
          page={page}
          onPageChange={setPage}
          onView={(id) => setSelectedWithdrawalId(id)}
          onCancel={setCancelTargetId}
        />
      </section>

      <WithdrawalDetailDrawer
        withdrawalId={selectedWithdrawalId ?? null}
        onClose={closeWithdrawal}
      />

      {/* Cancel-confirmation — gates a destructive action behind one click
          and explains the BE behaviour ("receipt stays untouched") so the
          WM doesn't fear they're voiding the deposit too. */}
      <Modal
        opened={Boolean(cancelTargetId)}
        onClose={() => {
          if (cancelMutation.isPending) return;
          setCancelTargetId(null);
        }}
        centered
        size="md"
        radius="lg"
        withCloseButton={false}
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h3 className="text-base font-semibold text-gray-900">
              Cancel this withdrawal?
            </h3>
            <p className="text-sm text-gray-500">
              The request will be marked rejected and removed from the
              client&apos;s pending queue. The underlying receipt stays
              untouched — no ledger work happens for unconfirmed payments.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="default"
              onClick={() => setCancelTargetId(null)}
              disabled={cancelMutation.isPending}
            >
              Keep request
            </Button>
            <Button
              variant="danger"
              loading={cancelMutation.isPending}
              onClick={() => {
                if (!cancelTargetId) return;
                cancelMutation.mutate(
                  { id: cancelTargetId },
                  { onSuccess: () => setCancelTargetId(null) }
                );
              }}
            >
              Yes, cancel
            </Button>
          </div>
        </div>
      </Modal>
    </Page>
  );
}
