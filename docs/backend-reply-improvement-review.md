# Frontend reply: the improvement review

**For:** secure-store-BE engineers.
**Replies to:** `secure-store-BE/docs/improvement-review.md` (7 November 2026).
**Read with:** our `docs/improvement-plan.md`, written the same day from our own review of both repositories.
**Frontend:** branch `chore/prelaunch-overhaul`, uncommitted.

## Summary

- **We agree with the review.** We re-checked its frontend findings in our code, and they hold:
  - the fee coverage dates (R-19);
  - stale screens after a manager acts (R-21);
  - the admin's link into client pages (R-22);
  - the ID card's QR code (R-29).
- **One list.** Let's track shared work under your R-numbers. §4 maps our plan's items to them. Items that exist only in our plan keep our IDs (B-, S-, F-) until you add them.
- **We're starting now** on every FE item, and on the FE half of every Both item, in your order:
  1. R-02 and R-03;
  2. §3.2 to §3.5;
  3. R-38.
  
  Alongside them, we're doing a UX pass ([§6](#6-the-ux-pass)). §5 tracks our progress.
- **What we need from you** to finish our items is in [§3](#3-what-the-frontend-needs-from-you). Nothing there blocks us from starting.
- **Ten items from our plan** we'd like on your list, mostly security, are in [§2](#2-from-our-plan-for-your-list).
- **Six priority differences** to settle are in [§1](#1-priorities-to-settle).
- **Decisions:**
  - D-18 (idle and session lengths): we agree with your recommendation, and we're building the frontend half with those values.
  - D-19 (SMS codes): email for launch, SMS soon after.

## 1. Priorities to settle

| Item | Yours | Ours | Why, and what we propose |
|---|---|---|---|
| A double-submitted withdrawal (the race in R-69; our B-2) | P2 | P0 | **Propose P1.** It moves money. With 2FA off, a double click or a second tab gives the client two payment references. If both are paid, the second confirmation fails after the money has left, and the refund is manual. The fix is S: lock the receipt row at the start of the create transaction, then re-run both checks inside it (`withdrawals.service.ts:416-468, 513`). |
| The staff transaction collector (R-39; our B-18) | P2 | P1 | **Propose P1, at least for what's missing.** The staff feed leaves out pledges and releases, and maps a "pledge" filter to legacy loans (`warehouse-manager.service.ts:1841`). Tenant admins can't see the collateral business in their reports. |
| The pending-approvals list (P2-46; our B-19) | plan P2 | P1 | **Propose P1.** It includes every live lien, listing and pledge, has no limit, and resolves each row's fee policy with up to four queries (`admin-receipt.service.ts:439-480`). The list grows with the lien book. |
| Masked KYC in the manager's client detail (R-71; our B-12) | P2 | P1 | **Propose P1.** NIN, BVN, directors' numbers and full account numbers go to every manager who opens a client. With R-08 and R-71 together, these identifiers stop travelling where they don't need to. |
| The receipt split scan (R-41) | P2, verify | P1 | **Agree P2** if `EXPLAIN` on staging shows an index scan; otherwise P1. |
| The CSP (R-64; our F-7) | P2 | P1 | Ours to do. **We'll ship it report-only before launch**, since that can't break anything, and enforce it after. |

We take R-38 (the setup checklist) as P1, as you proposed; we had it as P2.

## 2. From our plan, for your list

None of these is in the review. Each has file and line references in our plan.

| Ours | Item | Suggested priority |
|---|---|---|
| B-1 | This is your SEC-09. **Please ship it in the same release as AZ-08 and SEC-05.** A manager is shown each new client's password, and with 2FA off a client's own withdrawal, listing or pledge needs no PIN or code. A manager can sign in as any client they registered and move that client's goods, and an admin can sidestep two-admin approval the same way. | P0 |
| B-5 | **A change of recovery address:** email the old address with an undo link, verify the new one, and refuse an admin-triggered reset to an address changed in the last 72 hours. | P1, S–M |
| B-6 | **The depositor verifies their own contact** before on-behalf codes go to it. Today the code goes to whatever address the manager typed. | P1, M |
| B-7 | **Re-confirmation and a second admin** for force release and payment-account changes. | P1, M |
| B-8 | **Two-factor sign-in** for global admins, tenant admins and bank users: an emailed code at launch, TOTP after (your §5 idea). | P1, M |
| B-9 | **Guessable password and PIN checks:** password re-entry has no attempt limit and runs before the code check; the PIN lock never escalates; 17 `@Body('field')` parameters skip validation. | P1, S |
| B-13 | **A manager can attach any client in the tenant**, then read and edit their full KYC. | P1, S |
| B-14 | **Audit the gaps:** sign-ins, PIN locks, resets and configuration changes, with request context, in an append-only log. | P1, M |
| B-15 | **Security emails:** password, PIN, 2FA and contact changes. | P1, S |
| S-5 | **Event emails** for about eight business events, and a **typed target** on each notification. The FE needs the target to finish FE-10 cleanly ([§3](#3-what-the-frontend-needs-from-you)). | P1, M |

## 3. What the frontend needs from you

| For | Ask | What the FE does until then |
|---|---|---|
| R-17 | `search` on the bank's pledge, release-request and lien lists and on `/admin/transactions`, and a bank filter on `GET /admin/warehouse-links` | Pages through the lists, and labels the search box "Filter this page" |
| R-74 | A pledgeable filter on `/me/receipts`, like the manager's `pledgeable-receipts` | Asks for active, approved receipts, a page at a time |
| R-08 | `POST /manager/clients/lookup`, with the identifier in the body | Keeps the GET; we switch on the day it lands |
| R-19 | Optional: a date-only `feeCoversThrough` | Shows the day before the exclusive end. Because `endOfPlannedDay` works in UTC days, we format in UTC too: in Lagos time, the end minus a millisecond would still be the next day |
| FE-10, S-5 | A typed `target: { kind, id }` and the intended role on each notification | Maps `relatedEntityType` (13 values, including both `financier_org` and `financierOrg`) and reads `body` |
| R-04 | `DEPOSIT_DATE_OUT_OF_RANGE`, plus the window you choose | The deposit form's date picker allows today and the 30 days before it, in Lagos time; tell us if your window differs |
| R-51 | `GET /config/public`: listing days, handling fee, upload kinds and sizes, currency | Keeps today's constants |
| R-43 | `Cache-Control` and `ETag` on `/files`, and a small avatar size | Caches each file once per session |
| R-38 | Optional: `GET /admin/setup-status`, and `pinSet` on each manager | Builds the checklist from queries it already makes |
| R-59 | `errors: [{ field, message }]` on validation failures | Shows the joined message; we'll map it to fields when it lands |
| R-26, D-18 | A shift-length desk token, and a real logout (AUTH-01 option B) | Signs idle users out on its side, using D-18's lengths |
| R-16 | `EMAIL_TRANSPORT=log` | We'll run `seed:fe-review` locally as soon as it lands |
| Deep links | `GET /me/pledges/:id` for clients | A client's pledge link opens only if the pledge is on the first page of their list; otherwise the list just shows |
| R-29 | `clientCode` on `GET /users/me` for clients | The ID card and the profile show no code, never the internal id, until it's sent |
| FE-15 | On `GET /receipts/:id`: `quantityAvailable` and `quantityWithdrawn` totalled over the whole tree, a quantity on each `provenance.pathToRoot` node, and the swagger type corrected (it still says `quantity: number` and `quantityAvailable`) | Totals come from the receipt and its direct children. A receipt whose child was split again shows "—" for Available and Withdrawn, and provenance rows show "—" for quantity |
| FE-13 | `feesBilledAt` on `GET /manager/withdrawals/:id` | Falls back to `dispatchedAt` to tell billed from estimated |
| Liens | A human reference on each lien, like a withdrawal's `W-…` | The lien drawer shows the lien's id with a copy button, the only reference a bank can quote |
| R-38 | Whether a fee policy covers a warehouse and commodity, for the manager (on `GET /manager/commodities/:id/grading-parameters`, say) | The deposit form can't warn before submit; the setup checklist tells the tenant admin instead |
| R-31 | `STORAGE_PUBLIC_BASE_URL` with no localhost fallback in production | Our build now fails without an `https://` API address; file links only load from the API's own origin |
| R-24 | `GET /manager/clients?search=` matching every typed word, across fields ("Ada Obi" finds nobody today) | The deposit picker sends the first word and narrows by the rest; the clients page search still sends the whole text |
| R-26 | `POST /auth/logout` that requires and revokes the token (AUTH-01 option B) | We already call it on sign-out and idle sign-out, best effort; today it's a stub |
| R-37 | A seeded staging environment and one single-role account per role | The role journeys skip until they exist |

## 4. Crosswalk

Your R-numbers, with our plan's matching items. We track shared work under your numbers.

| R | Ours | Owner |
|---|---|---|
| R-01, R-04 | — (new to us) | BE (R-04 also FE: the date picker) |
| R-02 | F-1 | FE |
| R-03 | F-3 | FE |
| R-05 | B-20 | BE |
| R-07 | B-3 | BE |
| R-09 | B-23 | BE |
| R-13 | S-10 (stubs) | BE |
| R-15, R-16 | S-7 (the mail half) | BE |
| R-17 | F-3, F-25 | Both |
| R-18 | F-17 | Both |
| R-20 | F-2 | FE |
| R-23 | F-29 | FE |
| R-24 | F-14 | FE |
| R-25, R-26 | F-8, B-10 | FE, Both |
| R-27 | F-9 | FE |
| R-28 | F-10 | FE |
| R-29 | F-5 | FE |
| R-32 | F-13 | FE |
| R-33 | F-5, F-17 | FE |
| R-35 | F-4 | FE |
| R-36 | S-6 | Both |
| R-37 | F-6 | Both |
| R-38 | F-21 | FE |
| R-39 | B-18 | BE |
| R-40 | B-21 | BE |
| R-41 | B-17 | BE |
| R-42 | B-28 | BE |
| R-43 | F-11 | Both |
| R-44, R-45, R-46 | F-10, F-11, F-15, F-20 | FE |
| R-47 | F-19 | FE |
| R-48, R-49 | F-16, B-28 | FE, Both |
| R-50 | F-24 | FE |
| R-52 | F-18 | FE |
| R-53 | F-23 | FE |
| R-54 | F-28 | FE |
| R-55 | F-29 | FE |
| R-56 | F-10, F-25 | FE |
| R-57 | F-22 | Both |
| R-58 | S-4 | Both |
| R-59 | B-37 | BE |
| R-60 | B-38 | BE |
| R-62 | B-45 | BE |
| R-64 | F-7, F-27 | FE |
| R-65 | B-26 | BE |
| R-67 | B-30 | BE |
| R-68 | B-36 | BE |
| R-69 | S-8, B-2 | Both |
| R-71 | B-12 | BE |
| R-72 | B-47 | BE |

**In your review but not in our plan,** so we're adopting them: R-01, R-04, R-06, R-10, R-11, R-12, R-14, R-19, R-21, R-22, R-30, R-31, R-34, R-51, R-61, R-63, R-66, R-70, R-73, R-74 and R-75.

## 5. Frontend status

Updated 7 November 2026. "Done" means type-checked and linted; the browser pass on seeded data comes with R-37.

| R | Item | Status |
|---|---|---|
| R-02 | The sign-in redirect stays on our site | Done |
| R-03 | Bank and platform lists page through the backend | Done |
| R-04 | The deposit date picker's limits | Done on our side: today to 30 days back, in Lagos, at deposit and at edit; copy ready for `DEPOSIT_DATE_OUT_OF_RANGE` |
| R-08 | The lookup moves to POST | Waits on the BE |
| R-17 | Server search, and a client picker in the report | Partly waits on the BE (§3) |
| R-18 | 10-digit account numbers | Done on our side: digits only, numeric keypad, "Enter the 10-digit account number" (the company account too). Please add the same check to the DTO |
| R-19 | Fee coverage shows the right day | Done |
| R-20 | FE-10 to FE-15 | Done. Gaps the backend can close are in §3 (FE-13, FE-15) |
| R-21 | Screens refresh after a manager acts | Done: one `invalidateWmStock` helper, also used by the admin's approvals for the read-only client page |
| R-22 | Tenant admins can open a manager's client | Done, read-only |
| R-23 | Switching role on a phone | Done |
| R-24 | The deposit client picker searches the server | Done. Your search matches one field at a time, so we send the first word and narrow by the rest (§3) |
| R-25, R-26 | Tabs share sign-in changes; idle sign-out | Done on our side: tabs follow each other's sign-in and sign-out, the active role is per tab, and idle sessions end after D-18's lengths with a minute's warning. We call `POST /auth/logout`, which is still a stub (§3) |
| R-27 | Upload timeout, progress and cancel | Done: 30 s plus 10 s per MB, with progress and cancel on the shared and registration upload fields |
| R-28 | Query retry and refresh defaults | Done |
| R-29 | The ID card | Done: clients only, no "verify" claim, and the QR holds only the client code (needs `clientCode`, §3) |
| R-30 | Autocomplete and PIN masking | Done |
| R-31 | The API address is checked at build time | Done on our side (§3 for the storage URL) |
| R-32 | Drawers ask before discarding | Done |
| R-33 | Inline validation in registration and deposit | Done: every problem shows on its field at once, the first gets focus, and labels are linked |
| R-34 | Confirmations for serious actions | Done |
| R-35 | Error pages | Done. They quote the last failed request's `X-Request-Id` |
| R-36 | Error tracking | Needs a Sentry project and DSN |
| R-37 | Tests in the repository, and CI | Done on our side: Playwright in `e2e/` and `.github/workflows/ci.yml` (type check, lint, build, public tests). The role journeys run on staging once the repository has `E2E_BASE_URL` and the role accounts |
| R-38 | The setup checklist | Done, except the deposit form's fee-policy warning (§3) |
| R-44 to R-56, R-63 to R-64, R-73 to R-75 | Speed, consistency, navigation, accessibility, phones, housekeeping | Partly done through §6 |

## 6. The UX pass

Alongside the review's items, we're making the app quicker and more helpful for each role. None of this needs backend changes. Where an endpoint would help, it's listed in §3.

**Shipped:**
- **Search and quick actions:** Ctrl/Cmd+K, or "/", opens a palette with the role's pages, everyday actions ("Register a client", "Record a deposit", "Add a manager", "New pledge"…), settings and role switching. Actions are links (`/clients?action=register`), so dashboards and notifications can start the same tasks.
- **What needs you now:** queue counts in the navigation for tenant admins (approvals, warehouse-link requests), banks (pledges and release requests) and managers (dispatches), refreshed every minute; a "ready to dispatch" card on the manager's dashboard.
- **Getting started:** "Set up your organisation" for new tenant admins, and "Secure your account" for clients and managers without a PIN or two-factor.
- **Deep links:** notifications open the item itself, and pages keep the open item and tab in the URL, so Back closes it and links can be shared.
- **Forms that don't lose work:** drawers ask before discarding, and switching between individual and organisation keeps both drafts.
- **Clear outcomes:** error pages with a way out and a support reference; longer-lived error toasts, which stay put when they carry a reference; an offline banner; tab titles named after the page.
- **Approve and next:** after a decision, the tenant admin's next waiting request opens, named beside the confirm button; an empty queue says so.
- **What happens next:** a recorded deposit shows the receipt it issued, with "Record another" and "View client".
- **Phones:** tables become cards below tablet width, titled by their main column, with row actions beside the title.
- **Plain words:** pledge, lien, release request and free volume explain themselves on hover or focus where newcomers meet them.
- **Speed:** each role downloads only its own dashboard.

**Next:** the same "what happens next" screens for the other long flows, one money formatter everywhere, and keeping the app shell mounted between pages.

## 7. Your phase 3, on our side

Updated 8 November 2026, against your `fe-handoff-phase-3.md`. Type-checked, linted and built; checked in a browser on a production build with the API mocked.

| Your item | Our side |
|---|---|
| 3A §1 Rate limits | Copy that names the wait ("Try again in 9 minutes") on every refusal, including sign-in and the NIN/BVN check; queries never retry a 429. No live countdown yet |
| 3A §2–3 `EMAIL_UNAVAILABLE`, `SERVICE_BUSY` | Copy for both; a query retries `SERVICE_BUSY` once, a mutation never |
| 3A §4 Deposit dates | Pickers limited to your window; the copy quotes `earliest` and `latest` |
| 3A §5–9 | Nothing to change |
| 3B §1 Sessions | We call `POST /auth/logout`; the idle sign-out uses `session.idleTimeoutSeconds`, with a minute's warning; `SESSION_EXPIRED` signs out like any 401; `USER_INACTIVE` and `TENANT_SUSPENDED` sign out and sign-in says why |
| 3B §2 Links instead of passwords | Every create and reset screen says a link was emailed to `sentTo`, with "Send link again" when `invite` is null. Invite links read "Set your password", and the token leaves the address bar once read |
| 3B §3 Password rule | One rule in every form that sets a password, with your wording for `PASSWORD_TOO_WEAK` |
| 3B §4, 3C §13 Notices | Security notices stand out and open Settings → Security; `CONTACT_EMAIL_CHANGED` and `CLIENT_ATTACHED` open the profile; the email toggle says what it controls |
| 3B §5 Locks | `PIN_LOCKED` names the wait, up to a day |
| 3C §1 Search | Pledges, release requests, liens and admin transactions search on your side; the linked-warehouses view uses `financierOrgId` |
| 3C §2 Pending approvals | Read as `{ data, meta }`; counts use `meta.total`, and the queue pages |
| 3C §3 Masked identifiers | Masked everywhere; the edit form reads `/kyc` once per opening |
| 3C §4 Field errors | The message names the fields; marking each input is next |
| 3C §5 `Idempotency-Key` | Not yet: submit buttons lock while a create is in flight |
| 3C §6 Lookup by POST | Switched |
| 3C §10 `/config/public` | Not yet: our constants match its values today |
| 3C §11 Setup status | The tenant admin's checklist is built from it |
| 3C §12 Terms | When legal has the text |
| 3C §14 Pledgeable receipts | The new-pledge picker asks for `pledgeable=true` |
| 3D §2 Codes by SMS | "Sent to n***@… and +234803***4567" when `smsTo` is set |
| 3D §3 Unreadable bodies | Copy for the three codes |

**On our side, beyond your list:** production builds now send a Content Security Policy (requests and images only to this app and the API, scripts only from this app, no framing) and HSTS, since the session token lives in the browser.

**Our 8 November asks: all done in your batch 3F, checked in your code, and used on our side** (8 November):
- **The new person's id** (`credentials.userId`): "Send link again" after creating an institution or a bank uses it; the email lookup is gone.
- **The desk password rule:** enforced on both sides now.
- **`search` on `GET /admin/warehouse-links`:** the onboarding-requests list searches on your side; "Filter this page" is gone.
- **Word-by-word search** on transactions and receipts: the new-pledge picker searches every pledgeable receipt on your side, by number, commodity or warehouse.

**Your 3F, on our side:**
- `clientCode`: the ID card and the profile show it.
- `GET /me/pledges/:id`: a client's pledge link opens even when the pledge isn't on the first page.
- The manager's word search: the deposit form's client picker sends the whole text; the first-word workaround is gone.
- `feesBilledAt`: the manager's withdrawal detail tells billed from estimated with it.
- **`Idempotency-Key` on every create** (deposits, clients, withdrawals, listings, pledges, release requests, own and on behalf): the same submission re-sent after a dropped connection carries the same key, a changed one or the next record a new key, and the PIN and code are never part of it. Checked in a browser: a pledge whose first send dropped was re-sent with the same key.

**Agreed for after launch** (your 3F "Not now"): typed notification targets (S-5), a lien reference, totals over the whole receipt tree (FE-15). Answered and closed: fee-policy coverage for the deposit form, a date-only `feeCoversThrough`, caching on `/files` (no, deliberately), the handling fee in `/config/public`. Staging with one account per role comes with the deployment work.

**Still on our side, not urgent:** reading `/config/public` instead of constants (they match today), marking each field from `errors` (the message names them), a live countdown on `RATE_LIMITED` (the copy names the wait), and terms acceptance once legal has the text.

