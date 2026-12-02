# Backend pre-launch fix contract

**Audience:** secure-store-BE engineers
**Prepared by:** frontend team, September 2026
**Baseline:** `secure-store-BE@a87ac57` (`main`, last commit 2026-07-23). All `path:line` references are relative to the backend repo root at that commit.
**Revised:** 24 September 2026 — a second pass while rebuilding every frontend screen added DATA-02 and API-06 … API-09 (marked **new**). The backend has not changed since the first pass.

This document lists everything in the backend that must change before SecureStore goes live. It also lists what should follow soon after launch, and records exactly what the frontend relies on. Every item was checked against the code at the baseline commit.

Each item has five parts:

- **Evidence:** where the problem is.
- **Impact:** what goes wrong in production.
- **Required change:** the fix we are asking for.
- **Done when:** the acceptance criteria.
- **FE impact:** what the frontend does today and what it will change afterwards.

## Severity

| Level | Meaning |
|---|---|
| **P0 (launch blocker)** | Security hole, data leak across users or tenants, or data loss. Must ship before go-live. |
| **P1 (fix before or at launch)** | A core flow is broken for some roles, or it is a production-readiness gap. |
| **P2 (post-launch)** | Contract consistency, cleanup and performance. Schedule it, but it doesn't block launch. |

## Summary

