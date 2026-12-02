"use client";

import { useEffect, useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";

import {
  Pledge,
  PledgeStatus,
  ReleaseRequest,
  ReleaseRequestStatus,
} from "@/src/api/types/collateral";
import { FinancierDecisionModal } from "@/src/components/shared/financier-decision-modal";
import { PillTabs } from "@/src/components/shared/collateral-ui";
import { Button } from "@/src/components/ui/mantine/button";
import { Page, PageHeader, Toolbar } from "@/src/components/ui/page";
import {
  ClearFilters,
  FilterMenu,
  SearchField,
} from "@/src/components/ui/filters";
import { PledgeRequestTable } from "@/src/components/loan-request/pledge-request-table";
import { PledgeReviewDrawer } from "@/src/components/loan-request/pledge-review-drawer";
import { ReleaseRequestTable } from "@/src/components/loan-request/release-request-table";
import {
  useFinancierPledge,
  useFinancierPledges,
} from "@/src/hooks/financier/use-financier-pledges";
import {
  useApproveReleaseRequest,
  useFinancierReleaseRequest,
  useFinancierReleaseRequests,
  useRejectReleaseRequest,
} from "@/src/hooks/financier/use-financier-release-requests";
import { useLinkedDrawer } from "@/src/hooks/use-linked-drawer";
import { useUrlParam } from "@/src/hooks/use-url-param";
import { formatDate, formatQtyUnit } from "@/src/lib/format";
import { LIST_PAGE_SIZE } from "@/src/api/types/common";
import { extractSecurityError } from "@/src/lib/security-error";
import { isStaleRecordError } from "@/src/lib/conflicts";
import { messageForCode } from "@/src/lib/error-copy";
import { notifyError } from "@/src/lib/notifications";

type TopTab = "pledge-request" | "release-request";

const PLEDGE_STATUS_TABS: { key: PledgeStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "REJECTED", label: "Rejected" },
  { key: "EXPIRED", label: "Expired" },
];

const RELEASE_STATUS_TABS: {
  key: ReleaseRequestStatus | "ALL";
  label: string;
}[] = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Awaiting review" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
];

type ReleaseDecision = {
  mode: "approve" | "reject";
  request: ReleaseRequest;
};

