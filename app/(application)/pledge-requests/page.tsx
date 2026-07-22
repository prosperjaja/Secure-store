"use client";

import { useMemo, useState } from "react";
import { ReceiptItem, Unlock, Wallet } from "iconsax-reactjs";

import {
  Pledge,
  PledgeStatus,
  ReleaseRequest,
  ReleaseRequestStatus,
} from "@/src/api/types/collateral";
import { FinancierDecisionModal } from "@/src/components/shared/financier-decision-modal";
import {
  ListState,
  PageHeader,
  PillTabs,
  SearchInput,
} from "@/src/components/shared/collateral-ui";
import { useDrawerContext } from "@/src/components/providers/drawer-provider";
import { PledgeRequestTable } from "@/src/components/loan-request/pledge-request-table";
import { PledgeReviewDrawer } from "@/src/components/loan-request/pledge-review-drawer";
import { ReleaseRequestTable } from "@/src/components/loan-request/release-request-table";
import { useFinancierPledges } from "@/src/hooks/financier/use-financier-pledges";
import {
  useApproveReleaseRequest,
  useFinancierReleaseRequests,
  useRejectReleaseRequest,
} from "@/src/hooks/financier/use-financier-release-requests";
import { formatUnit } from "@/src/components/request-withdrawal/fee-utils";
import { extractSecurityError } from "@/src/lib/security-error";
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
  { key: "PENDING", label: "Awaiting Review" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
];

type ReleaseDecision = {
  mode: "approve" | "reject";
  request: ReleaseRequest;
};

export default function PledgeRequestsPage() {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const [topTab, setTopTab] = useState<TopTab>("pledge-request");
  const [pledgeStatus, setPledgeStatus] = useState<PledgeStatus | "ALL">("ALL");
  const [releaseStatus, setReleaseStatus] = useState<
    ReleaseRequestStatus | "ALL"
  >("ALL");
  const [search, setSearch] = useState("");
  const [decision, setDecision] = useState<ReleaseDecision | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const pledgesQuery = useFinancierPledges(
    pledgeStatus === "ALL" ? undefined : { status: pledgeStatus },
  );
  const releasesQuery = useFinancierReleaseRequests(
    releaseStatus === "ALL" ? undefined : { status: releaseStatus },
  );

  const approveRelease = useApproveReleaseRequest();
  const rejectRelease = useRejectReleaseRequest();

  const pledges = useMemo(() => {
    const items = pledgesQuery.data?.items ?? [];
    if (!search.trim()) return items;
    const q = search.trim().toLowerCase();
    return items.filter(
      (p) =>
        p.client.name.toLowerCase().includes(q) ||
        p.receipt.receiptNumber.toLowerCase().includes(q) ||
        p.warehouse.name.toLowerCase().includes(q),
    );
  }, [pledgesQuery.data, search]);

  const releases = useMemo(() => {
    const items = releasesQuery.data?.items ?? [];
    if (!search.trim()) return items;
    const q = search.trim().toLowerCase();
    return items.filter(
      (r) =>
        r.client.name.toLowerCase().includes(q) ||
        r.lines.some((l) =>
          l.receipt?.receiptNumber?.toLowerCase().includes(q),
        ),
    );
  }, [releasesQuery.data, search]);

  const openPledgeReview = (pledge: Pledge) =>
    openDrawer({
      component: <PledgeReviewDrawer pledge={pledge} onClose={closeDrawer} />,
      size: "45%",
    });

  const decisionPending = approveRelease.isPending || rejectRelease.isPending;

  const closeDecision = () => {
    setDecision(null);
    setAuthError(null);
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
        setAuthError(sec.message ?? "Verification failed. Try again.");
      } else if (decision.mode === "approve") {
        notifyError(error, "Could not approve release");
      }
      // reject-mode errors already toast via the hook's onError.
    }
  };

  const modalProps = useMemo(() => {
    if (!decision) return null;
    const r = decision.request;
    return {
      title:
        decision.mode === "approve"
          ? "Approve Release Request"
          : "Reject Release Request",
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
                `${l.receipt?.receiptNumber ?? l.lienId} · ${l.quantity} ${formatUnit(l.receipt?.unit)}`,
            )
            .join(", "),
        },
        { label: "Requested date", value: r.requestedDate },
      ],
      otpContext: "RELEASE_APPROVE" as const,
      resourceId: r.id,
      confirmLabel:
        decision.mode === "approve" ? "Approve Release" : "Reject Request",
    };
  }, [decision]);

  const isPledgeTab = topTab === "pledge-request";

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      <PageHeader
        eyebrow="Collateral desk"
        title={isPledgeTab ? "Pledge Requests" : "Release Requests"}
        subtitle={
          isPledgeTab
            ? "Review incoming pledges from clients in your onboarded warehouses and place liens on accepted collateral."
            : "Review client requests to lift liens on their commodities."
        }
        icon={
          isPledgeTab ? (
            <Wallet size={20} color="#fff" variant="Bold" />
          ) : (
            <Unlock size={20} color="#fff" variant="Bold" />
          )
        }
      />

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <PillTabs
          layoutId="pledge-requests-top-tabs"
          tabs={[
            { key: "pledge-request" as TopTab, label: "Pledge Requests" },
            { key: "release-request" as TopTab, label: "Release Requests" },
          ]}
          active={topTab}
          onChange={setTopTab}
        />
        <div className="flex items-center gap-3 flex-wrap">
          {isPledgeTab ? (
            <PillTabs
              layoutId="pledge-status-tabs"
              tabs={PLEDGE_STATUS_TABS}
              active={pledgeStatus}
              onChange={setPledgeStatus}
            />
          ) : (
            <PillTabs
              layoutId="release-status-tabs"
              tabs={RELEASE_STATUS_TABS}
              active={releaseStatus}
              onChange={setReleaseStatus}
            />
          )}
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search client, receipt, warehouse…"
            className="w-72"
          />
        </div>
      </div>

      {isPledgeTab ? (
        <>
          <ListState
            loading={pledgesQuery.isLoading}
            error={pledgesQuery.isError}
            empty={pledges.length === 0}
            emptyTitle="No pledge requests"
            emptyMessage="Pledges from clients in your onboarded warehouses will appear here."
            emptyIcon={<ReceiptItem size={22} color="#4A3AFF" variant="Bold" />}
            onRetry={() => pledgesQuery.refetch()}
          />
          {!pledgesQuery.isLoading &&
          !pledgesQuery.isError &&
          pledges.length > 0 ? (
            <PledgeRequestTable pledges={pledges} onReview={openPledgeReview} />
          ) : null}
        </>
      ) : (
        <>
          <ListState
            loading={releasesQuery.isLoading}
            error={releasesQuery.isError}
            empty={releases.length === 0}
            emptyTitle="No release requests"
            emptyMessage="Client requests to lift liens will appear here."
            emptyIcon={<Unlock size={22} color="#4A3AFF" variant="Bold" />}
            onRetry={() => releasesQuery.refetch()}
          />
          {!releasesQuery.isLoading &&
          !releasesQuery.isError &&
          releases.length > 0 ? (
            <ReleaseRequestTable
              requests={releases}
              onApprove={(request) => setDecision({ mode: "approve", request })}
              onReject={(request) => setDecision({ mode: "reject", request })}
            />
          ) : null}
        </>
      )}

      {decision && modalProps ? (
        <FinancierDecisionModal
          opened
          onClose={closeDecision}
          mode={decision.mode}
          pending={decisionPending}
          serverError={authError}
          onConfirm={handleConfirm}
          {...modalProps}
        />
      ) : null}
    </div>
  );
}
