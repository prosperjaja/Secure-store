# Backend Spec — Financier / Collateral Flow

> Hand-off document for the backend team. Companion to
> [financier-role-spec.md](./financier-role-spec.md) (business context).
> This file is the API contract the web frontend will build against.
> Version: v1 — 2026-07-21.

## 0. Conventions

- All responses use the platform's existing envelope (what the web FE already parses):
  ```json
  { "status": true, "statusCode": 200, "responseCode": "00", "responseMessage": "…", "responseData": { } }
  ```
- Errors: non-2xx with `status: false`, a human-readable `responseMessage`, a
  machine `responseCode` (use the codes named per-endpoint below, e.g.
  `INSUFFICIENT_AVAILABLE_VOLUME`), and optionally `errors` (field map).
- List endpoints accept `page`, `limit` and return the existing paginated shape:
  `{ "items": [...], "total": 143, "page": 1, "limit": 20, "totalPages": 8 }`.
- All IDs are opaque strings. All timestamps ISO-8601 UTC. All quantities are
  decimal strings in the receipt's unit (e.g. MT); all monetary values are
  decimal strings in NGN unless a `currency` field says otherwise.
- Auth: existing bearer-token auth. New role: `financier` (already present in
  the FE `UserRole` enum). A financier user belongs to exactly one
  `FinancierOrg`.

## 1. Domain model

### 1.1 Entities

```
FinancierOrg      id, name, licenseNumber, logoUrl, status(ACTIVE|SUSPENDED),
                  pledgeTtlDays (nullable — null ⇒ platform default 7), createdAt
ReferencePrice    id, commodityId, grade?, pricePerUnit, unit, currency,
                  effectiveFrom, source, updatedBy   (drives automatic valuation)
WarehouseLink     id, financierId, warehouseId, status(PENDING|ACTIVE|OFFBOARDED),
                  agreementDocUrl, signedAt, createdBy, decidedBy, decisionReason, timestamps
                  — AS BUILT: no REJECTED literal; a TA rejection is
                  OFFBOARDED + decisionReason (signedAt stays null)
Pledge            id, receiptId, clientId, financierId, warehouseId,
                  quantity, unit, valuationAtPledge, currency,
                  status(PENDING|ACCEPTED|REJECTED|EXPIRED|CANCELLED),
                  clientNote, decisionReason, decidedBy, decidedAt,
                  expiresAt, createdAt
Lien              id, pledgeId, receiptId, clientId, financierId, quantity,
                  status(ACTIVE|PARTIALLY_RELEASED|RELEASED|FORCE_RELEASED),
                  placedAt, releasedAt
ReleaseRequest    id, clientId, financierId, requestedDate, note,
                  status(PENDING|APPROVED|REJECTED|CANCELLED),
                  decisionReason, decidedBy, decidedAt, createdAt
ReleaseRequestLine  id, releaseRequestId, lienId, receiptId, quantity
ForceRelease      id, lienId, adminId, reason, courtOrderDocUrl, createdAt  (immutable)
```

### 1.2 Receipt encumbrance (volume accounting)

Every receipt exposes a computed breakdown. **This is the single most important
contract in the system** — every guard below derives from it:

```json
{
  "receiptId": "rcp_123",
  "totalQuantity": "100.00",
  "unit": "MT",
  "available": "40.00",
  "pledgePending": "10.00",
  "liened": "50.00",
  "releasePending": "20.00"
}
```

Invariants (server-enforced, concurrency-safe):
1. `available + pledgePending + liened == totalQuantity` at all times.
   (`releasePending` is a subset of `liened`, not additive.)
2. Withdrawals, trades, transfers, and new pledges may only consume `available`.
3. A pledge may only be created against a financier with an **ACTIVE**
   `WarehouseLink` to the receipt's warehouse.
4. Only the lien-holding financier's users may decide pledges/releases
   addressed to that financier.
5. Race safety: two concurrent pledges for the same volume must not both
   succeed (row-level lock or optimistic version on the receipt encumbrance).

### 1.3 State machines

Pledge: `PENDING → ACCEPTED | REJECTED | EXPIRED | CANCELLED(by client while pending)`
- On `ACCEPTED`: create `Lien(ACTIVE)` atomically in the same transaction.
- `expiresAt = createdAt + (financier.pledgeTtlDays ?? 7) days` — the TTL is a
  per-financier setting (see §3.7) with a platform default of 7 days; a job
  expires stale pledges and returns volume to `available`. The TTL in force is
  snapshotted onto the pledge at creation (a financier changing their setting
  mid-flight does not move existing `expiresAt` values).

