import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  EligibleReceipt,
  CreateWithdrawalPayload,
  CreateWithdrawalResponse,
} from "../types/withdrawals";
import {
  PledgeableReceipt,
  PledgeableReceiptsParams,
} from "../types/loans";
import {
  CreateTradePayload,
  CreateTradeResponse,
} from "../types/trades";
import {
  CreateWmClientPayload,
  CreateWmClientResponse,
  CreateWmDepositPayload,
  EditDepositPayload,
  EditDepositResponse,
  UpdateWmClientPayload,
  WmAttachClientPayload,
  WmClient,
  WmClientAttachmentRecord,
  WmClientDetail,
  WmClientKyc,
  WmClientListParams,
  WmClientListResponse,
  WmClientLookupResponse,
  WmClientPasswordLinkResponse,
  WmClientReceiptsParams,
  WmClientReceiptsResponse,
  WmClientsStats,
  WmClientTransactionsParams,
  WmClientTransactionsResponse,
  WmDashboard,
  WmFinancierRaw,
  WmCommodity,
  WmCommodityDetail,
  WmCommodityGradingParameters,
  WmCommodityListResponse,
  WmCommodityReceiptsParams,
  WmCommodityReceiptsResponse,
  WmCommodityStats,
  WmDeposit,
  WmDepositPreviewGradingPayload,
  WmDepositPreviewGradingResponse,
  WmMovementParams,
  WmMovementResponse,
  WmReceiptDetail,
  WmTransactionDetail,
  WmTransactionReportListResponse,
  WmTransactionReportParams,
  WmTransactionStats,
  WmWarehouse,
  WmDispatchResponse,
  WmWithdrawalDetail,
  WmWithdrawalListParams,
  WmWithdrawalListResponse,
  WmWithdrawalStats,
} from "../types/wm";
import { withIdempotencyKey } from "../../lib/idempotency";

/**
 * Manager-facing portal endpoints (the WM's own resources).
 * Distinct from `managerRoutes`, which is the tenant-admin's /admin/managers.
 */
