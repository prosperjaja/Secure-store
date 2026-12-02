# Frontend reply: phase 2 (batches 2A to 2D)

**For:** secure-store-BE engineers.
**Replies to:** `fe-handoff-phase-2.md` (2A), `fe-handoff-phase-2b.md`, `fe-handoff-phase-2c.md`, `fe-handoff-phase-2d.md`, `fe-reply-phase-1.md` and `api-error-codes.md`, all in `secure-store-BE/docs/`.
**Frontend:** branch `chore/prelaunch-overhaul` in secure-store-fe, uncommitted, 25 September 2026. FE paths are relative to the FE repo root.
**Checked against:** your branch `fix/phase-0-containment` (uncommitted). We used the handoffs and `api-error-codes.md`, and read your code where they left something open.

## Summary

Phase 2 is done on our side. One item waits until we build the feature it serves (2C §9, document editing). We have six asks, [at the end](#asks).

| Batch | What it covered | Status |
|---|---|---|
| 2A | Offboarded and suspended banks, maker-checker, file access, role limits | Done. §5 and §6 needed no change |
| 2B | Desk PIN, the depositor's code, PIN lockout, codes tied to a request | Done |
| 2C | Cancel, pledges, marketplace, suspended banks, admin tools, exports, fee codes | Done, except §9 |
| 2D | Reference prices, payment accounts, fees, global admin, units on rows | Done |
| Phase-1 reply | Stable codes, `RELEASE_ALREADY_PENDING`, dashboard ids | Done |

Everything was tested in the browser against mocked responses shaped like your docs and code. Nothing has run against your branch yet (ask F).

---

## Batch 2A

- **§1 `ORG_OFFBOARDED`:**
  - **At sign-in**, the form gives way to a screen: "Your organisation has been offboarded. You can no longer sign in with this account." It has a "Sign in with another account" button.
  - **Mid-session**, the first 403 with this code from any route clears the session and loads that screen. Since 2D moved sign-in refusals to 403, we skip `/auth/` calls there: the sign-in page handles its own.
  - See `src/components/auth/sign-in/sign-in.tsx` and `src/lib/axios-config.ts`.
- **§2 `SELF_APPROVAL_NOT_ALLOWED`:**
  - The tenant admin's approval modal shows your suggested copy at the top and disables Approve. Reject stays available.
  - The same modal now also shows who confirmed a withdrawal's payment (2D §3), so the reason is visible before anyone tries.
  - See `src/components/receipt-management/tenant-admin/receipt-details-modal.tsx`.
- **§3 Bank offboarding copy:** "Their users are signed out and can't sign in again."
- **§4 Suspended bank:** first a full-page state; replaced by a banner in 2C §4.
- **§5 Files that return 404 · no change:** images fall back to their placeholder, and the document viewer shows an error.
- **§6 Role limits · no change:**
  - The FE creates withdrawals and trades only from client screens, or through `/manager/clients/:id/…`.
  - It never calls `POST /loans`, `/withdrawals/:id/complete` or `/admin/withdrawals/*`.
  - The admin receipt approve, reject and deposit-edit calls come from tenant-admin screens only.

## Batch 2B

- **§1 The desk PIN** (`src/components/auth/warehouse-sign-in/warehouse-sign-in.tsx`):
  - After a manager picks their name, a 4-digit PIN step sends `pin` with `select-manager`. Refusals show inline:
    - `PIN_INCORRECT` gives the attempts left.
    - `PIN_LOCKED` shows a countdown from `retryAfterSeconds`; another manager can still sign in.
    - `PIN_NOT_SET` says to sign in with their own account and set a PIN in Settings.
  - `TENANT_SUSPENDED` shows a notice at any step.
  - A wrong email or password (401) shows inline, not as your message.
  - A reused change token (401) sends the desk back to the credential step, with a note.
- **§2 The depositor's code on on-behalf actions:**
  - For withdrawals and trades filed by a manager, the code step now always shows, whatever the client's 2FA setting.
  - The code request sends `resourceId` (the receipt), and the create sends `otp`. The step says the code always goes to the client.
  - We deleted the unused on-behalf loan route (`wmRoutes.createClientLoan`).
- **§3 On-behalf "confirm payment":** the code step is gone, and confirm-payment sends an empty body.
- **§4 PIN lockout:**
  - `PIN_LOCKED` is in `SEC_ERR`, with copy such as "Too many wrong PINs. Try again in 12 minutes."
  - `PIN_INCORRECT` shows the attempts left everywhere a PIN is typed: the transaction gate, the desk and the change-PIN form. The change-PIN form clears the current-PIN field after a wrong or locked PIN.
- **§5 Bank staff list:** when a user has no contact line (tenant admins see none), the list leaves it out. `email` is now optional on the type.
- **§6 Keeping a typed code:**
  - A code is cleared only after `OTP_INVALID`, `OTP_EXPIRED` or `OTP_EXHAUSTED`, and a PIN only after `PIN_INCORRECT` or `PIN_LOCKED`. Any other refusal keeps both.
  - This covers withdrawals, trades, a client's pledges, the bank accepting a pledge and the bank approving a release.
- **§7 The client's own code:** `resourceId` is sent for withdrawals, trades and pledges.
- **§8 Checks:**
  - `TRADED_OUT` already reads "Traded out" and sits in the closed tab.
  - The trade detail shows the viewer's own side (see [Marketplace](#marketplace-2c-3)).
  - The persona switcher reads roles from `/users/me`.
  - A bank's `null` figures show as "—".
  - The bank's code countdown uses your `expiresIn`, which is now 600.

## Batch 2C

- **§1 Cancel a pending withdrawal:**
  - Cancel now uses `POST /withdrawals/:id/cancel` with `{ reason }`.
  - In the manager's withdrawal view it asks first, with an optional reason.
  - The client's "Cancel and start over" uses the same route.
- **§2 Pledges from an active receipt only:**
  - "Pledge to financier" appears only on an ACTIVE, approved receipt. It's capped at the smaller of the lot's available volume and that receipt's own quantity.
  - On a held or closed receipt of a lot, a line says to open the lot's active receipt.
  - The new-pledge picker lists active, approved receipts only.
- **§3 The marketplace:** see [Marketplace](#marketplace-2c-3).
- **§4 Suspended bank: a banner, not a lockout:**
  - The status comes from `GET /financier/me`, and is read again after any refused action.
  - The banner says what still works and what's paused, and has "Check again".
  - Accepting a pledge, onboarding or offboarding a warehouse, and saving settings are disabled with a tooltip. Everything else works.
  - `FINANCIER_ORG_SUSPENDED` is no longer silent, since only those actions return it now.
- **§5 Exports:**
  - The client page uses `GET /me/transactions/export` with the table's type and search.
  - The tenant admin's reports page gained an "Export CSV" button using `/admin/transactions/export?format=csv` and the page's filters.
- **§6 Admin recovery tools:** see [Global admin](#global-admin-2c-6-and-2d-1-5).
- **§7 Storage-fee codes:**
  - Both codes have our copy.
  - **Withdrawal form:** it says up front when the prefill has no policy, and disables Continue. Either code from the quote shows on the form.
  - **Fee policy form:** it explains `FEE_POLICY_UNIT_MISMATCH` before submitting, from the commodity's unit, bag weight and density. That mirrors your `assertPriceable`.
  - **We don't show your message:** it contains raw enums such as `PER_MT_PER_MONTH` and `UNIT`.
  - **Fixing the cause:** the FE had no way to give an existing commodity a bag weight or density, and none for density at all. We added "Edit commodity" (`PATCH /admin/grading/commodities/:id`) and a density field.
- **§8 Transactions:**
  - There's a "Releases" tab, and rows read "Release request · Harvest Bank". The Pledges tab now gets pledge rows.
  - **Details:** pledges show the bank. A release request shows its liens and uses the receipt number as its reference.
  - The pledges card mentions `loans` as "plus N earlier loans".
- **§9 Client documents and directors · later:**
  - We'll use merge-by-id when we add document editing.
  - Manager edit doesn't send `warehouseIds`.
- **§10 Stock numbers · no change:** the manager's commodity `summary` type gained `available` and `pledged`.

### Marketplace (2C §3)

- **Listings:**
  - `GET /trades/listings` drives the marketplace, with All, Yours and Ending soon views. `isMine` compares `seller.id`.
  - A listing's details come from its row, because `GET /trades/:id` answers only the two parties.
- **A price when listing:**
  - The trade form takes a price per unit (₦, at most 2 decimals) and shows a live total, rounded the way you round it. It offers the organisation's reference price.
  - The review and success steps show both figures.
  - The manager's route takes the same body.
- **Delist:** the seller's own listings have "Delist", with a confirmation. A tenant admin, acting as admin, can cancel any listing.
- **Expiry:** every listing shows when it ends. It turns amber within 3 days, and reads "Ended" after.
- **After settlement:**
  - The trade detail shows the viewer's own side: the buyer sees their new receipt, the seller their lot as "Traded out". The client's transaction detail no longer shows the seller's receipt to the buyer, and it shows the trade's value.
  - Notification links open the trade.
- **The code step:** see 2B §2 and §6.

## Batch 2D

- **§1 Reference prices:** a new "Reference prices" tab in the tenant admin's settings (`src/components/settings-setup/tenant-admin/reference-price-*.tsx`):
  - **List:** each commodity with its price per unit, when it took effect and who set it. Unpriced commodities are marked, with a nudge built from `unpriced`.
  - **Set price:** in the commodity's own unit, with an optional future start date.
  - **Detail:** the current price, scheduled prices and the full history.
  - **`PRICE_UNIT_MISMATCH`:** shown inline, and the form switches to `expectedUnit`.
  - The global admin dashboard's `unpricedLiens` is covered in [Global admin](#global-admin-2c-6-and-2d-1-5).
- **§2 Where clients pay:**
  - **Settings tab:** "Payments" in the tenant admin's settings (`src/components/settings-setup/tenant-admin/payment-*.tsx`). It covers the handling fee and the organisation's account, and each warehouse's own account or the organisation's, with reset. Removal and reset are confirmed first.
  - **Client payment step:** shows `paymentDestination` as a bank card with copy buttons for the account number, amount and reference. It falls back to today's reference-only view when that's null.
  - A resumed withdrawal reads its destination from `GET /withdrawals/:id`.
- **§3 Fees:**
  - **Quote and create:** the quote sends `plannedDate`. Create and edit refuse past dates. The copy now says the fee covers storage through the planned date, and that collecting later adds a late fee plus the penalty.
  - **Manager's withdrawal view:** "Paid by the client", "Late fee if dispatched now" from `delta`, and a dispatch note. It also shows the payment record (`paidAmount`, `paidAt`, `feeLockedThrough`, `lateFee`) and who did what (`actors`).
  - **Dispatch toast:** names the late fee when there is one.
- **§4 Deposits need a fee policy:** both codes show in the deposit form in the manager's terms, for example "Ask your tenant admin to add one, then record the deposit."
- **§5 Global admin:** see [Global admin](#global-admin-2c-6-and-2d-1-5).
- **§6 Sign-in 401 and 403:**
  - A wrong email or password shows inline, with no toast.
  - Blocked accounts are unchanged, since we branch on `code`.
  - The offboarded redirect skips `/auth/`, and emails are trimmed.
- **§7 The desk session:**
  - The sidebar says "At the Kano Central desk".
  - In a desk session, the client lookup and the registration pre-check stop sending `warehouseId`.
- **§8 Units and names on rows:**
  - The warehouse-name lookup is gone; names come from the rows.
  - Quantities show their units in the tenant admin's table and recent activity.
  - Commodity breakdown rows are keyed by `commodityId`.
- **§9 Rejection reasons:** both reject dialogs send `reason`, limited to 500 characters, and the toasts say the client is told.
- **§10 Banks see every organisation's warehouses:** the bank's warehouse list and its onboarding picker show each warehouse's organisation.
- **§11 Notifications:**
  - **`BANK_DETAILS_CHANGED`:** highlighted, with "Didn't ask for this change? Contact your warehouse straight away." It opens the client's profile.
  - **`PAYMENT_ACCOUNT_CHANGED`:** has a bank icon and opens the payment settings.
  - **Links now depend on who's reading:** a trade or withdrawal notification opens a page that role can open.
- **§12 Amounts · no change:** the new routes' decimal strings are handled as strings.

### Global admin (2C §6, and 2D §1 and §5)

- **Lien search** (`/lien-enforcement`) replaces the lien-id box:
  - **Search:** by receipt number, client, bank or lien id on `GET /admin/liens`, with status, bank and organisation filters and paging.
  - **Rows:** each leads with the receipt, client and bank, then the organisation and warehouse, and what's under lien.
  - **Detail:** a row opens the lien from `GET /admin/liens/:id`.
  - **Force release:** starts from there, in any organisation. The flow is unchanged: court order upload, ruling and confirmation.
- **The Onboarding tab on `/financiers`:**
  - It's read-only for global admins, with no Approve or Reject.
  - It lists every organisation's requests, with each warehouse's organisation.
  - Tenant admins still decide their own organisation's requests.
- **Organisation recovery:** a new "Admin access" section in the institution drawer, with three tools. Each tool notes that it's logged.
  - **Add a tenant admin:** the credentials are shown once, as at tenant creation.
  - **Send a reset link:** the masked `sentTo` is shown. For a disabled account, the tool offers to enable it first.
  - **Change a contact email:** it says the sign-in email doesn't change.
- **Unpriced liens:** when `unpricedLiens` is above 0, the dashboard's lien value (and the lien search page) says, for example, "4 liens aren't valued: their commodity has no reference price".

---

## Phase-1 reply, and the error codes

- **All codes covered:** the FE lists all 75 codes in `api-error-codes.md` (`src/api/types/common.ts`, plus `src/api/types/security.ts` for PIN and OTP). Each has our own copy in `src/lib/error-copy.ts`, and we never show your `message` for a listed code.
- **Extra fields we read:** please treat these as part of the contract.

  | Field | Codes |
  |---|---|
  | `field` | `ALREADY_EXISTS` |
  | `attemptsRemaining` | `OTP_INVALID`, `PIN_INCORRECT` |
  | `retryAfterSeconds` | `PIN_LOCKED` |
  | `existingClientCode` | `NIN_ALREADY_IN_USE`, `BVN_ALREADY_IN_USE` |
  | `available`, `unit` | `INSUFFICIENT_AVAILABLE_QUANTITY` |
  | `available` | `INSUFFICIENT_AVAILABLE_VOLUME` |
  | `lienId`, `available` | `RELEASE_ALREADY_PENDING`, `QUANTITY_EXCEEDS_LIEN` |
  | `activeLienCount` | `ACTIVE_LIENS_EXIST` |
  | `existing` | `PENDING_WITHDRAWAL_EXISTS` |
  | `expectedUnit` | `PRICE_UNIT_MISMATCH` |

- **A code we don't know yet** falls back to your `message`. Your test and changelog should keep this rare.
- **Without a code**, a 403, 404 or 5xx shows our own generic copy.
- **No toast** only for `ORG_OFFBOARDED`, which has its own screen.
- **Reference:** we show the `requestId` on 5xx responses, network errors and `PLEDGE_INTERNAL_STATE_ERROR`.
- **Stale records:** for these codes the FE refreshes its data and closes the dialog. It never retries on its own.

  `NOT_FOUND`, `RECEIPT_CHANGED`, `PLEDGE_EXPIRED`, `PLEDGE_NOT_PENDING`, `FINANCIER_NOT_ONBOARDED`, `LIEN_NOT_FOUND`, `LIEN_NOT_ACTIVE`, `LIEN_ALREADY_RELEASED`, `QUANTITY_EXCEEDS_LIEN`, `RELEASE_ALREADY_PENDING`, `RELEASE_REQUEST_NOT_PENDING`, `WAREHOUSE_LINK_ALREADY_PENDING`, `WAREHOUSE_LINK_ALREADY_ACTIVE`, `LINK_NOT_PENDING`, `LINK_NOT_ACTIVE`, `WITHDRAWAL_NOT_PENDING_PAYMENT`, `WITHDRAWAL_NOT_AWAITING_APPROVAL`, `WITHDRAWAL_NOT_REJECTABLE`, `WITHDRAWAL_NOT_APPROVED`, `TRADE_NOT_LISTED`, `LOAN_STATE_CHANGED`.
- **`RELEASE_ALREADY_PENDING`:** the release form highlights the line named by `lienId` and shows what's left from `available`.
- **Onboarding conflicts:** `WAREHOUSE_LINK_ALREADY_*` closes the drawer and refreshes the list.
- **Dashboard rows:** keyed by id, and named by organisation when a bank spans several.

---

## Asks

**A. Say up front when an admin can't approve.** This is optional. A flag on pending approvals, such as `selfApprovalBlocked`, would let us disable Approve before the admin tries.

**B. Update the `FINANCIER_ORG_SUSPENDED` row.** `api-error-codes.md` still says every `/financier` route refuses it except `GET /financier/me`. Since 2C §4, only accepting pledges, warehouse onboarding and offboarding, and settings changes do.

**C. Reference prices.**
- **Next scheduled price:** add it to the list. A commodity with only a future price reads as unpriced until then.
- **Same-day prices:** give two prices with the same start a tie-break, or add a way to cancel a scheduled price.
- **Past dates:** give the 400 for a past `effectiveFrom` a code. Today it has none.

**D. A code for failed grading.** A deposit or deposit edit that fails grading answers 400 with no code: "Commodity fails grading … Failing: Moisture, Foreign matter". We find the failing parameters by parsing that text. A code with a `failingParameters` field would make it reliable.

**E. Trades, and on-behalf codes.**
- **The on-behalf code doesn't say what it approves.**
  - For a listing, the code email names the receipt but not the price, and the code isn't tied to the price (`warehouse-manager.service.ts`, `requestClientTransactionOtp`). A manager could list at a price the client never agreed to.
  - Withdrawals have the same gap with quantity.
  - Please put the price and quantity in the email, and tie the code to them.
- **Missing codes:**
  - Cancelling or settling a trade that isn't listed answers 400 with no code (`trades.service.ts`). 409 `TRADE_NOT_LISTED` would match the list.
  - Listing a receipt that's no longer active answers 409 with no code, and its message contains the receipt's id.
- **`expiresAt`:** `POST /trades` and `GET /trades/:id` don't return it, and the detail has no unit. We read `expiresAt` from the listings. If you change `TRADE_LISTING_TTL_DAYS`, tell us: one line of our copy says 14 days.
- **`contactEmail` on managers:** `GET /admin/tenants/:id/managers` doesn't return it, so the global admin's contact-email tool can't show a manager's current address.

**F. A test environment on your branch.** Please seed it with:
- an offboarded bank and a suspended bank;
- a user who is both manager and tenant admin;
- a manager with a PIN and one without;
- a warehouse with its own payment account, and one using the organisation's;
- a commodity with no reference price, and one with a scheduled price;
- a warehouse and commodity with no fee policy.

We'll run the phase-2 flows end to end there before launch.

## Verification

- **Build:** type check, lint and production build pass.
- **Browser tests** (mocked API): the new phase-2 checks pass, and the phase-0 and phase-1 checks still pass.