export default function PledgeRequestsPage() {
  // The tab, the pledge under review and a release request a link names
  // all live in the URL, so notifications and shared links land on them.
  const [tabParam, setTabParam] = useUrlParam("tab");
  const topTab: TopTab =
    tabParam === "release-request" ? "release-request" : "pledge-request";
  const setTopTab = (next: TopTab) =>
    setTabParam(next === "release-request" ? next : null, { replace: true });
  const [releaseParam, setReleaseParam] = useUrlParam("release");
  const [pledgeStatus, setPledgeStatus] = useState<PledgeStatus | "ALL">("ALL");
  const [releaseStatus, setReleaseStatus] = useState<
    ReleaseRequestStatus | "ALL"
  >("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search.trim(), 300);
  const [pledgePage, setPledgePage] = useState(1);
  const [releasePage, setReleasePage] = useState(1);
  const [decision, setDecision] = useState<ReleaseDecision | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  // A page at a time: the backend answers 20 rows when asked for none
  // (R-03). Both lists are searched on the server (R-17).
  const pledgesQuery = useFinancierPledges({
    ...(pledgeStatus === "ALL" ? {} : { status: pledgeStatus }),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    page: pledgePage,
    limit: LIST_PAGE_SIZE,
  });
  const releasesQuery = useFinancierReleaseRequests({
    ...(releaseStatus === "ALL" ? {} : { status: releaseStatus }),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    page: releasePage,
    limit: LIST_PAGE_SIZE,
  });

  const approveRelease = useApproveReleaseRequest();
  const rejectRelease = useRejectReleaseRequest();

  const pledges = pledgesQuery.data?.items ?? [];
  const releases = releasesQuery.data?.items ?? [];

  // A new search starts both lists from their first page.
  const changeSearch = (value: string) => {
    setSearch(value);
    setPledgePage(1);
    setReleasePage(1);
  };

  const { open: openPledgeReview } = useLinkedDrawer<Pledge>(
    "pledge",
    useFinancierPledge,
    (pledge, close) => ({
      title: "Pledge review",
      component: <PledgeReviewDrawer pledge={pledge} onClose={close} />,
      size: "md",
    }),
  );

  // A release request named by a link sits above the list, since it may
  // not be on the page showing. One the bank can't see is just dropped.
  const linkedRelease = useFinancierReleaseRequest(releaseParam);
  const dismissRelease = () => setReleaseParam(null, { replace: true });
  useEffect(() => {
    if (releaseParam && linkedRelease.isError) {
      setReleaseParam(null, { replace: true });
    }
  }, [releaseParam, linkedRelease.isError, setReleaseParam]);

  const decisionPending = approveRelease.isPending || rejectRelease.isPending;

  const closeDecision = () => {
    setDecision(null);
    setAuthError(null);
    setAuthErrorCode(null);
  };

  const handleConfirm = async ({
    otp,
    reason,
  }: {
    otp: string;
    reason: string;
  }) => {
    if (!decision) return;
    setAuthError(null);
    try {
      if (decision.mode === "approve") {
        await approveRelease.mutateAsync({ id: decision.request.id, otp });
      } else {
        await rejectRelease.mutateAsync({ id: decision.request.id, reason });
      }
      closeDecision();
    } catch (error) {
      const sec = extractSecurityError(error);
      if (decision.mode === "approve" && sec) {
        setAuthErrorCode(sec.code ?? null);
        setAuthError(
          messageForCode(sec.code, sec) ?? "Verification failed. Try again."
        );
      } else if (decision.mode === "approve") {
        notifyError(error, "Could not approve release");
      }
      // reject-mode errors already toast via the hook's onError.

      // Decided or cancelled first, or a lien changed (nothing released):
      // the request in this dialog is stale.
      if (isStaleRecordError(error)) closeDecision();
    }
  };

  const modalProps = useMemo(() => {
    if (!decision) return null;
    const r = decision.request;
    return {
      title:
        decision.mode === "approve"
          ? "Approve release request"
          : "Reject release request",
      description:
        decision.mode === "approve"
          ? "Approving lifts the lien on the requested volume. This action requires verification."
          : "The client will be notified with your reason.",
      summary: [
        { label: "Client", value: r.client.name },
        {
          label: "Receipts",
          value: r.lines
            .map(
              (l) =>
                `${l.receipt?.receiptNumber ?? l.lienId} · ${formatQtyUnit(l.quantity, l.receipt?.unit)}`,
            )
            .join(", "),
        },
        { label: "Release by", value: formatDate(r.requestedDate) },
      ],
      otpContext: "RELEASE_APPROVE" as const,
      resourceId: r.id,
      confirmLabel:
        decision.mode === "approve" ? "Approve release" : "Reject request",
    };
  }, [decision]);

  const isPledgeTab = topTab === "pledge-request";
  const statusFilter = isPledgeTab
    ? {
        options: PLEDGE_STATUS_TABS,
        value: pledgeStatus,
        onChange: (v: string) => {
          setPledgeStatus((v || "ALL") as PledgeStatus | "ALL");
          setPledgePage(1);
        },
      }
    : {
        options: RELEASE_STATUS_TABS,
        value: releaseStatus,
        onChange: (v: string) => {
          setReleaseStatus((v || "ALL") as ReleaseRequestStatus | "ALL");
          setReleasePage(1);
        },
      };
  const hasSearch = search.trim() !== "";
  // Release requests aren't searched by warehouse.
  const searchLabel = isPledgeTab
    ? "Search client, receipt or warehouse"
    : "Search client or receipt";

  return (
    <Page>
      <PageHeader
        eyebrow="Financier"
        title={isPledgeTab ? "Pledge requests" : "Release requests"}
        description={
          isPledgeTab
            ? "Review incoming pledges from clients in your onboarded warehouses and place liens on accepted collateral."
            : "Review client requests to lift liens on their commodities."
        }
      />

      <PillTabs
        layoutId="pledge-requests-top-tabs"
        tabs={[
          { key: "pledge-request" as TopTab, label: "Pledge requests" },
          { key: "release-request" as TopTab, label: "Release requests" },
        ]}
        active={topTab}
        onChange={setTopTab}
      />

      <section className="flex flex-col gap-3">
        <Toolbar
          actions={
            <>
              <FilterMenu
                label="Status"
                options={statusFilter.options.map((t) => ({
                  value: t.key === "ALL" ? "" : t.key,
                  label: t.label,
                }))}
                value={statusFilter.value === "ALL" ? "" : statusFilter.value}
                onChange={statusFilter.onChange}
              />
              {(hasSearch || statusFilter.value !== "ALL") && (
                <ClearFilters
                  onClick={() => {
                    changeSearch("");
                    statusFilter.onChange("");
                  }}
                />
              )}
            </>
          }
        >
          <SearchField
            value={search}
            onChange={changeSearch}
            placeholder={searchLabel}
          />
        </Toolbar>

        {isPledgeTab ? (
          <PledgeRequestTable
            pledges={pledges}
            onReview={openPledgeReview}
            loading={pledgesQuery.isLoading}
            error={pledgesQuery.isError}
            onRetry={() => pledgesQuery.refetch()}
            pagination={{
              page: pledgePage,
              totalPages: pledgesQuery.data?.totalPages ?? 1,
              total: pledgesQuery.data?.total,
              onChange: setPledgePage,
            }}
            empty={
              hasSearch || pledgeStatus !== "ALL"
                ? {
                    title: "No pledges match these filters",
                    description: "Try a different status or search.",
                  }
                : {
                    title: "No pledge requests",
                    description:
                      "Pledges from clients in your onboarded warehouses will appear here.",
                  }
            }
          />
        ) : (
          <>
            {releaseParam && linkedRelease.data && (
              <div className="flex flex-col gap-2 rounded-xl border border-brand-100 bg-brand-50/50 p-3">
                <div className="flex items-center justify-between gap-3 px-1">
                  <p className="text-sm font-medium text-brand-800">
                    The request you opened
                  </p>
                  <Button variant="subtle" size="xs" onClick={dismissRelease}>
                    Dismiss
                  </Button>
                </div>
                <ReleaseRequestTable
                  requests={[linkedRelease.data]}
                  onApprove={(request) =>
                    setDecision({ mode: "approve", request })
                  }
                  onReject={(request) =>
                    setDecision({ mode: "reject", request })
                  }
                />
              </div>
            )}
            <ReleaseRequestTable
              requests={releases}
              onApprove={(request) => setDecision({ mode: "approve", request })}
              onReject={(request) => setDecision({ mode: "reject", request })}
              loading={releasesQuery.isLoading}
              error={releasesQuery.isError}
              onRetry={() => releasesQuery.refetch()}
              pagination={{
                page: releasePage,
                totalPages: releasesQuery.data?.totalPages ?? 1,
                total: releasesQuery.data?.total,
                onChange: setReleasePage,
              }}
              empty={
                hasSearch || releaseStatus !== "ALL"
                  ? {
                      title: "No release requests match these filters",
                      description: "Try a different status or search.",
                    }
                  : {
                      title: "No release requests",
                      description:
                        "Client requests to lift liens will appear here.",
                    }
              }
            />
          </>
        )}
      </section>

      {decision && modalProps ? (
        <FinancierDecisionModal
          opened
          onClose={closeDecision}
          mode={decision.mode}
          pending={decisionPending}
          serverError={authError}
          serverErrorCode={authErrorCode}
          onConfirm={handleConfirm}
          {...modalProps}
        />
      ) : null}
    </Page>
  );
}
