# Backend Spec — Global Admin Module

> Status: ✅ **IMPLEMENTED AND INTEGRATED** (July 2026). Every route below is
> live in `AdminTenantsModule` / `AdminOverviewModule` and matches the FE's
> `adminGlobalRoutes` verbatim. As-built deltas are marked inline.
> Source of truth for shapes: [`src/api/types/admin-global.ts`](../src/api/types/admin-global.ts)
> and [`src/api/endpoints/admin-global.ts`](../src/api/endpoints/admin-global.ts).
> Field names, casing and status literals below are what the FE already parses —
> match them exactly.

---

## 1. Why this module exists

The product decision (July 2026): **the Global Admin owns the two commercial
relationships** — institutions (tenants) and financiers — because both tie
directly to SecureStore's licensing revenue, and neither party creates the
other. Concretely:

| Action | Owner | Rationale |
|---|---|---|
| Create / suspend an **institution** (tenant) | **GLOBAL_ADMIN** | Platform-level commercial onboarding. |
| Create / suspend / **offboard** a **financier** | **GLOBAL_ADMIN** | *Moved from TA.* A financier is the bigger entity and is often the one requiring tenants to onboard warehouses. |
| Approve a financier's **warehouse link** | **TENANT_ADMIN** | A warehouse is a subset of its tenant — consent stays with the owner. |
| Hire WMs, configure fees/grading, run operations | **TENANT_ADMIN** | Unchanged. |
| Force-release a lien (court order) | **GLOBAL_ADMIN** | Unchanged (already shipped). |

Financier KYC is a **one-time onboarding**, same as a tenant. The
warehouse↔financier relationship is a separate, consent-based interaction
between two already-onboarded parties.

**Read scope:** the GA sees everything down to the **warehouse-manager**
level (institutions, their warehouses, their managers, platform statistics)
— but read-only. The GA does not operate a tenant's day-to-day.

---

## 2. Conventions (unchanged from the financier module)

- Envelope: `{ status, statusCode, responseCode, responseMessage, responseData }`.
- Paginated: `{ items, total, page, limit, totalPages }`; `page`/`limit` query params.
- Money and quantities are **decimal strings**; dates are ISO strings.
- All routes below are **`GLOBAL_ADMIN` only** and served under `/store/v1`.
- Errors: non-2xx with `status:false`, human `responseMessage`, machine `responseCode`.

---

## 3. Institutions (tenants)

### `GET /admin/tenants?search=&status=&page=&limit=`
`status` ∈ `ACTIVE | SUSPENDED`. Returns `Paginated<TenantAdminItem>`:
```json
{
  "id": "…", "name": "Sahel Collateral Managers Ltd", "slug": "sahel-collateral",
  "logoUrl": null, "status": "ACTIVE",
  "warehouseCount": 4, "managerCount": 7, "clientCount": 61,
  "createdAt": "2026-02-11T…"
}
```
The three counts are rendered per row — compute them server-side.

### `POST /admin/tenants`
```json
{
  "name": "Sahel Collateral Managers Ltd",
  "slug": "sahel-collateral",
  "contactEmail": "ops@sahel.com",
  "phoneNumber": "+234…",
  "address": "…",
  "firstAdmin": { "firstName": "Amina", "lastName": "Yusuf", "email": "amina@sahel.com" }
}
```
Only `name` and `firstAdmin` are required; derive `slug` from `name` when omitted.
Creates the tenant **and its first TENANT_ADMIN user** in one step (the
chicken-and-egg fix — someone must be able to sign in).

Response `responseData` — **mirrors the financier-create shape**:
```json
{
  "tenant": { …TenantAdminItem… },
  "credentials": { "email": "amina@sahel.com", "temporaryPassword": "…" }
}
```
`temporaryPassword` is returned **exactly once**; the FE shows a one-time
hand-off screen. Send the welcome mail to the admin's contact email as well.

### `GET /admin/tenants/:id` → `TenantDetail`
`TenantAdminItem` plus:
```json
{
  "contactEmail": "…", "phoneNumber": "…", "address": "…",
  "receiptCount": 240, "activeLienCount": 12,
  "storedValue": "418500000.00", "lienedValue": "96000000.00", "currency": "NGN"
}
```
`storedValue` / `lienedValue` are current-market values (same
`commodity_prices` basis as `Lien.currentValuation`).

### `POST /admin/tenants/:id/suspend` — body `{ "reason"?: string }`
### `POST /admin/tenants/:id/reactivate`
Both return the updated `TenantAdminItem`. Suspension blocks sign-in for the
tenant's users; it must **not** touch stored commodities or existing liens
(it is reversible). Record the reason on the audit trail.

### `GET /admin/tenants/:id/managers` → `TenantManagerItem[]`
```json
[{ "id":"…","firstName":"…","lastName":"…","email":"…","managerCode":"WM-001",
   "status":"ACTIVE","warehouseCount":2,"createdAt":"…" }]
```

