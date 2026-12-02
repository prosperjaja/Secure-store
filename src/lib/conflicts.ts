import { API_ERR } from "../api/types/common";
import { errorCode } from "./notifications";

/**
 * Codes meaning the record isn't what the screen showed: someone acted on
 * it first (phase-1 races), it's gone, or it had already moved on. Nothing
 * of the request was applied. Screens close the dialog they were acting
 * from, and the app refreshes its data (see Providers). Never retried
 * automatically.
 */
export const STALE_RECORD_CODES: ReadonlySet<string> = new Set([
  API_ERR.NOT_FOUND,
  API_ERR.PLEDGE_EXPIRED,
  API_ERR.LIEN_ALREADY_RELEASED,
  API_ERR.WAREHOUSE_LINK_ALREADY_PENDING,
  API_ERR.WAREHOUSE_LINK_ALREADY_ACTIVE,
  API_ERR.PLEDGE_NOT_PENDING,
  API_ERR.FINANCIER_NOT_ONBOARDED,
  API_ERR.RELEASE_REQUEST_NOT_PENDING,
  API_ERR.LIEN_NOT_ACTIVE,
  API_ERR.QUANTITY_EXCEEDS_LIEN,
  API_ERR.LIEN_NOT_FOUND,
  API_ERR.RELEASE_ALREADY_PENDING,
  API_ERR.WITHDRAWAL_NOT_PENDING_PAYMENT,
  API_ERR.WITHDRAWAL_NOT_AWAITING_APPROVAL,
  API_ERR.WITHDRAWAL_NOT_REJECTABLE,
  API_ERR.WITHDRAWAL_NOT_APPROVED,
  API_ERR.TRADE_NOT_LISTED,
  API_ERR.LOAN_STATE_CHANGED,
  API_ERR.LINK_NOT_ACTIVE,
  API_ERR.LINK_NOT_PENDING,
  API_ERR.RECEIPT_CHANGED,
  API_ERR.RECEIPT_NOT_ACTIVE,
  API_ERR.PRICE_ALREADY_EFFECTIVE,
]);

export const isStaleRecordError = (error: unknown): boolean => {
  const code = errorCode(error);
  return code !== null && STALE_RECORD_CODES.has(code);
};

/** `onError` for an action dialog: close it when the record changed under
 *  the user. The toast comes from the mutation hook. */
export const closeIfStale =
  (close: () => void) =>
  (error: unknown): void => {
    if (isStaleRecordError(error)) close();
  };
