# Financier Role — Concept, Flow, Modules & Backend Responsibilities

> Source: founder walkthrough of the collateral-management model (July 2026).
> Status: working spec for the Financier role redesign.

---

## 1. The business in plain terms

SecureStore's operator is a **licensed collateral manager**. Banks ("financiers")
lend money to commodity traders/processors against commodities held in a
warehouse. The collateral manager is the bank's trusted eyes on the ground:

- The bank approves a facility (e.g. ₦100M) for a borrower.
- The borrower deposits commodities into a warehouse controlled (or co-controlled,
  dual-padlock) by the collateral manager's staff — our **Warehouse Manager** user.
- For every ₦10M of commodities confirmed and receipted, the bank releases
  ₦7–8M — the **haircut/discount**. Collateral value must always exceed the
  outstanding exposure so the borrower keeps skin in the game and the bank can
  liquidate below market without loss.
- The borrower cycles: deposit → receipt → drawdown → buy more commodities →
  deposit again, until the facility is fully drawn.

**Today this is manual**: a physical receipt is written at the warehouse, sent to
the office, countersigned, emailed to the bank, and the bank releases funds.
Weekly position reports go to the financier. Emails get missed; things get lost
in translation. The system's job is to digitize exactly this operation.

## 2. What the system IS and IS NOT

**The system manages collateral, not loans.**