### `GET /admin/tenants/:id/warehouses` → `TenantWarehouseItem[]`
```json
[{ "id":"…","name":"Kano Central Depot","code":"WHS-KAN-001","location":"Kano",
   "status":"ACTIVE","capacityMt":"5000","utilisationPct":72,
   "managerCount":2,"clientCount":18,"activeReceipts":31 }]
```
`utilisationPct` is a **number 0–100** (current stock ÷ capacity), or `null`
when capacity is unknown — the FE renders a meter and hides it on `null`.

---

## 4. Platform overview (dashboard)

### `GET /admin/overview` → `GlobalOverview`
```json
{
  "tenants":     { "total": 8, "active": 7, "suspended": 1 },
  "financiers":  { "total": 3, "active": 3, "suspended": 0 },
  "warehouses":  { "total": 21, "active": 19 },
  "people":      { "managers": 34, "clients": 480 },
  "collateral":  { "totalLienedValue": "96000000.00", "currency": "NGN", "activeLiens": 12 },
  "receipts":    { "active": 512, "liened": 63, "issuedThisMonth": 88 }
}
```

### `GET /admin/overview/trend?days=7|30|90` → `NetworkTrendPoint[]`
One point **per day**, ascending, zero-filled for days with no activity:
```json
[{ "date": "2026-07-01", "receiptsIssued": 12, "pledgesCreated": 3, "liensPlaced": 2 }]
```
All three are counts on one shared axis (the FE never uses a second y-scale).

### `GET /admin/overview/distribution` → `TenantDistributionItem[]`
```json
[{ "tenantId":"…","name":"Sahel…","warehouses":4,"clients":61,
   "storedValue":"418500000.00","lienedValue":"96000000.00" }]
```
The FE sorts by `storedValue` and renders the top 6.

---

## 5. Network warehouses (cross-tenant)

### `GET /admin/network/warehouses?search=&tenantId=&page=&limit=`
Returns `Paginated<NetworkWarehouseItem>` — `TenantWarehouseItem` plus:
```json
{ "tenantId":"…","tenantName":"Sahel…","storedValue":"…","lienedValue":"…" }
```
`search` should match warehouse name, code, location **and** tenant name.
This is deliberately separate from the existing tenant-scoped
`GET /admin/warehouses`, which stays as-is.

---

## 6. System activity (audit stream)

### `GET /admin/activity?severity=&limit=&page=`
`severity` ∈ `INFO | WARNING | CRITICAL`. Returns `Paginated<SystemActivityItem>`:
```json
{
  "id": "…",
  "type": "tenant.created",
  "summary": "Sahel Collateral Managers Ltd was onboarded",
  "actorName": "Ada Okafor",
  "tenantName": "Sahel Collateral Managers Ltd",
  "severity": "INFO",
  "at": "2026-07-22T09:14:00Z"
}
```
`type` is a dotted event key; the FE humanises the tail for the heading and
prints `summary` verbatim, so `summary` must be a complete sentence.

Suggested severities: `INFO` for onboardings/approvals, `WARNING` for
suspensions/rejections/offboards, `CRITICAL` for `lien.force_released` and
auth/security events.

---

## 7. Financier changes (extends the existing module)

### `POST /admin/financiers/:id/offboard` — **NEW**, `GLOBAL_ADMIN` only
Body: `{ "reason": string }` (required).

Terminal close-out, distinct from the reversible `suspend`:
- sets `status` → **`OFFBOARDED`** (new third literal on `FinancierOrgStatus`,
  already added FE-side: `ACTIVE | SUSPENDED | OFFBOARDED`);
- drops/deactivates their `WarehouseLink` rows so no client can pledge to them;
- **refuse with 409 `ACTIVE_LIENS_EXIST`** (carrying `activeLienCount`) while
  they still hold collateral — same guard as warehouse offboarding;
- writes a `financier.offboarded` audit row with the reason.

Returns the updated `FinancierOrgAdminItem`.

### Authorization change on existing routes
`POST /admin/financiers` (create), `/suspend` and `/reactivate` should narrow
from `TENANT_ADMIN, GLOBAL_ADMIN` to **`GLOBAL_ADMIN` only**.
`GET /admin/financiers` (list) and `GET /admin/financiers/:id/users` stay
readable by `TENANT_ADMIN` — a TA still needs to see who can finance their
clients. The FE already hides all mutating affordances from a TA.

`GET /admin/warehouse-links` + `/approve` + `/reject` stay with the
**TENANT_ADMIN** (plus GA) exactly as today.

---

## 8. Open questions — ANSWERED AS SHIPPED

1. **Tenant slug uniqueness** — global. `409 { code: "TENANT_SLUG_TAKEN",
   field: "slug" }`, plus `409 { code: "TENANT_NAME_TAKEN", field: "name" }`
   on a name clash. The FE renders these **inline on the offending input**
   (via `extractApiConflict`) and suppresses the toast.
