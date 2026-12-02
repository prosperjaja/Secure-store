"use client";

import { useEffect, useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { TaskSquare } from "iconsax-reactjs";

import { useDrawerContext } from "@/src/components/providers/drawer-provider";
import {
  ADMIN_RECEIPT_STATUS_LABELS,
  AdminReceipt,
  AdminReceiptApprovalStatus,
  AdminReceiptStatus,
} from "@/src/api/types/admin-receipts";
import { MAX_PAGE_SIZE } from "@/src/api/types/common";
import { useAdminReceipts } from "@/src/hooks/admin-receipts/use-admin-receipts";
import { useAdminReceipt } from "@/src/hooks/admin-receipts/use-admin-receipt";
import { useUrlParam } from "@/src/hooks/use-url-param";
import { useAdminReceiptStats } from "@/src/hooks/admin-receipts/use-admin-receipt-stats";
import { usePendingApprovals } from "@/src/hooks/admin-receipts/use-pending-approvals";
import { PillTabs } from "@/src/components/shared/collateral-ui";
import { Button } from "@/src/components/ui/mantine/button";
import { Card, Page, PageHeader, Toolbar } from "@/src/components/ui/page";
import {
  ClearFilters,
  FilterMenu,
  SearchField,
} from "@/src/components/ui/filters";
import { resolveStatus } from "@/src/components/ui/status-badge";

import {
  PendingApprovalRow,
  ReceiptApprovalDrawer,
} from "./receipt-approval-drawer";
import { ReceiptDetailsModal } from "./receipt-details-modal";
import { ReceiptOverviewCards } from "./receipt-overview-cards";
import { ReceiptTable } from "./receipt-table";
import { notifyInfo } from "../../../lib/notifications";

type ApprovalTab = "ALL" | AdminReceiptApprovalStatus;

const APPROVAL_TAB_LABEL: Record<ApprovalTab, string> = {
  ALL: "All",
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  ...(Object.keys(ADMIN_RECEIPT_STATUS_LABELS) as AdminReceiptStatus[]).map(
    (value) => ({ value, label: resolveStatus(value).label }),
  ),
];

const PAGE_LIMIT = 10;

/** `?tab=` presets used by the dashboard's receipt-status card. */
const TAB_TO_STATUS: Record<string, AdminReceiptStatus> = {
  active: "ACTIVE",
  liened: "LIEN",
  cancelled: "CANCELLED",
};
/** What a queued request asks for, for "Next up". */
const requestKind = (r: AdminReceipt) => {
  const kind = String(r.request?.kind ?? "").toUpperCase();
  if (kind === "WITHDRAWAL") return "withdrawal";
  if (kind === "LOAN") return "loan";
  if (kind === "TRADE") return "trade";
  return "deposit";
};

/** How many queued requests to show inline before "View all". */
const QUEUE_PREVIEW = 3;

export const TenantAdminReceiptManagement = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [status, setStatus] = useState<AdminReceiptStatus | "">("");
  const [approvalTab, setApprovalTab] = useState<ApprovalTab>("ALL");
  const [page, setPage] = useState(1);

  // Read the preset once on mount. `window.location` rather than
  // `useSearchParams` so the route page needs no Suspense boundary.
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    const preset = tab ? TAB_TO_STATUS[tab.toLowerCase()] : undefined;
    if (preset) setStatus(preset);
  }, []);

  // `?receipt=<id>` opens a receipt, and `?withdrawal=<id>` the receipt that
  // withdrawal holds: notifications and shared links land here.
  const [receiptParam, setReceiptParam, closeReceiptParam] =
    useUrlParam("receipt");
  const [withdrawalParam, setWithdrawalParam] = useUrlParam("withdrawal");
  /** The row clicked, so its modal opens without waiting for a fetch. */
  const [clickedReceipt, setClickedReceipt] = useState<AdminReceipt | null>(
    null,
  );
  const linkedReceipt = useAdminReceipt(
    receiptParam && clickedReceipt?.id !== receiptParam ? receiptParam : null,
  );
  const selectedReceipt = receiptParam
    ? clickedReceipt?.id === receiptParam
      ? clickedReceipt
      : (linkedReceipt.data ?? null)
    : null;
  const isDetailsOpen = Boolean(selectedReceipt);

  const params = useMemo(
    () => ({
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      ...(status ? { status } : {}),
      ...(approvalTab !== "ALL" ? { approvalStatus: approvalTab } : {}),
      page,
      limit: PAGE_LIMIT,
    }),
    [debouncedSearch, status, approvalTab, page],
  );

  const receipts = useAdminReceipts(params);
  // The queue's oldest page, for the preview, "approve and next" and
  // withdrawal links; the drawer pages through the rest (B-19).
  const pending = usePendingApprovals({ page: 1, limit: MAX_PAGE_SIZE });
  const overviewStats = useAdminReceiptStats();

  const items = receipts.data?.items ?? [];
  const meta = receipts.data?.meta;
  // Legacy inline counts (kept as a fallback for the overview cards).
  const legacyStats = receipts.data?.stats;
  const pendingItems = pending.data?.items ?? [];
  const pendingCount = pending.data?.meta?.total ?? 0;

  const hasActiveFilters =
    Boolean(debouncedSearch.trim()) || Boolean(status) || approvalTab !== "ALL";
  // Backend sometimes returns only `total` + `limit`; derive totalPages so
  // the pagination control still shows when there's more than one page.
  const totalPages =
    meta?.totalPages ??
    (typeof meta?.total === "number" && meta.total > 0
      ? Math.max(1, Math.ceil(meta.total / PAGE_LIMIT))
      : 1);

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setApprovalTab("ALL");
    setPage(1);
  };

  const openDetails = (receipt: AdminReceipt) => {
    setClickedReceipt(receipt);
    setReceiptParam(receipt.id);
  };

  const closeDetails = () => {
    closeReceiptParam();
    setClickedReceipt(null);
  };

  // A link to a receipt that can't be loaded (gone, or not this tenant's)
  // just leaves the list showing.
  useEffect(() => {
    if (linkedReceipt.isError) setReceiptParam(null, { replace: true });
  }, [linkedReceipt.isError, setReceiptParam]);

  // A withdrawal link: open the receipt it holds, once the queue has loaded.
  useEffect(() => {
    if (!withdrawalParam || pending.isLoading) return;
    const row = (pending.data?.items ?? []).find(
      (r) => r.request?.id === withdrawalParam,
    );
    setWithdrawalParam(null, { replace: true });
    if (row) {
      setClickedReceipt(row);
      setReceiptParam(row.id, { replace: true });
    }
  }, [
    withdrawalParam,
    pending.isLoading,
    pending.data,
    setWithdrawalParam,
    setReceiptParam,
  ]);

  // Approve and next: after a decision, the next request in the queue
  // opens, skipping ones another administrator has to approve. When the
  // queue is empty, the modal closes and says so.
  const inQueue = Boolean(
    selectedReceipt && pendingItems.some((r) => r.id === selectedReceipt.id),
  );
  const nextPending = inQueue
    ? pendingItems.find(
        (r) => r.id !== selectedReceipt?.id && !r.selfApprovalBlocked,
      )
    : undefined;
  const nextUpLabel = nextPending
    ? [nextPending.receiptNumber, requestKind(nextPending)]
        .filter(Boolean)
        .join(" · ")
    : null;
  const decideAndNext = () => {
    if (nextPending) {
      setClickedReceipt(nextPending);
      setReceiptParam(nextPending.id, { replace: true });
      return;
    }
    closeDetails();
    if (inQueue) {
      notifyInfo("Nothing else is waiting for your approval.", "Queue cleared");
    }
  };

  const handleViewFromDrawer = (receipt: AdminReceipt) => {
    closeDrawer();
    openDetails(receipt);
  };

  const openApprovalQueue = () => {
    openDrawer({
      title: "Pending approvals",
      component: (
        <ReceiptApprovalDrawer
          onClose={closeDrawer}
          onViewReceipt={handleViewFromDrawer}
        />
      ),
      size: "sm",
    });
  };

  const tabs = (Object.keys(APPROVAL_TAB_LABEL) as ApprovalTab[]).map(
    (key) => ({
      key,
      label: APPROVAL_TAB_LABEL[key],
      count: key === "PENDING" && pendingCount > 0 ? pendingCount : undefined,
    }),
  );

  return (
    <Page>
      <PageHeader
        eyebrow="Tenant admin"
        title="Receipt management"
        description="Approve new deposits and in-flight withdrawal and loan requests, and audit every receipt issued across your warehouses."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={openApprovalQueue}
            disabled={pending.isLoading}
            leftSection={<TaskSquare size={16} color="#fff" />}
            rightSection={
              pendingCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 text-xs font-semibold tabular-nums">
                  {pendingCount}
                </span>
              ) : undefined
            }
          >
            Pending approvals
          </Button>
        }
      />

      <ReceiptOverviewCards
        stats={overviewStats.data}
        legacyStats={legacyStats}
        pendingCount={pendingCount}
        isLoading={overviewStats.isLoading && receipts.isLoading}
      />

      {pendingCount > 0 && (
        <Card
          flush
          title={
            <span className="inline-flex items-center gap-2">
              Awaiting your approval
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning-50 px-1.5 text-xs font-semibold text-warning-700 tabular-nums">
                {pendingCount}
              </span>
            </span>
          }
          description="Deposits, withdrawals and loans that need your decision."
          actions={
            pendingCount > QUEUE_PREVIEW ? (
              <Button variant="subtle" size="sm" onClick={openApprovalQueue}>
                View all {pendingCount}
              </Button>
            ) : undefined
          }
        >
          <ul className="divide-y divide-gray-100">
            {pendingItems.slice(0, QUEUE_PREVIEW).map((r) => (
              <PendingApprovalRow
                key={r.id}
                receipt={r}
                onReview={openDetails}
              />
            ))}
          </ul>
        </Card>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            Receipts
          </h2>
          {typeof meta?.total === "number" && (
            <span className="text-sm text-gray-500 tabular-nums">
              {meta.total.toLocaleString()}
            </span>
          )}
        </div>

        <Toolbar
          actions={
            <>
              <FilterMenu
                label="Status"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(v) => {
                  setStatus(v as AdminReceiptStatus | "");
                  setPage(1);
                }}
              />
              {hasActiveFilters && <ClearFilters onClick={resetFilters} />}
            </>
          }
        >
          <PillTabs
            tabs={tabs}
            active={approvalTab}
            onChange={(key) => {
              setApprovalTab(key);
              setPage(1);
            }}
            layoutId="ta-receipts-approval-tabs"
          />
          <SearchField
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search receipt, client, commodity"
          />
        </Toolbar>

        <ReceiptTable
          receipts={items}
          isLoading={receipts.isLoading}
          isError={receipts.isError}
          onRetry={() => receipts.refetch()}
          page={page}
          totalPages={totalPages}
          total={meta?.total}
          onPageChange={setPage}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={resetFilters}
          onViewReceipt={openDetails}
        />
      </section>

      {/* Receipt details modal (handles approve / reject inside) */}
      <ReceiptDetailsModal
        opened={isDetailsOpen}
        receipt={selectedReceipt}
        onClose={closeDetails}
        nextUp={nextUpLabel}
        onDecided={decideAndNext}
      />
    </Page>
  );
};