| In scope | Out of scope |
|---|---|
| Deposits, grading, receipt generation | Loan eligibility, ceilings, credit decisions |
| Client pledging a receipt to a financier | Actual disbursement of funds |
| Financier accepting/rejecting a pledge → lien placed | Interest computation as a product feature |
| Lien enforcement (liened stock cannot be withdrawn) | Loan servicing / repayment collection |
| Client requesting release; financier approving release | Disputes between bank and borrower (court's problem) |
| Real-time positions replacing weekly reports | Bank's core loan system (possible future integration) |

The loan agreement, amounts, and repayment happen **outside the system** between
the bank and the borrower. If a borrower defaults and disputes, resolution is
via court order; only then can a **Global Admin** force-release a lien
(exceptional, audited override).

> ⚠️ Implication for existing code: `loans.ts` endpoints currently model amounts,
> interest, tenure, repayment. Per this direction, the core object is the
> **pledge/lien**, not the loan. Any loan figures the system holds are
> reference/annotation data supplied by the parties, not computed obligations.

## 3. Actors

| Actor | Role in the flow |
|---|---|
| **Warehouse Manager (WM)** | Collateral manager's field staff. Onboards clients, records deposits, triggers receipt generation. Unchanged. |
| **Client (depositor/borrower)** | Sees receipts on their dashboard. Pledges receipts to a financier; requests release; pays storage fees on exit. |
| **Financier (bank/FI)** | Onboards warehouses (signs agreement), receives pledges, places/holds liens, approves releases, monitors positions in real time. |
| **Tenant Admin / Global Admin** | Oversight; Global Admin holds the court-order force-release power. |

A note on warehouses: **a warehouse is a warehouse regardless of who owns it.**
A "single-user warehouse" (borrower's own facility under collateral management)
is just a warehouse with one registered client. No changes to warehouse or
client onboarding.

## 4. End-to-end flow (target state)

1. **Financier onboarding (platform level)** — a financier organization is
   created (via tenant request / admin), with its own users and 2FA.
2. **Warehouse onboarding (per warehouse)** — the financier signs the
   agreement covering a warehouse. From then on, that financier appears in the
   financier list for every client of that warehouse.
3. **Deposit → receipt** — client deposits commodities; WM records the deposit
   through the existing flow; a warehouse receipt is generated; client sees it
   on their dashboard. Unchanged.
4. **Pledge** — client selects a receipt, chooses a listed financier, enters
   the volume to pledge (full or partial), and submits. Existing flow.
5. **Financier decision** — financier is notified; reviews receipt details,
   grading, valuation; **accepts** (lien is placed on the pledged volume,
   confirmed with 2FA) or **rejects** (with reason). On acceptance the
   financier disburses funds off-system.
6. **Lien enforcement** — liened volume is locked: withdrawal, trade, and
   re-pledge of that volume are blocked by the backend, not just the UI.
7. **Ongoing monitoring** — financier's dashboard shows live positions:
   deposits into onboarded warehouses, collateral under lien, pledges pending,
   movements. This replaces the weekly report.
8. **Release (NEW flow)** — from the liened-receipts listing the client hits a
   **Request Release** action: picks receipt(s), quantity per receipt, and the
   requested date. Financier gets the request and accepts (lien lifted on that
   volume) or rejects. Partial release supported.
9. **Exit** — once unencumbered, the client pays storage fees and withdraws,
   trades, or (future) pushes to a marketplace.
10. **Exception path** — court-order release: Global Admin force-releases a
    lien with mandatory reason + document upload; fully audited.

## 5. Financier modules

Mapped to existing scaffolding where it exists.

### 5.1 Dashboard (`financier-dashboard/` — exists, reorient)
- Exposure summary: total collateral value under lien, by warehouse / client / commodity.
- Pending actions: pledges awaiting decision, release requests awaiting decision.
- Live activity feed: deposits/withdrawals in onboarded warehouses, new receipts.
- Collateral coverage indicators (value of lien vs. reference exposure, haircut view).

### 5.2 Warehouse Onboarding
- Directory of warehouses available to onboard; onboarding request + agreement
  (upload signed doc / e-sign later).
- List of onboarded warehouses with live stock position per warehouse.
- Offboarding (blocked while active liens exist).

### 5.3 Pledge Requests (inbox)
- Queue of incoming pledges: receipt, commodity, grade, volume, valuation, client.
- Accept (→ 2FA → lien placed) / Reject (reason required).
- History tab: accepted / rejected / expired.

### 5.4 Lien Portfolio (`lien-operations/` — exists, extend)
- All active liens, filterable by client / warehouse / commodity.
- Drill into receipt: grading, deposit history, current valuation.
- Partial-lien awareness: a receipt can be part-liened, part-free.

### 5.5 Release Requests (`loan-request/release-request-table.tsx` — exists, wire up)
- Queue of client release requests: receipts, quantities, requested date.
- Accept (→ 2FA → lien lifted on that volume) / Reject (reason).

### 5.6 Clients & Positions
- Per-client view: everything that client holds in onboarded warehouses,
  what's liened to *this* financier, movement history. Read-only.

### 5.7 Reports
- Position report (the weekly report, on demand + scheduled export).
- Transaction/movement reports. CSV/PDF export.

### 5.8 Notifications & Settings
- Notify on: new pledge, release request, deposit into a warehouse holding
  their lien, attempted withdrawal against liened stock, receipt nearing expiry.
- Org profile, team users, 2FA enforcement.

### Client-side additions (small)
- **Request Release** action button on liened receipts (listing + detail view),
  opening a flow: select receipts → quantity per receipt → requested date → submit.
- Pledge/release status tracking on the receipt detail.

## 6. Core state machine (receipt volume)

A receipt's volume is tracked in portions; states apply per portion:

```
AVAILABLE ──pledge──▶ PLEDGE_PENDING ──accept──▶ LIENED
    ▲                      │reject                  │
    │◀─────────────────────┘                        │
    │                                               ▼
    │◀──approve── RELEASE_PENDING ◀──request-release┘
    │                    │reject
    │                    ▼
    │                 LIENED (unchanged)
    └── (Global Admin force-release: LIENED ─▶ AVAILABLE, audited)
```

Invariants the backend must enforce:
- `liened + pledge_pending + available == receipt total volume` at all times.
- Liened volume cannot be withdrawn, traded, re-pledged, or transferred.
- A pledge can only target financiers onboarded to that receipt's warehouse.
- Only the lien-holding financier can approve release of its own lien.

---

## 7. Backend responsibilities

This is the contract the BE must fulfill. Frontend (web + mobile) are pure
consumers of these APIs.

### 7.1 Entities to own

| Entity | Key fields |
|---|---|
| `FinancierOrg` | name, license info, status, users[] |
| `WarehouseOnboarding` | financierId, warehouseId, agreementDoc, status (PENDING/ACTIVE/OFFBOARDED), signedAt |
| `Pledge` | receiptId, clientId, financierId, volume, valuationAtPledge, status (PENDING/ACCEPTED/REJECTED/EXPIRED), decisionReason, decidedBy, timestamps |
| `Lien` | pledgeId, receiptId, financierId, volume, status (ACTIVE/RELEASED/FORCE_RELEASED), placedAt, releasedAt |
| `ReleaseRequest` | lienId(s) + quantity per lien, requestedDate, status (PENDING/APPROVED/REJECTED), decisionReason |
| `ForceRelease` (audit) | lienId, adminId, courtOrderDoc, reason, timestamp |

### 7.2 Endpoints (indicative)

**Financier-facing**
- `GET  /financier/dashboard` — exposure summary, pending counts, activity feed
- `GET  /financier/warehouses` / `POST /financier/warehouses/:id/onboard` / `POST .../offboard`
- `GET  /financier/warehouses/:id/positions` — live stock position
- `GET  /financier/pledges?status=` — pledge inbox
- `POST /financier/pledges/:id/accept` (2FA-gated → creates Lien atomically)
- `POST /financier/pledges/:id/reject` (reason required)
- `GET  /financier/liens?client=&warehouse=&commodity=`
- `GET  /financier/release-requests?status=`
- `POST /financier/release-requests/:id/approve` (2FA-gated) / `.../reject`
- `GET  /financier/clients/:id/positions`
- `GET  /financier/reports/positions?asOf=` / `.../movements?from=&to=` (+ export)

**Client-facing (additions to existing `/me/*` surface)**
- `GET  /me/receipts/:id/encumbrance` — available vs pending vs liened volume
- `GET  /me/financiers?warehouseId=` — only financiers onboarded to that warehouse
- `POST /me/pledges` — receiptId, financierId, volume
- `POST /me/release-requests` — [{lienId, quantity}], requestedDate
- `GET  /me/pledges`, `GET /me/release-requests` — status tracking

**Admin**
- `POST /admin/liens/:id/force-release` — Global Admin only, reason + court-order doc mandatory, immutable audit entry

### 7.3 Business rules to enforce server-side

1. **Volume accounting** — pledge/lien/release are volume-level operations on a
   receipt; totals must reconcile (see invariants above). Concurrency-safe
   (no double-pledge of the same volume under race).
2. **Withdrawal guard** — withdrawal, trade, and transfer endpoints must reject
   any quantity that dips into liened or pledge-pending volume.
3. **Financier eligibility** — pledge creation validates an ACTIVE
   `WarehouseOnboarding` between the financier and the receipt's warehouse.
4. **Decision authority** — only users of the pledge's target financier can
   accept/reject it; only the lien holder can approve its release. 2FA required
   on accept-pledge and approve-release.
5. **Storage-fee gate** — final withdrawal after release still passes through
   the existing storage-fee settlement flow.
6. **No loan math** — the system stores no computed interest/repayment
   obligations. Any monetary figure on a pledge is reference data. (Existing
   `/loans/*` surface to be repositioned or retired accordingly — decision needed.)
7. **Audit trail** — every pledge decision, lien placement, release, and
   force-release is an immutable audit event with actor, timestamp, and reason.
8. **Notifications** — emit events (in-app + email) for: pledge created,
   pledge decided, release requested, release decided, deposit into an
   onboarded warehouse, blocked-withdrawal attempt on liened stock.
9. **Real-time positions** — dashboard/position endpoints reflect current
   ledger state, not batch snapshots; this is the product's replacement for
   weekly reporting.

### 7.4 Open questions for the BE conversation

- Do pledges expire if the financier never responds? (Recommend: yes, configurable TTL.)
- Valuation source for collateral value on dashboards — WM-entered price at
  deposit, or a reference price feed?
- Does `WarehouseOnboarding` need tenant-admin approval, or is it
  financier-initiated + agreement upload only?
- Fate of the existing `/loans/*` endpoints (repurpose as pledge annotations
  vs. retire): needs an explicit call before FE rework.