2. **Suspend cascade** — see §9; the blast radius was deliberately narrowed
   after review. Blocks NEW sign-ins only; existing JWTs live until expiry.
3. **Trend zero-filling** — server-side; every day in the window returns a
   row, `0` where there was no activity.
4. **`people.clients`** — distinct users holding the `CLIENT` role
   platform-wide (not attachments).
5. **Activity retention** — reuses the existing `ActivityLog` table.
   Mapping: `type ← action`, `summary ← description`, `severity ←
   metadata.severity` (defaults to `INFO`). `tenant_id` is now nullable so
   platform-level events (financier lifecycle, force-release) can log
   without a fake tenant scope.

### Error-body shape (all endpoints)

The global exception filter returns
`{ technicalMessage, message, ...extras, status, state: "error" }` — any
structured keys the service attaches (`code`, `field`, `activeLienCount`)
arrive as **top-level** keys. The FE reads them with
`extractApiConflict()` (`src/lib/api-conflict.ts`).

### Emitted activity types

`tenant.created`, `tenant.suspended`, `tenant.reactivated`,
`financier.created` (INFO), `financier.suspended` (WARNING),
`financier.reactivated` (INFO), `financier.offboarded` (WARNING, carries
reason), `warehouse_link.approved` (INFO), `warehouse_link.rejected`
(WARNING), `lien.force_released` (CRITICAL, carries reason + court-order
URL). The GA System Activity page renders all of these generically.

### Warehouse utilisation

`utilisationPct` is computed from a real MT sum via
`quantityToMt()` (handles KG/MT/BAG/LITRE). Lines whose unit can't be
converted are **skipped rather than approximated** — so a warehouse holding
LITRE commodities reads low until `commodities.standardDensityKgPerLitre`
is set. The FE already treats `null` as "no meter".

---

## 9. Two levels of suspension (July 2026 revision)

"Suspension" was one word covering two different problems. Both now exist,
and they are **not** substitutes for each other.

| Problem | Tool | Endpoint |
|---|---|---|
| "Amina left / is under investigation" | **Person-level** — disable the individual | `POST /admin/users/:userId/disable` |
| "Sahel hasn't paid in 90 days" | **Org-level** — pause the organisation | `POST /admin/tenants/:id/suspend` |
| "GA lost trust in Beige Bank" | **Financier-level** — terminal offboard | `POST /admin/financiers/:id/offboard` |

### 9.1 Person-level — `POST /admin/users/:userId/{disable,enable}`
`GLOBAL_ADMIN` only. Body on disable: `{ "reason"?: string }`. Flips
`User.status` between `INACTIVE` / `ACTIVE`, blocks the next sign-in with
`400 { code: "USER_INACTIVE" }`, and is idempotent. Refuses
`CANNOT_DISABLE_SELF` when the caller targets their own account. Works
across every role (TA, WM, CLIENT, FINANCIER, other GAs) and writes to
`ActivityLog` (WARNING on disable, INFO on enable).

Returns `AdminUserRecord` — `{ id, firstName, lastName, email, contactEmail,
status, tenantId, financierOrgId, updatedAt }`.

### 9.2 Org-level blast radius — **narrowed**
Suspending an EXTERNAL tenant blocks **only that tenant's staff**:

| Who | Signs in? | Why |
|---|---|---|
| The tenant's TA / WM | ❌ blocked | They're staff of the delinquent org — that's the lever |
| The tenant's **clients** | ✅ allowed | Their commodities are their own property; access must not depend on their WM's employer paying a bill |
| Financiers with liens there | ✅ allowed | Their exposure is real collateral; they need visibility |
| Global Admin | ✅ allowed | Platform user |

### 9.3 `TenantType` — INTERNAL vs EXTERNAL
`TenantAdminItem.type: "INTERNAL" | "EXTERNAL"` (SecureStore's own operation
vs a licensee). `POST /admin/tenants` accepts an optional `type`, defaulting
to `EXTERNAL`. Suspending an INTERNAL tenant is refused with
`400 { code: "INTERNAL_TENANT_CANNOT_BE_SUSPENDED" }`.

**FE handling**: internal rows carry an "Internal" badge and their suspend
action is present-but-disabled (labelled "Internal — cannot suspend") so the
rule is legible rather than mysteriously missing; the Add Institution drawer
opens on "A customer" with "SecureStore" as the secondary choice.

### 9.4 Outstanding contract gap — listing Tenant Admins
`GET /admin/tenants/:id/managers` filters to `WAREHOUSE_MANAGER`, so the GA
console can disable WMs but **cannot see a tenant's admins** — while the
product ask is explicitly to disable tenant admins. Requested fix (either
works, the FE already supports both):

1. Widen that endpoint to include `TENANT_ADMIN` users, **and add a `role`
   field** to each row; or
2. Add `GET /admin/tenants/:id/admins` with the same row shape.

`TenantManagerItem.role?: string` is already in the FE types and the People
list badges "Admin" / "Manager" whenever `role` is present — no further FE
change needed once the BE returns it.
