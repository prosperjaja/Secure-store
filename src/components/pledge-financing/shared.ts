import { PledgeStatus, ReleaseRequestStatus } from "@/src/api/types/collateral";

/** Pledge statuses read in terms of what the client is waiting for. */
export const PLEDGE_STATUS_LABEL: Record<PledgeStatus, string> = {
  PENDING: "Awaiting financier",
  ACCEPTED: "Accepted · liened",
  REJECTED: "Rejected",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

export const RELEASE_STATUS_LABEL: Record<ReleaseRequestStatus, string> = {
  PENDING: "Awaiting financier",
  APPROVED: "Released",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

export const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  return `₦${n.toLocaleString()}`;
};