Lien: `ACTIVE → PARTIALLY_RELEASED → RELEASED` (via approved ReleaseRequests),
or `→ FORCE_RELEASED` (global admin, court order).

ReleaseRequest: `PENDING → APPROVED | REJECTED | CANCELLED(by client while pending)`
- On `APPROVED`: decrement each lien's quantity by its line quantity; lien with
  zero remaining becomes `RELEASED`; freed volume returns to `available`.
- Approval is all-or-nothing per request (no per-line partial approval in v1 —
  financier rejects and client re-submits a corrected request).

## 2. Client-facing endpoints (`/me/*` additions)

### 2.1 `GET /me/receipts/:id/encumbrance`
Returns the encumbrance breakdown (1.2) plus active liens on the receipt:
```json
{
  "encumbrance": { ...as above },
  "liens": [
    { "id": "lien_1", "financier": { "id": "fin_1", "name": "Beige Bank" },
      "quantity": "50.00", "status": "ACTIVE", "placedAt": "…" }
  ],
  "pendingPledges": [ { "id": "plg_1", "financierName": "…", "quantity": "10.00", "expiresAt": "…" } ]
}
```

### 2.1b `GET /me/receipts/:id/valuation` — ✅ IMPLEMENTED
Current market price for the receipt's commodity, resolved from the same
`commodity_prices` table that computes `valuationAtPledge` (one row per
commodity per tenant, latest `effectiveAt` wins). Lets the client see market
worth BEFORE submitting a pledge (the FE live-computes
`quantity × pricePerUnit` in the pledge flow):
```json
{
  "receiptId": "rcp_123",
  "pricePerUnit": "450000.00",
  "unit": "METRIC_TON",
  "currency": "NGN",
  "effectiveFrom": "2026-07-21T00:00:00Z"
}
```
**AS BUILT**: 404 `{ "message": "Receipt not found" }` when the receipt
isn't the caller's; 404 `{ "code": "NO_PRICE_ON_FILE" }` when the commodity
has no price row. The FE treats any error as "no price" and hides the
market-worth UI. The estimate shown while typing is advisory — the binding
figure remains `valuationAtPledge`, snapshotted at submit time.

### 2.2 `GET /me/financiers?warehouseId=wh_1`
Financiers with an ACTIVE link to that warehouse (used by pledge flow):
```json
{ "items": [ { "id": "fin_1", "name": "Beige Bank", "logoUrl": null } ] }
```

### 2.3 `POST /me/pledges`
```json
{ "receiptId": "rcp_123", "financierId": "fin_1", "quantity": "10.00", "note": "optional",
  "pin": "1234", "otp": "123456" }
```
> ⏳ **OTP gating (FE ready, BE pending):** when the client has 2FA on, the FE
> now sends `pin` + `otp` (OTP requested via the existing
> `POST /me/transactions/request-otp` with purpose `LOAN`). The BE should
> verify PIN + consume the LOAN-purpose OTP on this route — same gate as
> withdrawals/trades — and return the standard SEC_ERR codes on failure.
> Until then the extra fields are safely ignored.
Validations: quantity > 0, quantity <= `available`, ACTIVE WarehouseLink,
receipt belongs to caller, receipt not expired/withdrawn.
Errors: `INSUFFICIENT_AVAILABLE_VOLUME`, `FINANCIER_NOT_ONBOARDED`,
`RECEIPT_NOT_PLEDGEABLE`.
Returns the created Pledge. Emits `pledge.created` notification to financier.

### 2.4 `GET /me/pledges?status=&page=&limit=`
Caller's pledges with receipt + financier summaries embedded.

### 2.5 `POST /me/pledges/:id/cancel` — only while `PENDING`.

### 2.6 `POST /me/release-requests`
```json
{
  "financierId": "fin_1",
  "requestedDate": "2026-08-01",
  "note": "optional",
  "lines": [ { "lienId": "lien_1", "quantity": "20.00" } ]
}
```
Validations: every lien belongs to caller AND to `financierId`; line quantity
<= lien's remaining un-release-pending quantity; at least one line.
Errors: `QUANTITY_EXCEEDS_LIEN`, `LIEN_NOT_ACTIVE`, `RELEASE_ALREADY_PENDING`
(if the same volume is already in a pending request).
Marks the covered volume `releasePending`. Emits `release.requested`.