| ID | Title | Sev |
|---|---|---|
| [SEC-01](#sec-01) | JWT secret falls back to `'supersecret'` | P0 |
| [SEC-02](#sec-02) | Warehouse intermediate tokens work as access tokens, which leaks data tenant-wide and across tenants | P0 |
| [SEC-03](#sec-03) | Withdrawals and trades can be created against another client's receipt | P0 |
| [SEC-04](#sec-04) | `POST /roles/assign/:userId` is reachable by any user (currently broken) | P0 |
| [SEC-05](#sec-05) | No maker-checker: a WM can approve withdrawals and their own deposits | P0 |
| [SEC-06](#sec-06) | No rate limiting on auth, OTP or PIN | P0 |
| [SEC-07](#sec-07) | `/files/*key` serves any tenant's KYC files to any token | P0 |
| [SEC-08](#sec-08) | Offboarded financiers keep full access | P0 |
| [SEC-09](#sec-09) | Seeds create known passwords; temp passwords are returned in API bodies | P0 |
| [SEC-10](#sec-10) | Exception filter leaks internal errors to clients and logs nothing | P0 |
| [INF-01](#inf-01) | Uploads go to local disk (lost on redeploy) | P0 |
| [AUTH-01](#auth-01) | Tokens can't be revoked; refresh and logout are stubs | P1 |
| [AUTH-02](#auth-02) | Login status codes and email normalisation | P1 |
| [AUTH-03](#auth-03) | `warehouseId` claim dropped from `req.user` | P1 |
| [SCOPE-01](#scope-01) | Global admin is scoped to the placeholder tenant (force-release returns 404 for other tenants) | P1 |
| [SCOPE-02](#scope-02) | Financiers can only see and onboard platform-tenant warehouses | P1 |
| [SCOPE-03](#scope-03) | No way for a global admin to list or search liens | P1 |
| [INF-02](#inf-02) | Swagger public, CORS defaults to localhost, no helmet or trust proxy | P1 |
| [INF-03](#inf-03) | Crons and the in-memory rate limiter run per replica | P1 |
| [INF-04](#inf-04) | Unbounded `limit` params, N+1 list queries, missing composite indexes | P1 |
| [FEAT-01](#feat-01) | Receipt PDF, receipt download and commodity export are stubs | P1 |
| [FEAT-02](#feat-02) | Clients have no payment destination for withdrawal fees | P1 |
| [DATA-01](#data-01) | Money and some quantities stored as `Float` | P1 |
| [API-06](#api-06) | **new** — Transaction rows carry no warehouse name and no unit | P1 |
| [API-08](#api-08) | **new** — Commodity breakdown has no unit, so quantities are unlabelled | P1 |
| [API-01](#api-01) | Success and error envelopes differ | P2 |
| [API-02](#api-02) | Two pagination shapes | P2 |
| [API-03](#api-03) | Decimals serialised inconsistently | P2 |
| [API-04](#api-04) | Three different "current user" projections | P2 |
| [API-05](#api-05) | Receipt lists include superseded `SPLIT` parents by default | P2 |
| [API-07](#api-07) | **new** — Trend endpoints skip empty periods, so charts collapse | P2 |
| [API-09](#api-09) | **new** — Transaction detail envelope varies between shapes | P2 |
| [DATA-02](#data-02) | **new** — No validity date for the client ID card | P2 |
| [CLEAN-01](#clean-01) | Empty modules, duplicate route families, dead code, stale docs | P2 |
| [PROD-01](#prod-01) | Product gaps to decide: trade pricing and buyers, loan default and seizure, storage-fee billing | P2 |

---

## P0: launch blockers

### SEC-01
**JWT secret falls back to a hard-coded string.**

- **Evidence:**
  - `src/auth/auth.module.ts:13`: `secret: process.env.JWT_SECRET || 'supersecret'`.
  - `src/auth/jwt.strategy.ts:11` has the same fallback.
  - The warehouse flow shares this `JwtService`.
- **Impact:** if the env var is missing in any environment, anyone can mint a token for any user, role or tenant.
- **Required change:** read `JWT_SECRET` through `ConfigService` in one place. Refuse to boot when it is unset or shorter than 32 bytes. Remove both literals.
- **Done when:** the app fails to start without `JWT_SECRET`, and `grep -r supersecret src` returns nothing.
- **FE impact:** none.

### SEC-02
**Warehouse intermediate tokens are accepted as access tokens.**

- **Evidence:**
  - The 10-minute tokens `{ typ:'wh-change-password' | 'wh-select-manager', warehouseId, tenantId }` are signed at `src/auth/warehouse-auth.service.ts:80-83` and `:222-225`. They use the same secret, and have no `sub` and no `roles`.
  - `JwtStrategy.validate` (`src/auth/jwt.strategy.ts:15-22`) never checks `typ` or `sub`. It returns `{ id: undefined, roles: undefined, tenantId: <real> }`.
  - `forClientScope` (`src/common/scope.util.ts:33-40`) then returns `undefined`, which every caller reads as "no client filter". Prisma drops `undefined` filters.
- **Impact:** anyone holding a warehouse's shared password, even before the forced password change, gets a token with these reach:

  | Reach | Endpoints | Evidence |
  |---|---|---|
  | **Tenant-wide** | `GET /receipts`, `/receipts/stats`, `/receipts/:id` | `receipts.service.ts:46` |
  | | `GET /withdrawals`, `/withdrawals/:id` | `withdrawals.service.ts:52` |
  | | `GET /dashboard/commodity-breakdown`, `/activity-trend`, `/recent-activities` | |
  | | `GET /me/transactions` | `me.service.ts:44,64` |
  | **Every tenant (whole platform)** | `GET /notifications` | `notifications.service.ts:55-58` has no tenant filter and `userId` is undefined |
  | | `PATCH /notifications/mark-all-read` marks every notification on the platform read | `:96` |

- **Required change:**
  1. In `validate()`, reject any token whose `typ` is set and isn't `access`, and any token with no `sub`. Sign intermediate tokens with a separate secret or `aud`, so `JwtAuthGuard` can never accept them.
  2. Make `forClientScope` (and any service that filters on the caller's id) throw when the id is missing. Never treat `undefined` as "all".
  3. Add a `tenantId` filter to the notification queries.
- **Done when:**
  - An e2e test gets a `selectToken` from `/auth/warehouse-login` and gets **401** on `/receipts`, `/withdrawals`, `/notifications`, `/me/transactions` and `/dashboard/*`.
  - A unit test shows `forClientScope(undefined-user)` throws.
- **FE impact:** none. The FE only sends access tokens.

### SEC-03
**No receipt-ownership check when creating a withdrawal or trade.**

- **Evidence:**
  - `createWithdrawalRequest` looks the receipt up by `{ id, tenantId }` only (`src/withdrawals/withdrawals.service.ts:321-324`).
  - `createTrade` does the same (`src/trades/trades.service.ts:130-133`).
  - Neither compares `receipt.clientId` with the caller.
  - `POST /withdrawals` and `POST /trades` have no `@Roles`.
- **Impact:** any signed-in user in a tenant can file a withdrawal against another client's receipt, naming themselves as `clientId`, and then self-confirm payment (see SEC-05). They can also list someone else's receipt for trade, which locks it in `HELD_TRADE`.
- **Required change:**
  - On the self-service path, require `receipt.clientId === caller.id`.
  - On the WM on-behalf path (`/manager/clients/:id/withdrawals|trades`), require `receipt.clientId === :id`, and require that the WM is assigned to the receipt's warehouse.
  - Apply the same check to confirm-payment, cancel and edit.
- **Done when:** e2e tests show that client A gets 404 or 403 when creating a withdrawal or trade on client B's receipt, and that the on-behalf path rejects a receipt belonging to a different client.
- **FE impact:** none. The FE only offers the caller's own receipts, or the selected client's receipts for a WM.

### SEC-04
**`POST /roles/assign/:userId` is reachable by any authenticated user.**

- **Evidence:**
  - The only guard is `@UseGuards(JwtAuthGuard)` (`src/roles/roles.controller.ts:12`). There is no `RolesGuard` or `@Roles`.
  - The endpoint is currently broken:
    - The controller passes a role *name* (`:14`), but the service looks it up by *id* (`src/roles/roles.service.ts:54-64`).
    - It then connects `User.roles` (a `UserRole[]` join) by Role id (`:72-74`).
- **Impact:** today it fails. If someone "fixes" it naively, any user, including a CLIENT or an intermediate token (SEC-02), could grant themselves `GLOBAL_ADMIN`.
- **Required change:** delete the endpoint; the FE doesn't use it. If role assignment is needed later, restrict it to `GLOBAL_ADMIN`, check the target user's tenant and write an audit log.
- **Done when:** the route returns 404.
- **FE impact:** none.

### SEC-05
**No maker-checker on withdrawals and deposits.**

- **Evidence:**
  - **Withdrawals:**
    - `admin/withdrawals/:id/approve|reject` allows `WAREHOUSE_MANAGER` (`src/admin/controllers/admin-withdrawal.controller.ts:11`).
    - `/withdrawals/:id/approve` is TA/GA only (`src/withdrawals/withdrawals.controller.ts:173,188`).
    - Both call `approveWithdrawal` (`withdrawals.service.ts:690-710`), which checks only the status.
    - A WM can also confirm payment (`:597-623`) and dispatch. One WM can therefore run the whole chain alone.
  - **Deposits:**
    - `admin/receipts` approve, reject and deposit-edit allow `WAREHOUSE_MANAGER` (`src/admin/controllers/admin-receipt.controller.ts:27`).
    - `ledger.approveReceipt` (`src/inventory/inventory-ledger.service.ts:270-300`) never compares the approver with the depositor.
- **Impact:** the tenant-admin approval step, the control that stops a warehouse issuing receipts for goods it doesn't hold or releasing goods without sign-off, can be skipped.
- **Required change:**
  - Remove `WAREHOUSE_MANAGER` from both admin controllers' approve and reject routes.
  - In the service layer, reject approval when `actor === sourceEvent.actorUserId` (deposit) or `actor === payment confirmer` (withdrawal).
- **Done when:** a WM gets 403 on `POST /admin/withdrawals/:id/approve` and `POST /admin/receipts/:id/approve`. A TA who created a deposit (if that becomes possible) can't approve it.
- **FE impact:** none. The FE only shows approve and reject to tenant admins.

### SEC-06
**No rate limiting on authentication, OTP or PIN.**

- **Evidence:**
  - There's no `@nestjs/throttler`, no `express-rate-limit` and no `helmet` in `package.json`.
  - The only limiter is an in-memory map on the client lookup (`src/warehouse-manager/warehouse-manager.service.ts:585-644`).
  - `requestTransactionOtp` (`src/security/security.service.ts:238`, `:289-298`) has no resend cooldown.
  - PIN and password checks (`:109`, `:471`) have no lockout.
- **Impact:** a password on `/auth/login`, `/auth/warehouse-login` or `/auth/reset-password` can be guessed without limit. The OTP-request endpoint can be used to flood a user's inbox and burn email quota.
- **Required change:**
  - Add `ThrottlerModule` with Redis storage (Redis is already used by BullMQ).
  - Suggested limits:
    - Login: 5 per minute per IP+email.
    - Forgot-password: 3 per hour per email.
    - OTP request: 1 per 60 seconds and 5 per hour per user+purpose.
  - Add a PIN lockout after 5 failures.
- **Done when:** the 6th rapid login attempt returns 429 with a `Retry-After` header, and a second OTP request within 60 seconds returns 429.
- **FE impact:** the FE already shows the server's message for any error. We'll add a countdown when `Retry-After` is present.

### SEC-07
**`GET /files/*key` has no ownership or tenant check.**

- **Evidence:**
  - `src/storage/storage.controller.ts:113-146` serves any key to any valid JWT, including intermediate tokens (SEC-02).
  - Upload accepts an unchecked `subjectUserId` (`:76-104`).
- **Impact:** anyone who learns or guesses a key can download another tenant's KYC documents (ID cards, CAC documents, court orders).
- **Required change:**
  - Parse the tenant segment of the key (`<prefix>/<tenantId>/…`) and require it to match the caller's tenant. The exceptions are GA, and a financier with an active link to that tenant.
  - For subject-scoped keys, require the caller to be that subject or staff of the tenant.
  - Validate `subjectUserId` on upload.
- **Done when:** fetching a key from another tenant returns 404.
- **FE impact:** none. The FE already fetches files through `authed-image` or `document-viewer` with the bearer token.

### SEC-08
**Offboarded financiers keep full access.**

- **Evidence:**
  - Org checks block only `SUSPENDED`:
    - `src/warehouse-links/warehouse-links.service.ts:77`
    - `src/pledges/pledges.service.ts:77`
    - `src/financier/financier-self.service.ts:76`
  - Offboarding (`src/financier-orgs/financier-orgs.service.ts:448-520`) leaves the org's users `ACTIVE`.
  - Login exempts FINANCIER users from the org check (`src/auth/auth.service.ts:88-94`).
- **Required change:** allow only `status === 'ACTIVE'` in these checks, disable the org's users on offboard, and check the org status at login.
- **Done when:** after offboarding, the org's users get 403 on `/financier/*` and can't sign in.
- **FE impact:** the FE shows whatever the server says. We'll add a friendly screen for an `ORG_OFFBOARDED` error code if you add one.

### SEC-09
**Known passwords in seeds, and temporary passwords in response bodies.**

- **Evidence:**
  - `prisma/seed.prod.ts:56-71` creates a TENANT_ADMIN with `'Password@1'`.
  - `prisma/seed.ts:54` uses `'Demo@123'` for every demo user, including GLOBAL_ADMIN.
  - `prisma/seed.global-admin.ts:137-138` prints the temp password, and `:32` defaults the contact email to a real person's inbox.
  - `financier-orgs.service.ts:238-241` and `:593-596` return `credentials.temporaryPassword` in the success body. `admin-tenants.service.ts:212` generates one too; please check whether it is returned.
- **Required change:**
  - Remove fixed passwords from `seed.prod.ts`.
  - Make sure `seed.ts` can't run when `NODE_ENV=production`.
  - Rotate any account created by these seeds in shared environments.
  - For provisioning, prefer emailing a set-password link (the forgot-password flow already exists). If one-time credentials must stay in the response, make sure request and response bodies for these routes are excluded from logs and APM.
- **Done when:** no fixed password literals remain in `prisma/seed.prod.ts`, and production accounts created by seeds have been rotated.
- **FE impact:** the FE shows the one-time credentials in a modal today (`client-credentials-modal`, `manager-credentials-modal`, financier and institution creation). If you switch to set-password emails, tell us and we'll replace the modal with a "link sent to …" confirmation.

### SEC-10
**The exception filter leaks internals and logs nothing.**

- **Evidence:** `src/common/filters/global-exception.filter.ts:18`, `:68-74`. Non-HTTP errors (Prisma, TypeErrors) are sent back as `technicalMessage`, and nothing is logged on the server.
- **Impact:** query details and stack context reach clients, and production errors are invisible.
- **Required change:**
  - For non-`HttpException` errors, log the full error with a request id and return a generic message plus the request id.
  - Keep `technicalMessage` out of responses in production.
- **Done when:** a forced Prisma error returns `{ message: "Something went wrong", requestId }` and appears in the server logs.
- **FE impact:** the FE shows `message`. We'll show `requestId` in error toasts for support if you include it.

### INF-01
**Uploads are written to local disk.**

- **Evidence:**
  - `src/storage/local.provider.ts:25` is marked "NOT FOR PROD" and defaults to `./uploads` (`:36-38`).
  - The provider is hard-wired (`src/storage/storage.module.ts:42-44`), even though the comment at `:22` describes an env toggle.
  - `STORAGE_PUBLIC_BASE_URL` defaults to `http://localhost:3010/store/v1` (`src/storage/storage.service.ts:193-194`), while the app's own default port is 3001 (`src/main.ts:88`).
- **Impact:** every redeploy or instance replacement loses all profile photos, KYC documents, agreements and court orders. Multiple instances can't see each other's files.
- **Required change:**
  - Add an S3-compatible provider selected by env.
  - Make `STORAGE_PUBLIC_BASE_URL` required in production.
  - Migrate any existing files.
- **Done when:** a file uploaded on instance A can be fetched after redeploying and from instance B.
- **FE impact:** none, as long as the upload response keeps `{ key, url, … }`.

---

## P1: fix before or at launch

### AUTH-01
**Tokens can't be revoked, and refresh and logout are stubs.**

- **Evidence:**
  - `src/auth/auth.controller.ts:49-58` returns a fake refresh token, and `:60-65` returns `'Logout endpoint stub'`.
  - No `RefreshToken` row is ever written.
  - Access tokens last 24 hours (`auth.service.ts:109`, `warehouse-auth.service.ts:20`). The module default is `7d` (`auth.module.ts:14`) but it's always overridden.
  - `validate()` never hits the DB, so disabling a user or resetting a password doesn't end existing sessions.
- **Required change (pick one and tell us):**
  - **(A, recommended)** Short access tokens (15 minutes) plus rotating refresh tokens stored in the existing table. Implement `POST /auth/refresh` and `POST /auth/logout`, which revokes the refresh token.
  - **(B)** Keep 24-hour tokens, but add a cached user-status and `tokenVersion` check in `validate()`, and implement logout as a `tokenVersion` bump.
- **Done when:** a disabled user's next request returns 401, and logout invalidates the session server-side.
- **FE impact:** today the FE reads `exp` from the JWT, signs the user out when it expires, and treats any 401 as "session expired" (`src/contexts/auth-context.tsx`, `src/lib/axios-config.ts`). With option A we'll add a single-flight refresh interceptor, and we need `refresh_token` in the login response. With option B nothing changes on our side.

### AUTH-02
**Login status codes and email normalisation.**

- **Evidence:**
  - Bad credentials throw `BadRequestException` (`src/auth/auth.service.ts:49,52`), as do `USER_INACTIVE` (`:60`) and `TENANT_SUSPENDED` (`:95`).
  - Login doesn't lowercase the email (`:38`), but forgot-password does (`:137`).
- **Required change:**
  - Return 401 for bad credentials and 403 with `code: USER_INACTIVE | TENANT_SUSPENDED` for blocked accounts.
  - Lowercase and trim the email on login.
- **FE impact:** the FE excludes `/auth/*` from its 401 handler, so a 401 here is safe. We already show `message`.

### AUTH-03
**The `warehouseId` claim is dropped.**

- **Evidence:** `warehouse-auth.service.ts:166` signs `warehouseId`, but `jwt.strategy.ts:16-21` doesn't copy it to `req.user`. None of `/auth/me`, `/users/me` or `/me` return it (API-04).
- **Required change:**
  - Expose `warehouseId` (and `typ`) on `req.user`.
  - Return `warehouseId` from `/users/me` for warehouse-desk sessions.
  - Use it as the default warehouse for WM endpoints that currently take `warehouseId` from the query (for example `/manager/clients/lookup`).
- **FE impact:** we'll show "Signed in at <warehouse>" in the header and stop sending `warehouseId` where the session implies it.

### SCOPE-01
**The global admin is scoped to the placeholder tenant.**

- **Evidence:**
  - GA and financier users are attached to "the first tenant by `createdAt`":
    - `src/financier-orgs/financier-orgs.service.ts:160-163`, `:552-555`
    - `prisma/seed.global-admin.ts:81-84`
  - GA endpoints filter by the JWT `tenantId`:
    - **`/admin/liens/:id/force-release`**: `src/admin-liens/admin-liens.service.ts:46-47`, `findFirst({ id, tenantId })`. It returns 404 for any lien outside the platform tenant.
    - `/admin/receipts` (`admin-receipt.service.ts:219`)
    - `/admin/warehouses` (`admin-warehouse.service.ts:37`)
    - `/dashboard/summary` (`dashboard.service.ts:25-26`)
    - `/admin/withdrawals` (`admin-withdrawal.service.ts:40`)
  - Not affected: `/admin/overview*`, `/admin/tenants/*` and the `/admin/financiers` list.
- **Impact:** lien enforcement by court order, the GA's core exception path, doesn't work for real tenants.
- **Required change:** in GA code paths, drop the tenant filter, or take the tenant from the route or query. Start with force-release.
- **Done when:** a GA can force-release a lien in any tenant.
- **FE impact:** none for force-release. The other GA screens only call platform-wide endpoints: `/admin/overview*`, `/admin/tenants*`, `/admin/financiers*`, `/admin/activity`, `/admin/network/warehouses` and `/admin/users/:id/*`.

### SCOPE-02
**Financiers only see and onboard platform-tenant warehouses.**

- **Evidence:** `src/warehouse-links/warehouse-links.service.ts` filters by the financier user's placeholder `tenantId`:
  - `listAvailableWarehouses` (`:97-117`)
  - `onboardWarehouse` (`:325-333`)
  - `listFinancierWarehouses` (`:153`)
- **Impact:** `FinancierOrg` is platform-level by design (`docs/backend-spec-financier.md`), but a financier can't partner with any real tenant's warehouse. The pledge flow depends on this link, so it only works on the platform tenant.
- **Required change:** remove the tenant filter from financier warehouse queries, and write the link using `warehouse.tenantId`.
- **Done when:** a financier sees warehouses from every ACTIVE tenant in `/financier/warehouses/available` and can onboard one.
- **FE impact:** none. We'll show the tenant name per warehouse if `tenantName` is added to the payload (requested).

### SCOPE-03
**No lien list or search for the global admin.**

- **Evidence:** `src/admin-liens/admin-liens.controller.ts` exposes only `POST :id/force-release` (`:41`) and `GET :id/force-release` (`:57`). The only lien list is financier-scoped.
- **Impact:** to force-release, the GA has to paste a lien UUID by hand. There's no way to find a lien by receipt number, client or financier.
- **Required change:** add `GET /admin/liens?search=&status=&financierOrgId=&tenantId=&page=&limit=`, returning `{ items, total, page, limit, totalPages }`. Each item should carry `id, status, quantity, remainingQuantity, unit, receiptNumber, commodity, client {id,name}, financierOrg {id,name}, tenant {id,name}, createdAt`. Also add `GET /admin/liens/:id`.
- **FE impact:** we'll replace the UUID text box on `/lien-enforcement` with a searchable lien picker.

### INF-02
**Swagger public, CORS default, and no security middleware.**

- **Evidence:**
  - `src/main.ts:73-86` always mounts `/api/docs`.
  - `:51-55` falls back to localhost origins with `credentials: true`.
  - There's no `helmet` and no `trust proxy`.
- **Required change:**
  - Mount Swagger only outside production, or behind auth.
  - Fail at boot in production when `CORS_ORIGINS` is unset.
  - Add `helmet()`, and set `app.set('trust proxy', 1)` when behind a load balancer (needed for SEC-06 to see the real client IP).
- **FE impact:** make sure `CORS_ORIGINS` includes the production FE origin and allows the `X-Active-Role` header.

### INF-03
**In-process schedulers and limiters.**

- **Evidence:**
  - `@Cron` jobs in `withdrawals.cleanup.service.ts:48` and `pledges/pledges.cleanup.service.ts:23`.
  - The map-based lookup limiter (`warehouse-manager.service.ts:585-644`).
- **Impact:** with more than one instance, every replica runs the crons and each keeps its own limit counters.
- **Required change:** run the crons as BullMQ repeatable jobs (Redis is already present) or behind a Redis lock, and move limiter state to Redis (SEC-06).

### INF-04
**List performance and safety.**

- **Evidence:**
  - **Unbounded `limit`**, with no cap and no NaN check:
    - `receipts.service.ts:38`
    - `trades.service.ts:29`
    - `withdrawals.service.ts:48`
    - `admin-activity.service.ts:13`
    - `admin-receipt.service.ts:212` caps at 100 but has no lower bound.
  - **N+1 queries:**
    - `admin-receipt.service.ts:161-166,272-277`: `resolvePolicy` runs per row.
    - `warehouse-links.service.ts:184-191`: rollups run per link.
    - `admin-tenants.service.ts:684-701`: 3 counts per tenant.
  - **Missing indexes:** no `(tenantId, createdAt)` composite index on `Receipt`, `Withdrawal` or `ActivityLog`, although the main lists use `where tenantId … orderBy createdAt desc`.
- **Required change:**
  - Clamp `limit` in one shared pipe with a default of 20. Use a max of 200 on the picker-feeding lists named below, and 100 elsewhere.
  - Batch the per-row lookups.
  - Add the composite indexes.
- **FE impact:** tables request 10 to 50. Some dropdown pickers load a whole list in one request and would be silently truncated by a lower cap:
  - `limit: 200` for `/admin/warehouses` and `/admin/managers` (assign, add-manager and fee-policy pickers).
  - `limit: 100` for `/receipts` (new-pledge form), the WM client receipts (deposit form) and the apply-to-warehouses modal.

  If you would rather cap at 100 everywhere, give us lightweight `?fields=id,name` option endpoints for warehouses and managers, and we'll switch the pickers to them.

### FEAT-01
**Document endpoints are stubs.**

- **Evidence:**
  - `GET /receipts/:id/pdf` returns `'PDF Buffer Stub'` (`src/receipts/receipts.controller.ts:79-85`).
  - `GET /receipts/:id/download` returns `'File Download Stub'` (`:87-93`).
  - `GET /commodities/:id/export` returns `'Export Stub'` (`src/commodities/commodities.controller.ts:69-79`).
  - `GET /withdrawals/:id/summary.pdf` doesn't exist.
- **Impact:** the FE had buttons wired to these that produced corrupt files. **We have removed those buttons** for launch.
- **Required change (product decision):** a warehouse receipt document is normally expected by depositors and financiers. If it's in launch scope, implement:
  - `GET /receipts/:id/pdf`: `application/pdf`, with `Content-Disposition: attachment; filename="<receiptNumber>.pdf"`.
  - `GET /commodities/:id/export?format=csv|xlsx`: correct content type and a real file.
  - Optionally, `GET /withdrawals/:id/summary.pdf`.
- **FE impact:** tell us when they're live and we'll re-add "Download receipt" (client receipt detail, WM receipt detail, withdrawal success) and "Export" (client commodity view).

### FEAT-02
**Clients have no payment destination for withdrawal fees.**

- **Evidence:**
  - `POST /withdrawals` returns the fee (`storageFee + handlingFee`, `withdrawals.service.ts:252`).
  - Payment is then self-declared via `POST /withdrawals/:id/confirm-payment`.
  - No endpoint exposes where the client should pay. There is no tenant or warehouse bank-account model.
- **Impact:** the FE previously showed a hard-coded demo account ("John Doe", 1234567890). **That has been removed.** The payment step now shows the amount and the withdrawal reference only, and tells the client to use the payment details their warehouse issued.
- **Required change:**
  - Add payment details per tenant, optionally overridable per warehouse: `bankName`, `accountNumber`, `accountName`, and an optional `instructions` text. The TA edits them.
  - Return them on the withdrawal create response and on `GET /withdrawals/:id`, as `paymentDestination { bankName, accountNumber, accountName, instructions? }`.
  - Better still, integrate Paystack (or another gateway) and replace self-declaration with a verified webhook (see PROD-01).
- **Done when:** a created withdrawal returns `paymentDestination` for the receipt's warehouse.
- **FE impact:** we'll render the destination (with copy buttons) when `paymentDestination` is present. The reference-only view stays as the fallback.

### DATA-01
**Money and quantities stored as `Float`.**

- **Evidence:**
  - `Withdrawal.quantity` and its fees (`prisma/schema.prisma:1037-1044`), `Loan.amount` (`:1080`) and `Trade` quantity and prices (`:1119-1121`) are `Float`.
  - `Receipt`, `Pledge` and `Lien` use `Decimal`.
  - `HANDLING_FEE = 10000` is hard-coded (`src/withdrawals/withdrawals.service.ts:22`).
- **Impact:** rounding drift on fees and on partial quantities once withdrawals and trades touch `Decimal` receipt quantities.
- **Required change:**
  - Migrate money and quantity columns to `Decimal`: money as `Decimal(18,2)` in minor-unit-safe arithmetic, quantity as `Decimal(18,3)`.
  - Move the handling fee into `StorageFeePolicy`, or into a tenant setting the TA can edit.
- **FE impact:** see API-03 for the wire format.

---

### API-06
**new — Transaction rows carry no warehouse name and no unit.**

- **Evidence:** the shared collector projects each row with `warehouseId` but no warehouse name, and `quantity: Number(r.quantity)` with no unit (`src/warehouse-manager/warehouse-manager.service.ts:1510-1560`). It feeds `/manager/transactions`, `/transactions` and `/admin/transactions`.
- **Impact:**
  - The Transaction reports table showed a raw UUID in the Warehouse column. **The FE now resolves names from the warehouse list** (an extra `/admin/warehouses?limit=200` request per session) and shows "—" when it can't.
  - Quantities render unlabelled, so "10" may be 10 tonnes or 10 bags. Rows of different commodities can't be compared safely.
- **Required change:** add to every transaction row:
  - `warehouseName` (and keep `warehouseId`),
  - `unit` (the commodity's `unitOfMeasure`),
  - `commodityId` alongside `commodity`.
- **Done when:** `GET /admin/transactions` returns `warehouseName` and `unit` on every row, for all four types.
- **FE impact:** we'll drop the lookup and render units directly. No breaking change — these are additive fields.

### API-08
**new — Commodity breakdown has no unit, so quantities are unlabelled.**

- **Evidence:** `getCommodityBreakdown` returns `{ name, quantity }` only (`src/dashboard/dashboard.service.ts:135-137`).
- **Impact:** the client dashboard's breakdown shows a bare number ("30") with no unit. Because a client can store tonnes and bags, no honest total or share can be computed from this payload alone.
- **Required change:** return `unit` (commodity `unitOfMeasure`) and `commodityId` per row. Don't total across units server-side.
- **Done when:** each row is `{ commodityId, name, quantity, unit }`.
- **FE impact:** the breakdown already groups by unit and labels quantities; today it falls back to "units" when the field is missing.

## P2: post-launch

### API-01
**Success and error envelopes differ.**

- **Success** (`src/common/interceptors/response.interceptor.ts:42-50`):
  `{ status: true, statusCode, responseCode: "00", responseMessage, responseData }`.
- **Error** (`src/common/filters/global-exception.filter.ts:68-74`):
  `{ status: <http number>, state: "error", message, technicalMessage, ...extras }`.

`status` is a boolean in one and a number in the other.

**Required change:** use one error shape:
`{ status: false, statusCode, responseCode: <CODE>, responseMessage, errors?, requestId, ...extras }`.
Keep the top-level extras the FE branches on: `code`, `attemptsRemaining`, `existing`, `available`, `unit`, `field`, `activeLienCount`. Please version the change or give us a date, because the FE parses `message` and `code` today.

### API-02
**Two pagination shapes.**

The older tenant modules and the newer financier and GA modules paginate differently:

| Shape | Modules |
|---|---|
| `{ data, meta: { page, limit, total, totalPages } }` | receipts, withdrawals, trades, commodities, me, notifications (plus `unreadCount`), managers, admin-warehouse, admin-receipt, admin-activity, inventory, warehouse-manager |
| `{ items, total, page, limit, totalPages }` | warehouse-links, financier-orgs, admin-tenants, admin-overview, pledges, liens, release-requests |

**Required change:** standardise on one shape (we suggest `{ items, meta: { page, limit, total, totalPages } }`) in a versioned change. The FE currently normalises both.

### API-03
**Decimals are serialised inconsistently.**

- Pledge and lien quantities and valuations are strings (`liens.service.ts:227-228`, `pledges.service.ts:225,232,934-935`).
- `/receipts` converts to numbers (`receipts.service.ts:103-104`).
- `/admin/receipts` spreads raw Prisma rows, so its values are Decimal strings (`admin-receipt.service.ts:167-168`).

**Required change:** pick one convention. We recommend decimal strings for every quantity and money field, documented in Swagger. The FE's `formatQty` accepts either.

### API-04
**There are three "current user" projections.**

| Endpoint | Returns | Notes |
|---|---|---|
| `/auth/me` (`auth.controller.ts:136-144`) | `id, email, firstName, lastName, tenantId, status, roles` | |
| `/users/me` (`users.service.ts:100-122`) | adds `middleName, contactEmail, phoneNumber, profilePhotoUrl`, PIN and 2FA flags | no `tenantId` |
| `/me` (`me.service.ts:610-646`) | yet another set | `roles` is a raw join array; returns `null` instead of 404 |

**The FE uses `/users/me`.**

**Required change:** make `/users/me` canonical, adding `tenantId`, `roles: string[]` and `warehouseId` (AUTH-03). Have `/auth/me` and `/me` return the same projection or deprecate them.

### API-05
**Receipt lists include superseded `SPLIT` parents.**

- **Evidence:**
  - `GET /manager/commodity-receipts` groups `SPLIT` under `CANCELLED` but returns those rows by default (`src/warehouse-manager/warehouse-manager.service.ts:1868+`).
  - The WM's registered-receipts table shows parent receipts (for example `WR-2026-452483FB`) next to their live children (`-A`, `-B`).
- **Required change:** exclude `supersededAt IS NOT NULL` / `status = SPLIT` from list endpoints by default, and add `?includeSuperseded=true` for audit views.

### API-07
**new — Trend endpoints skip empty periods, so charts collapse.**

- **Evidence:** buckets are built from a Map keyed by period and only written when something happened:
  - `/me/activity-trend` (`src/me/me.service.ts:762-789`)
  - `/manager/dashboard/movement` (`src/warehouse-manager/warehouse-manager.service.ts:2093+`)
  - the tenant dashboard's `commodityMovement` series
- **Impact:** a year with one busy month returns a single bucket, so the chart drew one column instead of a 12-month trend. Month keys are also ambiguous (`2026-06` rendered as "Jun 26", which reads as a date) and are built from server-local time.
- **Required change:** zero-fill every period between the window bounds (oldest → newest), return the window (`from`, `to`, `granularity`) in the payload, and document the timezone the buckets are cut in (UTC or tenant-local).
- **Done when:** a 1-year request returns 12 (or 13) ordered monthly buckets with explicit zeros.
- **FE impact:** the FE now fills gaps itself (`src/lib/series.ts`). It's tolerant of both shapes, so this is safe to ship at any time; we'll drop our filler afterwards.

### API-09
**new — Transaction detail envelope varies between shapes.**

- **Evidence:** `getTransactionDetail` returns a layered object. Field values appear at the root, inside `record`, or inside `receiptLineage`; the ledger arrives as `ledgerTrail`, `ledger` or `timeline`, and `receiptLineage` is typed as an array but ships as a single object.
- **Impact:** the FE walks all three layers and all three ledger keys to render one detail view (`wm-transaction-detail-modal.tsx`). Any new caller has to repeat that.
- **Required change:** settle one documented shape, e.g.
  `{ id, type, status, reference, client{…}, warehouse{…}, commodity{…}, quantity, unit, amounts{…}, receipt{…}, lineage[], ledger[] }`.
  Announce it as a versioned change; we'll switch in the same release.
- **Also:** tenant and global admins currently read `/manager/transactions/:type/:id` for detail, because `/transactions/:id` has to guess the type by trying each domain. Please confirm the `/manager/*` route is intended for admins, or give us an admin-scoped detail route.

### DATA-02
**new — No validity date for the client ID card.**

- **Evidence:** nothing on `ClientProfile` or the user projection models an ID-card expiry.
- **Impact:** the printable client ID card previously showed a hard-coded "Valid until 31 Dec 2026". **That has been removed** — a printed card must not carry an invented date.
- **Required change (product decision):** if cards should expire, add `idCardValidUntil` (or a tenant-level validity period) and return it on the client projection. If they don't expire, no change — we'll keep showing no expiry.

### CLEAN-01
**Cleanup.**

- **Empty modules**, still imported in `app.module.ts:16-30`: `financiers`, `tenants`, `warehouses`, `warehouse-receipts`, `reports` (4-line empty classes).
- **Duplicate route families:**
  - `/users/me*` vs `/me*`
  - `admin/grading-parameters` vs `admin/grading/*`
  - `admin/storage-fee-policies` vs `admin/storage-fees`
  - `/transactions` vs `/admin/transactions`
- **Dead code:**
  - `src/main.ts:1-36` is a commented-out old bootstrap.
  - `src/roles/roles.service.ts:1-46` is commented-out.
  - `FINANCIER_OFFBOARDED` notifications reuse `WAREHOUSE_LINK_REJECTED` (TODO at `financier-orgs.service.ts:511`).
- **Stale:**
  - The Swagger summary for `/admin/tenants/:id/managers` says "WMs only", but it returns TAs too (`admin-tenants.controller.ts:105`).
  - The tenant list's `managerCount` counts only WMs (`admin-tenants.service.ts:689`).
- **Stale docs:**
  - `api_structure_checklist.md` lists routes that don't exist: `/dashboard/system-status`, `/withdrawals/:id/summary.pdf` and `/trades/listings`.
  - `IMPLEMENTATION_LOG.md:7,63` claims all admin routes are TA-guarded, which SEC-05 shows is false.

### PROD-01
**Product decisions still open.** These aren't bugs. They are unimplemented parts of the domain that product needs to decide on:

- **Trades:**
  - The price is always 0: `trades.service.ts:158-160` ignores `dto.pricePerUnit`.
  - `PENDING_SETTLEMENT` is never used.
  - Settlement is TA-only with a `buyerId`, and there is no buyer-facing flow.
  - The FE now describes trading as "list for sale, settled by your warehouse operator".
- **Legacy loans:**
  - `LoanStatus.APPROVED` and `DEFAULTED` are never set, and `ledger.seize` (`inventory-ledger.service.ts:769`) is never called.
  - `/manager/financiers` and `POST /manager/clients/:id/loans` still use the tenant-scoped legacy `Financier` table.
  - The FE keeps the legacy loan screens for now. Please confirm whether loans are deprecated in favour of pledges and liens.
- **Withdrawal payment** is self-declared, with no payment gateway (`withdrawals.service.ts:583-623`). Decide whether launch needs Paystack, or a reference field plus TA verification.
- **Storage fees** are only computed at withdrawal. There is no periodic billing (`calculateFee` callers: `withdrawals.service.ts:244,426,855,941`).

---

## What the frontend relies on (please don't break these without telling us)

| Contract | Detail |
|---|---|
| Base path | `${API}/store/v1` |
| Auth header | `Authorization: Bearer <access_token>` |
| Persona header | `X-Active-Role: <ROLE>`. It is sent only for multi-role users and must only reduce permissions, never raise them. It must be allowed by CORS. |
| Login response | `responseData.access_token` and `responseData.user { id, email, roles[], tenantId }`. Warehouse select-manager returns the same, plus `user.warehouseId`. |
| Token | A standard JWT with `exp` in seconds. The FE ends the session at `exp`. |
| 401 | Any 401 outside `/auth/*` ends the session and redirects to sign-in. Don't use 401 for permission errors; use 403. |
| Error codes the FE branches on | `PENDING_WITHDRAWAL_EXISTS` (+`existing`), `INSUFFICIENT_AVAILABLE_QUANTITY` (+`available`, `unit`), `PIN_NOT_SET`, `PIN_REQUIRED`, `PIN_INCORRECT`, `PIN_FORMAT_INVALID`, `OTP_REQUIRED`, `OTP_INVALID` (+`attemptsRemaining`), `PASSWORD_REQUIRED`, `PASSWORD_INCORRECT`, `RECEIPT_NOT_PLEDGEABLE`, `INSUFFICIENT_AVAILABLE_VOLUME`, `FINANCIER_NOT_ONBOARDED`, `QUANTITY_INVALID`, `NO_PRICE_ON_FILE`, `LIEN_NOT_ACTIVE`, `QUANTITY_EXCEEDS_LIEN`, `RELEASE_REQUEST_NOT_PENDING`, `ACTIVE_LIENS_EXIST` (+`activeLienCount`), `CLIENT_NOT_ATTACHED` (+`hint`), field conflicts `{ code, field }` on 409 |
| Current user | `GET /users/me` |
| Receipt groups | `?status=ACTIVE \| LIENED \| CANCELLED` on `/manager/commodity-receipts` |
| Files | `GET /files/<key>` with the bearer token; the FE turns it into a blob URL. |

**Extra endpoints the FE now depends on:**

| Purpose | Endpoint | Note |
|---|---|---|
| Warehouse names for transaction rows | `GET /admin/warehouses?limit=200` | Only needed until API-06 lands |
| Transaction detail (TA/GA) | `GET /manager/transactions/:type/:id` | See API-09 |
| Client release requests | `GET /me/release-requests`, `POST /me/release-requests/:id/cancel` | Newly surfaced in the UI |

**Changes the FE made for launch that you should know about:**

- It removed every button that called FEAT-01 stubs.
- It removed the fake marketplace step from the trade flow.
- It stopped sending or storing refresh tokens.
- It enforces role-based page access on the client. The server-side `@Roles` guards remain the real boundary; see SEC-02 to SEC-05.
- It removed the hard-coded demo bank account from the withdrawal payment step (see FEAT-02) and the invented ID-card expiry (see DATA-02).
- It fills empty trend periods itself until API-07 lands, and resolves warehouse names itself until API-06 lands.
- Clients can now see and cancel their own release requests.

## Suggested order of work

1. **SEC-02, SEC-03, SEC-05 and SEC-07.** These close the data-access holes and are each small, contained changes.
2. **SEC-01, SEC-04, SEC-09 and SEC-10.** Configuration and cleanup, done in hours.
3. **INF-01 and SEC-06.** Infrastructure: object storage, and Redis-backed throttling.
4. **SEC-08, SCOPE-01 and SCOPE-02.** Financier and global admin correctness.
5. **AUTH-01, then everything else in P1.** Agree option A or B with the FE first. API-06 and API-08 are small additive payload changes and can ship any time.
6. **P2 items.** Do these as versioned contract changes, with a heads-up to the FE.

---

## Acceptance checklist

One row per item, in the order we suggest working through them. "Verified by" is the frontend engineer who confirms the change against the FE once it's on staging.

| # | ID | Sev | Change | Owner | Status | Verified by |
|---|---|---|---|---|---|---|
| 1 | SEC-02 | P0 | Reject intermediate tokens; never treat a missing user id as "all" | | ☐ | |
| 2 | SEC-03 | P0 | Ownership check on withdrawal/trade create | | ☐ | |
| 3 | SEC-05 | P0 | Remove WM from admin approve/reject; approver ≠ actor | | ☐ | |
| 4 | SEC-07 | P0 | Tenant/ownership check on `/files/*key` | | ☐ | |
| 5 | SEC-01 | P0 | Fail boot without `JWT_SECRET` | | ☐ | |
| 6 | SEC-04 | P0 | Delete or guard `/roles/assign/:userId` | | ☐ | |
| 7 | SEC-09 | P0 | Remove seeded passwords; rotate shared-env accounts | | ☐ | |
| 8 | SEC-10 | P0 | Log server errors; stop returning internals | | ☐ | |
| 9 | INF-01 | P0 | Object storage for uploads | | ☐ | |
| 10 | SEC-06 | P0 | Rate limits on auth, OTP and PIN | | ☐ | |
| 11 | SEC-08 | P0 | Block offboarded financier orgs and users | | ☐ | |
| 12 | SCOPE-01 | P1 | Global admin works across tenants (force-release first) | | ☐ | |
| 13 | SCOPE-02 | P1 | Financiers see warehouses in every tenant | | ☐ | |
| 14 | SCOPE-03 | P1 | `GET /admin/liens` list + detail | | ☐ | |
| 15 | AUTH-01 | P1 | Refresh/logout (option A or B — agree with FE) | | ☐ | |
| 16 | AUTH-02 | P1 | 401/403 status codes; lowercase login email | | ☐ | |
| 17 | AUTH-03 | P1 | Expose `warehouseId` on the session | | ☐ | |
| 18 | INF-02 | P1 | Swagger, CORS, helmet, trust proxy | | ☐ | |
| 19 | INF-03 | P1 | Crons and rate limiting safe for multiple instances | | ☐ | |
| 20 | INF-04 | P1 | Clamp `limit`; fix N+1s; composite indexes | | ☐ | |
| 21 | API-06 | P1 | `warehouseName` + `unit` on transaction rows | | ☐ | |
| 22 | API-08 | P1 | `unit` + `commodityId` on commodity breakdown | | ☐ | |
| 23 | FEAT-02 | P1 | Payment destination for withdrawal fees | | ☐ | |
| 24 | FEAT-01 | P1 | Receipt PDF / download / export (product decision) | | ☐ | |
| 25 | DATA-01 | P1 | Money and quantities to `Decimal` | | ☐ | |
| 26 | API-07 | P2 | Zero-fill trend buckets | | ☐ | |
| 27 | API-01 | P2 | One error envelope | | ☐ | |
| 28 | API-02 | P2 | One pagination shape | | ☐ | |
| 29 | API-03 | P2 | One numeric wire convention | | ☐ | |
| 30 | API-04 | P2 | `/users/me` canonical | | ☐ | |
| 31 | API-05 | P2 | Hide superseded `SPLIT` parents by default | | ☐ | |
| 32 | API-09 | P2 | Stable transaction-detail shape | | ☐ | |
| 33 | DATA-02 | P2 | ID-card validity (product decision) | | ☐ | |
| 34 | CLEAN-01 | P2 | Remove empty modules, duplicate routes, stale docs | | ☐ | |
| 35 | PROD-01 | P2 | Product decisions: trades, loans, storage-fee billing | | ☐ | |

**Contact:** the frontend team maintains this document; send questions with the item ID. Anything that changes a response shape (API-01 … API-09, DATA-01) should be agreed with us before release so we can ship the matching frontend change together.