export const wmRoutes = {
  /* Dashboard — live, warehouse-scoped aggregates */
  dashboard: () => api.get<ApiResponse<WmDashboard>>("/manager/dashboard"),

  /**
   * Filterable movement series for the dashboard chart. `commodityIds` is
   * collapsed to a single CSV query param — backend accepts both repeated
   * and CSV; CSV avoids any ambiguity around axios's array serialization
   * (it would otherwise emit `commodityIds[]=…` which the backend would
   * have to special-case).
   */
  movement: (params?: WmMovementParams) => {
    const { commodityIds, ...rest } = params ?? {};
    const clean = sanitizeParams(rest);
    if (commodityIds && commodityIds.length > 0) {
      clean.commodityIds = commodityIds.join(",");
    }
    return api.get<ApiResponse<WmMovementResponse>>(
      "/manager/dashboard/movement",
      { params: clean }
    );
  },

  /* Clients */
  listClients: (params?: WmClientListParams) =>
    api.get<ApiResponse<WmClientListResponse | WmClient[]>>(
      "/manager/clients",
      { params: sanitizeParams(params) }
    ),

  createClient: (data: CreateWmClientPayload, idempotencyKey?: string) =>
    api.post<ApiResponse<CreateWmClientResponse>>(
      "/manager/clients",
      data,
      withIdempotencyKey(idempotencyKey),
    ),

  clientsStats: () =>
    api.get<ApiResponse<WmClientsStats>>("/manager/clients/stats"),

  getClient: (id: string) =>
    api.get<ApiResponse<WmClientDetail>>(`/manager/clients/${id}`),

  /** The identifiers the detail masks, in full, for the edit form (B-12).
   *  Every read is audited. */
  getClientKyc: (id: string) =>
    api.get<ApiResponse<WmClientKyc>>(`/manager/clients/${id}/kyc`),

  /** Email the client another link to set their password: an invite if
   *  they've never signed in, else a reset. Audited. */
  sendClientPasswordLink: (id: string) =>
    api.post<ApiResponse<WmClientPasswordLinkResponse>>(
      `/manager/clients/${id}/password-link`
    ),

  clientReceipts: (id: string, params?: WmClientReceiptsParams) =>
    api.get<ApiResponse<WmClientReceiptsResponse | WmClientReceiptsResponse["data"]>>(
      `/manager/clients/${id}/receipts`,
      { params: sanitizeParams(params) }
    ),

  clientTransactions: (id: string, params?: WmClientTransactionsParams) =>
    api.get<
      ApiResponse<
        WmClientTransactionsResponse | WmClientTransactionsResponse["data"]
      >
    >(`/manager/clients/${id}/transactions`, {
      params: sanitizeParams(params),
    }),

  updateClient: (id: string, data: UpdateWmClientPayload) =>
    api.patch<ApiResponse<WmClient>>(`/manager/clients/${id}`, data),

  /**
   * Multi-warehouse "add existing client" lookup. Query the tenant for a
   * client by NIN / BVN / national ID / generic idNumber; returns a
   * uniform-shape response with a slim identity envelope suitable for the
   * FE preview card. See `WmClientLookupResponse` for the branching
   * contract. Pass the WM's currently-selected warehouse so the
   * `presentInOtherWarehouses` count excludes it. A POST, so the NIN or
   * BVN stays out of the URL and the logs that keep it (R-08).
   */
  lookupClient: (identifier: string, warehouseId?: string) =>
    api.post<ApiResponse<WmClientLookupResponse>>("/manager/clients/lookup", {
      identifier,
      ...(warehouseId ? { warehouseId } : {}),
    }),

  /**
   * Attach an existing tenant client to one of the WM's warehouses. Call
   * only when the lookup returned `canAttach: true` (i.e. `existsElsewhere`)
   * and the WM confirmed the preview.
   */
  attachClientToWarehouse: (
    warehouseId: string,
    payload: WmAttachClientPayload,
  ) =>
    api.post<ApiResponse<WmClientAttachmentRecord>>(
      `/manager/warehouses/${warehouseId}/clients/attach`,
      payload,
    ),

  /**
   * Soft-detach: marks the attachment row as detached (historical
   * receipts stay queryable, the client just stops appearing in this
   * warehouse's client list).
   */
  detachClientFromWarehouse: (
    warehouseId: string,
    clientId: string,
    reason?: string,
  ) =>
    api.delete<ApiResponse<WmClientAttachmentRecord>>(
      `/manager/warehouses/${warehouseId}/clients/${clientId}/attach`,
      reason ? { data: { reason } } : undefined,
    ),

  /* Warehouses assigned to the current manager (+ accepted commodities) */
  warehouses: () =>
    api.get<ApiResponse<WmWarehouse[] | { data: WmWarehouse[] }>>(
      "/manager/warehouses"
    ),

  /* Grading parameters to render the deposit form for a commodity */
  commodityGradingParameters: (commodityId: string) =>
    api.get<ApiResponse<WmCommodityGradingParameters>>(
      `/manager/commodities/${commodityId}/grading-parameters`
    ),

  /* Create a graded deposit (PENDING_APPROVAL) */
  createDeposit: (data: CreateWmDepositPayload, idempotencyKey?: string) =>
    api.post<ApiResponse<WmDeposit>>(
      "/manager/deposits",
      data,
      withIdempotencyKey(idempotencyKey),
    ),

  /**
   * Edit an in-flight deposit. WMs can only patch while the receipt is
   * still PENDING_APPROVAL (the WM must also be assigned to the receipt's
   * current and destination warehouse). Once TA approves, the backend
   * routes the WM to ask their TA via the admin endpoint.
   */
  editDeposit: (receiptId: string, data: EditDepositPayload) =>
    api.patch<ApiResponse<EditDepositResponse>>(
      `/manager/deposits/${receiptId}`,
      data
    ),

  /**
   * Stateless pre-flight grading score for a candidate deposit. Same
   * `measurements` shape as `createDeposit`, no writes — used on the review
   * step to render the computed grade (or REJECTED) before the WM submits.
   */
  previewDepositGrading: (data: WmDepositPreviewGradingPayload) =>
    api.post<ApiResponse<WmDepositPreviewGradingResponse>>(
      "/manager/deposits/preview-grading",
      data
    ),

  /* Explicit receipt detail: node + provenance + descendants + ledger */
  receiptDetail: (id: string) =>
    api.get<ApiResponse<WmReceiptDetail>>(`/manager/receipts/${id}`),

  /* Withdrawal requests */
  withdrawals: (params?: WmWithdrawalListParams) =>
    api.get<
      ApiResponse<WmWithdrawalListResponse | WmWithdrawalListResponse["data"]>
    >("/manager/withdrawals", { params: sanitizeParams(params) }),

  withdrawalsStats: () =>
    api.get<ApiResponse<WmWithdrawalStats>>("/manager/withdrawals/stats"),

  withdrawalDetail: (id: string) =>
    api.get<ApiResponse<WmWithdrawalDetail>>(`/manager/withdrawals/${id}`),

  /* ─────── On-behalf-of: selection lookups + creation ─────── */
  financiers: () =>
    api.get<ApiResponse<WmFinancierRaw[]>>("/manager/financiers"),

  clientEligibleReceipts: (clientId: string) =>
    api.get<ApiResponse<EligibleReceipt[]>>(
      `/manager/clients/${clientId}/eligible-receipts`
    ),

  clientPledgeableReceipts: (
    clientId: string,
    params?: PledgeableReceiptsParams
  ) =>
    api.get<ApiResponse<PledgeableReceipt[]>>(
      `/manager/clients/${clientId}/pledgeable-receipts`,
      { params: sanitizeParams(params) }
    ),

  createClientWithdrawal: (
    clientId: string,
    payload: CreateWithdrawalPayload,
    idempotencyKey?: string
  ) =>
    api.post<ApiResponse<CreateWithdrawalResponse>>(
      `/manager/clients/${clientId}/withdrawals`,
      payload,
      withIdempotencyKey(idempotencyKey)
    ),

  createClientTrade: (
    clientId: string,
    payload: CreateTradePayload,
    idempotencyKey?: string
  ) =>
    api.post<ApiResponse<CreateTradeResponse>>(
      `/manager/clients/${clientId}/trades`,
      payload,
      withIdempotencyKey(idempotencyKey)
    ),

  /* Transaction reports (manager-wide) */
  transactions: (params?: WmTransactionReportParams) =>
    api.get<
      ApiResponse<
        WmTransactionReportListResponse | WmTransactionReportListResponse["data"]
      >
    >("/manager/transactions", { params: sanitizeParams(params) }),

  transactionsStats: () =>
    api.get<ApiResponse<WmTransactionStats>>("/manager/transactions/stats"),

  transactionDetail: (type: string, id: string) =>
    api.get<ApiResponse<WmTransactionDetail>>(
      `/manager/transactions/${type}/${id}`
    ),

  /* Commodities (+ active volume) — filter dropdown / overview + detail */
  commodities: () =>
    api.get<
      ApiResponse<WmCommodityListResponse | WmCommodity[]>
    >("/manager/commodities"),

  commodityDetail: (id: string) =>
    api.get<ApiResponse<WmCommodityDetail>>(`/manager/commodities/${id}`),

  /* Commodity Management — registered-receipt table + overview cards */
  commodityReceipts: (params?: WmCommodityReceiptsParams) =>
    api.get<
      ApiResponse<
        WmCommodityReceiptsResponse | WmCommodityReceiptsResponse["data"]
      >
    >("/manager/commodity-receipts", { params: sanitizeParams(params) }),

  commodityStats: () =>
    api.get<ApiResponse<WmCommodityStats>>("/manager/commodity-stats"),

  /**
   * Trigger dispatch for an approved withdrawal.
   * NOTE: path/payload assumed from the /manager/* REST convention —
   * confirm against the backend (see WithdrawalDetailModal).
   */
  dispatchWithdrawal: (id: string) =>
    api.post<ApiResponse<WmDispatchResponse>>(
      `/manager/withdrawals/${id}/dispatch`
    ),
};