### 2.7 `GET /me/release-requests?status=&page=&limit=`
### 2.8 `POST /me/release-requests/:id/cancel` — only while `PENDING`.

## 3. Financier-facing endpoints (`/financier/*`)

All require role `financier`; scoping to the caller's `FinancierOrg` is
implicit — never trust a financierId from the request body.

### 3.1 `GET /financier/dashboard`
```json
{
  "exposure": {
    "totalLienedValue": "1250000000.00",
    "currency": "NGN",
    "lienCount": 34,
    "warehouseCount": 6,
    "clientCount": 12
  },
  "pending": { "pledges": 4, "releaseRequests": 2 },
  "byCommodity": [ { "commodity": "Maize", "quantity": "1200.00", "unit": "MT", "value": "540000000.00" } ],
  "byWarehouse": [ { "warehouseId": "wh_1", "name": "Kano A", "lienedValue": "300000000.00" } ],
  "recentActivity": [
    { "type": "pledge.created", "at": "…", "summary": "Dangote Farms pledged 50 MT Maize (RCP-0042)" }
  ]
}
```

### 3.2 Warehouses
- `GET /financier/warehouses?status=` — linked warehouses with status + live
  position summary (totalStockValue, clientCount, lienedValue).
- `GET /financier/warehouses/available` — warehouses open for onboarding.
- `POST /financier/warehouses/:warehouseId/onboard` — multipart or
  `{ "agreementDocUrl": "…" }` after doc upload via existing upload endpoint.
  Creates `WarehouseLink(PENDING)`; it becomes ACTIVE only when the Tenant
  Admin approves it (§4). The financier UI shows "Onboarding submitted,
  awaiting approval" while PENDING; pledges cannot target the warehouse until
  ACTIVE.
- `POST /financier/warehouse-links/:id/offboard` — rejected with
  `ACTIVE_LIENS_EXIST` while any lien is active in that warehouse.
- `GET /financier/warehouses/:id/positions` — per-client stock in that
  warehouse: deposits, receipts, graded volumes, liened-to-me volumes.

### 3.3 Pledge inbox
- `GET /financier/pledges?status=PENDING&page=&limit=` — items embed:
  receipt (number, commodity, grade, unit), client (name), warehouse (name),
  quantity, valuationAtPledge, expiresAt, clientNote.
- `GET /financier/pledges/:id` — full detail incl. receipt grading breakdown
  and the receipt's current encumbrance.
- `POST /financier/pledges/:id/accept`
  ```json
  { "otp": "123456", "note": "optional" }
  ```
  2FA-gated (see §5). Atomically: pledge → ACCEPTED, Lien created ACTIVE,
  encumbrance moved `pledgePending → liened`. Emits `pledge.accepted`.
  Errors: `PLEDGE_NOT_PENDING`, `PLEDGE_EXPIRED`, `INVALID_OTP`.
- `POST /financier/pledges/:id/reject` — `{ "reason": "required" }`.
  Volume returns to `available`. Emits `pledge.rejected`.

### 3.4 Lien portfolio
- `GET /financier/liens?status=&clientId=&warehouseId=&commodity=&page=&limit=`
  Items embed receipt, client, warehouse, original vs remaining quantity,
  current valuation, placedAt.
- `GET /financier/liens/:id` — detail incl. release history and source pledge.

### 3.5 Release requests
- `GET /financier/release-requests?status=&page=&limit=` — items embed client,
  requestedDate, lines (receipt number, quantity), note.
- `GET /financier/release-requests/:id`
- `POST /financier/release-requests/:id/approve` — `{ "otp": "123456" }`.
  2FA-gated. Applies §1.3 release semantics atomically. Emits `release.approved`.
- `POST /financier/release-requests/:id/reject` — `{ "reason": "required" }`.
  Volume leaves `releasePending` (stays liened). Emits `release.rejected`.

### 3.6 Valuation (automatic — decision Q2)

`valuationAtPledge` is computed by the backend at pledge creation from the
current `ReferencePrice` for the receipt's commodity (+grade when priced):
`quantity × pricePerUnit`. No party types the number. `Lien.currentValuation`
is recomputed against the latest reference price whenever liens are read (or
by a daily job — implementation's choice, but dashboard exposure figures must
reflect current prices). If no reference price exists for a commodity, the
pledge is still allowed and valuation fields are `null` — the FE renders "—".
Reference prices are managed by admins (§4).

