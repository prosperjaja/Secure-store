/**
 * Domain notifications shipped by `/notifications/*`. Backend dispatches
 * one per business state change (CLIENT_REGISTERED, DEPOSIT_PENDING_APPROVAL,
 * WITHDRAWAL_APPROVED, …) — every row carries an entity reference so the UI
 * can deep-link.
 */

/** Subset of the backend NotificationType enum we currently surface — kept
 *  loose with `string` so a new event from the backend doesn't break the
 *  bell render. */
export type NotificationType =
  | "CLIENT_REGISTERED"
  | "CLIENT_CREDENTIALS_ISSUED"
  | "DEPOSIT_PENDING_APPROVAL"
  | "DEPOSIT_APPROVED"
  | "DEPOSIT_REJECTED"
  | "WITHDRAWAL_REQUESTED"
  | "WITHDRAWAL_APPROVED"
  | "WITHDRAWAL_REJECTED"
  | "WITHDRAWAL_PAYMENT_CONFIRMED"
  | "WITHDRAWAL_DISPATCHED"
  | "LOAN_REQUESTED"
  | "LOAN_APPROVED"
  | "LOAN_REJECTED"
  | "LOAN_REPAID"
  | "TRADE_LISTED"
  | "TRADE_SOLD"
  | "TRADE_CANCELLED"
  /** To tenant admins: the organisation's or a warehouse's payment account
   *  changed (`relatedEntityType` tenant or warehouse). */
  | "PAYMENT_ACCOUNT_CHANGED"
  /** To a client: a manager changed their bank details (`client`). */
  | "BANK_DETAILS_CHANGED"
  | string;

/**
 * Entity types the bell deep-links into. `client` and `receipt` route to
 * their detail pages; `withdrawal`, `loan` and `trade` route to the
 * matching management screen.
 */
export type NotificationRelatedEntityType =
  | "receipt"
  | "withdrawal"
  | "loan"
  | "trade"
  | "client"
  | string;

export interface AppNotification {
  id: string;
  title: string;
  /** The text under the title. The backend sends it as `body`; the hooks
   *  copy it here (see `normalizeNotification`). */
  message: string;
  body?: string;
  isRead: boolean;
  createdAt: string;
  /** UPPER_SNAKE_CASE notification kind — used for icon + accent selection. */
  type?: NotificationType;
  /** Deep-link target. Both fields land together (or neither). */
  relatedEntityType?: NotificationRelatedEntityType | null;
  relatedEntityId?: string | null;
  /** Optional payload with extras the UI may surface (counterparty, amount, reason, …). */
  data?: Record<string, unknown> | null;
}

export interface NotificationsListMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  /** Always present — drives the bell badge even on the full-feed call. */
  unreadCount?: number;
}

export interface NotificationsListResponse {
  data: AppNotification[];
  meta: NotificationsListMeta;
}

export interface NotificationsListParams {
  unreadOnly?: boolean;
  page?: number | string;
  limit?: number | string;
}

export interface NotificationActionResponse {
  success?: boolean;
  message?: string;
}
