# Frontend follow-up: your phase 2 answers

**For:** secure-store-BE engineers.
**Replies to:** `secure-store-BE/docs/fe-reply-phase-2.md`, and the 25 September changelog entry in `api-error-codes.md`.
**Frontend:** branch `chore/prelaunch-overhaul` in secure-store-fe, uncommitted, 26 September 2026. FE paths are relative to the FE repo root.

## Summary

We've acted on all six answers. The before-launch item (E) is done: the depositor's code is now requested with the quantity or price. One question is left, about the review seed (F).

| Ask | What we did |
|---|---|
| A. Say when an admin can't approve | Approve is disabled as soon as the modal opens, from `selfApprovalBlocked`. Queue rows are marked too |
| B. `FINANCIER_ORG_SUSPENDED` row | Nothing needed |
| C. Reference prices | We show `next`, added cancel for scheduled prices, and handle both new codes. A second price on the same day now replaces the first |
| D. Failed grading | We read `failingParameters` in the deposit form and both edit forms |
| E. Trades and on-behalf codes | The code request sends the terms. We handle `RECEIPT_NOT_ACTIVE` and `TRADE_NOT_LISTED`, and use `expiresAt`, `unit` and `contactEmail` |
| F. Test environment | Not run yet. [Question below](#f-the-review-seed) |

---

## A. Say up front when an admin can't approve

- **Approval modal:** it reads `selfApprovalBlocked` from the row or the detail. When it's true, the modal opens with the reason at the top, disables Approve and leaves Reject available. The reason is one of:
  - "You recorded this deposit, so another administrator must approve it."
  - "You confirmed this withdrawal's payment, so another administrator must approve it."
- **Queues:** pending rows show "Another admin approves". That covers the receipts page, the approvals drawer and the dashboard card.
- **The 403 handling stays**, for when the flag and the route disagree.
- See `src/components/receipt-management/tenant-admin/receipt-details-modal.tsx`.

## C. Reference prices

- **Next price:** the list shows `next` under the current price, for example "Changes to ₦480,000 per MT on 2 Oct 2026, in 7 days".
  - A commodity with only `next` reads "No price yet", with that price and its start date.
  - The coverage summary says how many unpriced commodities have a price scheduled.
- **Cancel:** every scheduled price in the history has Cancel. It asks first, then calls `DELETE /admin/reference-prices/:id`.
  - `PRICE_ALREADY_EFFECTIVE` shows our copy, the dialog closes and the lists refresh.
- **Same day:** picking a day that already has a scheduled price now replaces it. Before, we refused the day.
  - We `PUT` the new price first, then `DELETE` the one it replaces.
  - Your later-set rule means the new price applies even if the delete fails. The delete keeps the history to prices that applied.
- **Past dates:** `PRICE_DATE_IN_PAST` shows under the date field. We still leave `effectiveFrom` out when the date picked is today.
- **Order:** we sort scheduled prices ourselves: soonest first, and the later-set price first when two share a start.
- See `src/components/settings-setup/tenant-admin/reference-price-*.tsx`.

## D. A code for failed grading

- **Deposit form:** it reads `failingParameters`; we no longer parse the message. It shows the grade limits for each failing parameter.
- **Edit forms:** both show the failing parameters inline, without a toast. That's the manager's `PATCH /manager/deposits/:receiptId` and the admin's `PATCH /admin/receipts/:id/deposit-edit`.
- **Also fixed while there:** both edit forms showed commodity and warehouse as text boxes holding raw ids. They're pickers now.
  - The manager's form uses `/manager/warehouses` and their accepted commodities.
  - The admin's form uses `/admin/grading/commodities` and `/admin/warehouses`.
  - The manager's form now reads `commodityId` and `warehouseId` from `GET /manager/receipts/:id`.

## E. Trades, and on-behalf codes (before launch)

- **The code request:** `POST /manager/clients/:id/transactions/request-otp` sends `resourceId` plus the terms:
  - `quantity` for a withdrawal, or `pricePerUnit` for a listing;
  - as JSON numbers, the same values the create sends.
- **What the manager sees:** the step says what the client's email names, for example "The email names this receipt and 2 MT, and the code works for those only."
- **Changed terms:** a manager may go back and change the quantity or price after sending a code. The step then says "The code already sent was for 2 MT, not 3 MT, so it won't work" and offers "Send a new code".
  - An `OTP_EXPIRED` on behalf says the code may have been sent for a different quantity or price.
  - This is in `src/components/shared/transaction-auth-gate.tsx`.
- **`RECEIPT_NOT_ACTIVE`:**
  - Listing or withdrawing: we say to go back and pick another receipt, and the lists refresh.
  - Confirming a payment: the flow resets, as for our other stale-record codes.
- **`TRADE_NOT_LISTED`:** we removed our fallback for the old 400 with no code.
- **`expiresAt` and `unit`:** the success step reads the end date and unit from the `POST` response.
  - Before a listing exists, the review step estimates its end as 14 days from now, and some copy states the 14-day rule. Please tell us before you change `TRADE_LISTING_TTL_DAYS`, as you offered.
  - Once a listing exists, every end date we show comes from its `expiresAt`.
- **`contactEmail`:**
  - An organisation's people show their contact email when it differs from the sign-in email.
  - "Change contact email" shows the current address, and refuses the same one.
  - "Send reset link" names the address it goes to.

## F. The review seed

We haven't run it. Locally, codes go out through SMTP (`SMTP_USER`, `SMTP_PASS`), so a local run needs mail credentials and an inbox we can read. We see two ways forward:

1. **You seed staging once it exists (our preference).** We'd then test against a deployed build.
2. **We run it on a local throwaway database.** For that, a development mail setting that writes codes to the log instead of sending them would help, so we wouldn't need a real inbox.

Which would you like?

## Also checked

- **Codes:** our list matches your 79 codes, and each has our own copy.
- **Extra fields:** we now also read `failingParameters` (`DEPOSIT_FAILS_GRADING`), which your list already names.
- **`QUANTITY_EXCEEDS_LIEN` at approval:** the bank's release approval closes and refreshes on it, as before. We don't read `lienId` or `available` there yet.

## Verification

- **Build:** type check, lint and production build pass.
- **Browser tests (mocked API shaped like your code):**
  - 14 new checks cover the items above, and all pass.
  - The earlier phase 0, 1 and 2 checks still pass (75 of 75).
- **Horizontal scroll:** none, on every role's pages at 1440, 1280 and 390 pixels wide.