### 3.7 Clients & reports
- `GET /financier/clients` — clients with any position in linked warehouses.
- `GET /financier/clients/:id/positions` — read-only: receipts, encumbrance,
  liens to this financier, deposit/withdrawal history in linked warehouses.
- `GET /financier/reports/positions?asOf=&warehouseId=&format=json|csv`
- `GET /financier/reports/movements?from=&to=&warehouseId=&format=json|csv`

### 3.8 Financier settings (decision Q1)
- `GET  /financier/settings` →
  `{ "pledgeTtlDays": 7, "isDefault": true }` — `isDefault: true` when the org
  has no override and the platform default is in force.
- `PATCH /financier/settings` — `{ "pledgeTtlDays": 14 }` (1–90; `null`
  reverts to the platform default). Applies to pledges created after the
  change only.

## 4. Admin endpoints

### 4.1 Financier org provisioning (TENANT_ADMIN — decision Q5)
- `POST /admin/financiers` — creates the org **and its first user** in one call.
  **AS BUILT** response: `{ "financierOrg": {…}, "credentials": { "email", "temporaryPassword" } }`
  — the temporary password is returned exactly once; the FE shows it on a
  one-time screen. Request:
  ```json
  {
    "name": "Access Bank",
    "licenseNumber": "…",
    "licenseDocUrl": "…",
    "contactEmail": "collateral@bank.com",
    "phoneNumber": "+234…",
    "address": "…",
    "logoUrl": null,
    "firstUser": { "firstName": "…", "lastName": "…", "email": "…" }
  }
  ```
  **BASIC-KYC UPDATE (July 2026)** — financial institutions are heavily
  regulated and resist being KYC'd, so this mirrors the tenant-creation shape
  but with far fewer mandatory fields. **Only `name` and `firstUser` are
  required**; `licenseNumber`, `licenseDocUrl`, `contactEmail`, `phoneNumber`
  and `address` are all optional and omitted from the payload when blank.
  `contactEmail` / `phoneNumber` / `address` are new and should be persisted
  and echoed back on `FinancierOrgAdminItem`. `licenseNumber` may now be
  absent — return `""` (or null) and the FE renders "Not provided".

  ✅ **AS BUILT**: all three are persisted and read back on every
  list/detail response, and `licenseNumber` falls back to `""`. The BE also
  returns `tin` / `regulator` / `website` as optional pass-through fields.

- **`PATCH /admin/financiers/:id`** — ✅ **IMPLEMENTED**, `GLOBAL_ADMIN` only.
  All fields optional: `name`, `licenseNumber`, `licenseDocUrl`, `logoUrl`,
  `contactEmail`, `phoneNumber`, `address`, `tin`, `regulator`, `website`.
  Returns the updated `FinancierOrgAdminItem`. The FE surfaces this as
  **Edit details** on the financiers table (GA only), reusing the create
  drawer in edit mode — this is the supported path for completing KYC after
  onboarding, e.g. attaching a licence document to an institution that was
  created without one.
  **AS BUILT**: `licenseDocUrl` (optional, nullable) is stored on the org and
  returned on every list/detail/suspend/reactivate response. Uploaded with
  storage kind `LICENSE_DOC` (15 MB, PDF/image). Dedicated kinds now exist:
  `LICENSE_DOC` → license-docs/, `AGREEMENT_DOC` → agreement-docs/,
  `COURT_ORDER` → court-orders/ (25 MB). Stored files are JWT-gated; the FE
  views them via an authenticated blob fetch (DocumentViewerModal).
  Create-only for now — no PATCH endpoint; backfilling an existing org
  (e.g. Beige Bank) is a CLI/BE task until an edit endpoint lands.
- `GET /admin/financiers?status=` — list with status + lien/warehouse counts.
- `POST /admin/financiers/:id/suspend` / `.../reactivate`.
- Additional financier users are invited from inside the financier UI
  (`POST /financier/users` — same invite pattern; financier-org-scoped).

### 4.2 Warehouse-onboarding approvals (TENANT_ADMIN — decision Q3)
- `GET  /admin/warehouse-links?status=PENDING` — approval queue; items embed
  financier (name, license) + warehouse + agreementDocUrl.
- `POST /admin/warehouse-links/:id/approve` — PENDING → ACTIVE. Emits
  `warehouse_link.approved` to the financier.
- `POST /admin/warehouse-links/:id/reject` — `{ "reason": "required" }`;
  PENDING → REJECTED. Emits `warehouse_link.rejected`.

### 4.3 Reference prices (decision Q2)
> **AS BUILT:** prices are consumed internally (commodity-prices service feeds
> valuations) but **no HTTP CRUD is exposed yet** — this section remains the
> spec for that endpoint when it's added.
- `GET  /admin/reference-prices?commodityId=` — current + history.
- `PUT  /admin/reference-prices` —
  `{ "commodityId": "…", "grade": null, "pricePerUnit": "450000.00", "unit": "MT", "currency": "NGN", "effectiveFrom": "…" }`.
  TENANT_ADMIN (or GLOBAL_ADMIN) maintained until a market-data feed
  integration exists; the API shape stays the same when the source becomes a
  feed (`source` field distinguishes MANUAL vs FEED).

### 4.4 Force release (GLOBAL_ADMIN)
- `POST /admin/liens/:id/force-release`
  ```json
  { "reason": "required", "courtOrderDocUrl": "required" }
  ```
  Lien → FORCE_RELEASED, volume → available, immutable `ForceRelease` audit row.
  Emits `lien.force_released` to both financier and client.

## 5. 2FA on financial decisions

Accept-pledge and approve-release are OTP-gated. **Channel: email**
(decision Q4) — reuse the existing OTP delivery pipeline; the financier user's
login email is the destination.
- `POST /financier/otp/request` — `{ "context": "PLEDGE_ACCEPT" | "RELEASE_APPROVE", "resourceId": "<uuid>" }`
  (`resourceId` must be a valid UUID; used for audit).
  **AS BUILT** response: `{ "expiresIn": 300 }` — no deliveredTo/channel.
- The decision endpoint then takes `otp`. **AS BUILT** failure codes (SEC_ERR
  family): `OTP_FORMAT_INVALID`, `OTP_EXPIRED`, `OTP_INVALID`
  (carries `attemptsRemaining`), `OTP_EXHAUSTED`. Also possible:
  `FINANCIER_ORG_SUSPENDED`, `PLEDGE_NOT_PENDING`, `PLEDGE_EXPIRED`.

## 6. Notifications (in-app + email)

| Event | Recipients |
|---|---|
| `pledge.created` | financier org users |
| `pledge.accepted` / `pledge.rejected` / `pledge.expired` | client |
| `release.requested` | financier org users |
| `release.approved` / `release.rejected` | client |
| `lien.force_released` | financier + client |
| `deposit.created` (in a linked warehouse) | financier org users (digest ok) |
| `withdrawal.blocked_by_lien` (attempt against liened volume) | financier org users |

Delivered through the existing notifications endpoint/feed; each carries
`type`, `resourceId`, `summary`, `createdAt`, `readAt`.

## 7. Audit

Every mutation in §2–§4 writes an audit event: actor (userId + role + org),
action, resource, before/after quantities, reason/otp-verified flag, IP,
timestamp. Audit rows are append-only. Force-release additionally stores the
court-order document reference.

## 8. Explicit non-goals (v1)

- No loan amounts, interest, tenure, repayment schedules, or disbursement
  tracking. `valuationAtPledge` is reference data only.
- No credit ceilings or eligibility logic.
- No marketplace integration.
- Existing `/loans/*` endpoints are untouched for now; the FE keeps them as-is
  and we revisit after this flow ships end-to-end.

## 9. Decisions (resolved 2026-07-21)

| # | Question | Decision |
|---|---|---|
| Q1 | Pledge TTL | **Per-financier setting** with platform default of 7 days when unset (`FinancierOrg.pledgeTtlDays`, §3.8). TTL snapshotted onto each pledge at creation. |
| Q2 | Valuation source | **Automatic from current market data** via the `ReferencePrice` table (§3.6, §4.3). Admin-maintained until a price-feed integration exists. Values remain reference data only — no lending math derives from them. |
| Q3 | Warehouse onboarding | **Tenant Admin approves.** Financier submits with agreement doc → `WarehouseLink(PENDING)` → TA approves (ACTIVE) or rejects (§4.2). |
| Q4 | OTP channel | **Email**, reusing the existing OTP pipeline (§5). |
| Q5 | Financier provisioning | **Tenant Admin creates the org + first user in one step** (§4.1); additional users invited from inside the financier UI. |

## 10. Notification additions from the decisions

| Event | Recipients |
|---|---|
| `warehouse_link.submitted` | tenant admin |
| `warehouse_link.approved` / `warehouse_link.rejected` | financier org users |
| `financier.user_invited` | the invited user (email invite) |
