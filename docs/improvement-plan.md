# SecureStore: improvement plan for the final stretch

**For:** the frontend team and the secure-store-BE team.
**Date:** 7 November 2026.
**Based on:** a read-only review of both repositories as they stand, including uncommitted work: the frontend on `chore/prelaunch-overhaul` and the backend on `fix/phase-0-containment`. It builds on the backend's `docs/backend-go-live-plan.md` rather than repeating it. An item that extends one of that plan's IDs says so, and [§7](#7-the-go-live-plans-items-that-are-still-open) lists that plan's items that are still open.

Paths are relative to each repository's root. Backend paths start with `BE`.

> **Tracking:** the backend's `docs/improvement-review.md` (R-01 to R-75) is now the shared list. [backend-reply-improvement-review.md](backend-reply-improvement-review.md) maps this plan's IDs to its R-numbers (§4), lists what the frontend needs from the backend (§3), and keeps the frontend's status (§5).

## Summary

The system is sound where it matters most:
- the ledger's writes are atomic and serializable, and no transaction waits on the network;
- tenant scope always comes from the token;
- every error has a stable code with its own copy;
- the frontend is strictly typed, and its routes are closed by default.

What stands between it and an outstanding product is mostly at the edges:
- **Release hygiene.** Neither release candidate is committed, and both ship dependencies with critical advisories.
- **A few security chains.** The biggest: staff are shown the passwords of the people they create, which undoes the depositor's code and two-admin approval. The rest are smaller: an open redirect, a NIN/BVN lookup limit that never fires, and a withdrawal that can be filed twice.
- **Read-side performance.** Some staff screens load a tenant's whole history on every view, into a database pool with no timeouts.
- **Polish users will notice on day one.** Notifications with no text, bank lists cut off at 20 rows, internal ids on screen, and "Resource created successfully" in many success messages, sign-in included.

None of this needs a redesign, and most items are small. [§9](#9-what-wed-leave-alone) lists what we'd deliberately not do.

### The first ten

The P0 items and the most valuable P1s, in the order we'd do them.

| # | What | Owner | Effort |
|---|---|---|---|
| 1 | Commit, push and merge both release candidates, and deploy only what CI builds ([S-1](#s-1)) | Both | S |
| 2 | Patch the vulnerable dependencies: Next.js and axios, then proxy-addr, body-parser, multer and nodemailer ([S-2](#s-2)) | Both | S |
| 3 | Stop showing staff the passwords of the people they create, in the same release as the depositor's code and two-admin approval ([B-1](#b-1)) | BE, FE | M |
| 4 | Fix what users hit on day one: blank notification text, the manager's withdrawal detail, the receipt quantity strip, and bank lists cut off at 20 rows ([F-2](#f-2), [F-3](#f-3)) | FE | S each |
| 5 | Close the open redirect after sign-in ([F-1](#f-1)) | FE | S |
| 6 | Lock withdrawal creation, and make the NIN/BVN lookup limit work ([B-2](#b-2), [B-3](#b-3)) | BE | S |
| 7 | Give the frontend CI and committed tests; it has neither ([F-6](#f-6)) | FE | M |
| 8 | Give the database pool limits and timeouts, and stop receipt splits from scanning the whole platform ([B-16](#b-16), [B-17](#b-17)) | BE | S |
| 9 | Error pages, a content security policy and error tracking ([F-4](#f-4), [F-7](#f-7), [S-6](#s-6)) | Both | S–M |
| 10 | A privacy notice and terms, and masked NIN, BVN and bank numbers ([S-3](#s-3), [B-12](#b-12)) | Both, legal | S–M |

## How to read this

**Priority:**
- **P0 · before launch:** a leak, a breakage users will hit, or a release risk.
- **P1 · at launch or straight after:** what a professional product in this space is expected to have.
- **P2 · soon after launch:** smoother, faster, easier to run.
- **P3 · later:** worth doing when there's room.

**Effort:** S is a day or less, M is two to five days, L is more than a week.

**Owner:** S- items are shared, F- items are the frontend's, B- items are the backend's.

---

## 1. P0 · Before launch

### Shared

<a id="s-1"></a>
**S-1 · Commit and merge both release candidates** · S · NEW
- **Why:**
  - The frontend's last commit is 9d9e2dc, from 23 July. Since then:
    - 372 tracked files have changed (+24,256 / −40,673 lines);
    - 99 files are untracked, including the route guard, the session helpers, the shared data table and the landing images.
  - The backend's phase 0–2 work on `fix/phase-0-containment` is uncommitted too (173 changed or new paths).
  - A build from either HEAD ships none of these fixes, and one bad checkout loses months of work.
- **Do:** commit in reviewable chunks (one per phase or area), push, and open pull requests. Tag the release candidate, and deploy only images CI built from a commit.

<a id="s-2"></a>
**S-2 · Patch the vulnerable dependencies** · S · extends OPS-10
- **Frontend.** `npm audit --omit=dev` reports 1 critical, 6 high and 1 moderate.
  - `next` 15.5.14 → 15.5.29 (the current 15.5 patch). The critical advisories are unauthenticated remote code execution in the image optimizer, which the landing page uses (fixed after 15.5.27). The high ones include denial-of-service, request-forgery and middleware-bypass issues. Bump `eslint-config-next` to match.
  - `axios` 1.11.0 → the current 1.x (1.21.0): denial-of-service and proxy-bypass advisories.
  - `npm audit fix` for the rest: postcss, sharp, nanoid, form-data, source-map-js and follow-redirects.
- **Backend.** 1 critical, 8 high and 2 moderate.
  - `proxy-addr` (critical): client IPs can be spoofed once `trust proxy` is on, which INF-02 and SEC-06 both need.
  - `body-parser` (high): an unauthenticated denial of service that runs before any guard.
  - `multer`: `FileInterceptor` uses the copy nested under `@nestjs/platform-express` (2.1.1), not the top-level one. Add `"overrides": { "multer": "^2.5.0" }` or bump the platform package.
  - `nodemailer` → 10.x. Also `js-yaml` and `qs`. `deepmerge-ts` comes with the Prisma CLI.
- **Both:** fail CI on `npm audit --omit=dev --audit-level=high`, and let Renovate or Dependabot open the bumps.

<a id="s-3"></a>
**S-3 · A privacy notice and terms** · S, plus legal · NEW
- **Why:**
  - The platform holds NIN, BVN, bank accounts, ID documents, next of kin and directors' identity numbers. That is sensitive personal data under the Nigeria Data Protection Act 2023.
  - There is no privacy notice or terms page, and nothing records a client's agreement. Clients are registered by staff, so they never see either.
- **Do:**
  - Legal writes both texts. The frontend publishes them and links them from the landing footer, sign-in and the registration form.
  - Each user accepts them at first sign-in, and the backend records the version and the time.

### Frontend

<a id="f-1"></a>
**F-1 · Close the open redirect after sign-in** · S · NEW
- **Why:**
  - `postLoginPath` accepts any `?next=` that starts with a single slash (`src/lib/session.ts:43-49`).
  - A tab or newline straight after that slash passes the check. The browser then drops it, and the target resolves to another site.
  - Signed-in visitors are redirected without a click (GuestGuard). So a link on our own domain can land users on a look-alike "session expired" page.
- **Do:** resolve the target with `new URL(next, location.origin)`, accept it only when the origin matches, and add a unit test.

<a id="f-2"></a>
**F-2 · Fix the defects users will hit on day one** · S each
- **Notification text is blank.** The drawer renders `message` (`notification-drawer.tsx:132`), but the backend sends `body` (BE `notifications.service.ts:96`). FE-10.
- **The manager's withdrawal detail is mostly blank.** It reads top-level fields that the backend nests under `receipt` and `client` (`withdrawal-detail-modal.tsx`). FE-13.
- **Receipt quantities never show.** The Total / Available / Withdrawn strip and the lineage quantities need a numeric `quantity` and `quantityAvailable`. The backend sends a string and no `quantityAvailable` (`receipt-management/receipt-detail-modal.tsx:249-253`; BE `inventory-query.service.ts:224`). FE-15.
- **Organisation client types are wrong.** PROCESSOR is offered but the backend refuses it with a 400, and COMPANY and OTHER aren't offered (`register-client-form/organization/org-step4-documents.tsx:90`; `api/types/wm.ts:780`). FE-11.
- **The grading preview reads fields the backend doesn't return.** This is the tenant admin's preview (`grade-preview-modal.tsx:347-354`). FE-12.
- **Tenant admins are offered "Invite a colleague" and get a 403** (`financier-team-modal.tsx:223-233`). FE-14.
- **The withdrawal "done" screen shows the internal id as the reference** (`step4-success.tsx:83-86`). It also still says "Awaiting payment" after the client has paid.

<a id="f-3"></a>
**F-3 · Bank work lists stop at 20 rows** · S · needs a backend `search` parameter
- **Why:**
  - Pledges, release requests and the lien portfolio are fetched without paging and filtered in the browser (`pledge-requests/page.tsx:72-79`; `lien-operations/lien-portfolio.tsx`). The backend returns 20 rows by default.
  - A bank with more than 20 liens can't see the rest of its book. Search answers "No liens match" for liens the bank holds.
- **Do:** pass page and limit, paginate, and show "x of N". The backend adds `search` to the bank's pledge, release and lien lists, so search runs on the server.

<a id="f-4"></a>
**F-4 · Error pages** · S · NEW
- **Why:** there's no `error.tsx`, `global-error.tsx` or `not-found.tsx`. Any rendering error, for example from an unexpected response shape, replaces the whole app with Next's generic white screen.
- **Do:**
  - `app/(application)/error.tsx`, rendered inside the shell. "Try again" resets the query cache, and the page shows the request id for support.
  - `global-error.tsx`, and a branded `not-found.tsx`.

### Backend

<a id="b-1"></a>
**B-1 · Stop handing staff the passwords of the people they create** · M · SEC-09, in the same release as AZ-08 and SEC-05
- **Why:**
  - Creating a client returns the client's temporary password to the manager (BE `warehouse-manager.service.ts:341, 611`). Nothing forces a change at first sign-in.
  - With 2FA off, which is the default, a client's own withdrawal, listing or pledge needs no PIN and no code (BE `security.service.ts:556`).
  - So a manager can sign in as any client they registered and move that client's goods without the depositor's code (AZ-08).
  - A tenant admin who resets a manager's password is shown the new one (BE `managers.service.ts:680`). They can then record a deposit as that manager and approve it as themselves (SEC-05).
  - Tenant admins and bank users are also created with passwords someone else has seen.
- **Do:**
  - Replace temporary passwords with set-password links: the reset link, with its own purpose and a longer lifetime.
  - Remove `tempPassword` and `temporaryPassword` from every response.
  - Until the links ship, add `mustChangePassword`, enforced by a token that can only change the password.
  - Audit every reset an admin triggers.
- **Frontend:** the credential modals change to "We've emailed them a link to set a password".

<a id="b-2"></a>
**B-2 · A double-submitted withdrawal creates two payment requests** · S · NEW
- **Why:**
  - The duplicate check and the availability check run before the insert transaction, outside it, and the transaction takes no lock (BE `withdrawals.service.ts:416-468, 513`).
  - With 2FA off, nothing else stops a second request. A double click, a retry or a second tab gives the client two references to pay.
  - If both are paid, the second confirmation fails after the money has moved, and the refund is manual.
- **Do:** lock the receipt row at the start of the create transaction, then re-run both checks inside it with Decimal sums. The idempotency key in [S-8](#s-8) covers retries.

<a id="b-3"></a>
**B-3 · The NIN/BVN lookup rate limit never fires** · S · NEW, related to SEC-06
- **Why:**
  - The limiter is a field on `WarehouseManagerService` (BE `warehouse-manager.service.ts:747`). That service is request-scoped, because it injects the request-scoped `WarehouseScopeService` (BE `warehouse-scope.service.ts:22`).
  - So the limiter starts empty on every request.
  - A manager session, or a stolen token, can check any list of NINs or BVNs against the tenant and get an identity preview for each match.
- **Do:** keep the count in Redis (`INCR` with `EXPIRE`, alongside SEC-06), answer 429, and test that the 11th lookup in a minute is refused.

<a id="b-4"></a>
**B-4 · The go-live plan's open launch blockers**
These are in the plan already ([§7](#7-the-go-live-plans-items-that-are-still-open)); three additions:
- **OPS-03:** also make `NODE_ENV` required. Today it silently decides how much error detail, and how much of Prisma's query data, reaches clients.
- **INF-02:** turn on `trust proxy` only after the proxy-addr fix in [S-2](#s-2).
- **SEC-06:** the one limiter that exists today doesn't work ([B-3](#b-3)).

---

## 2. P1 · At launch or straight after

### Shared

<a id="s-4"></a>
**S-4 · Make OpenAPI the contract, and generate the frontend's types** · first step S, overall L · NEW
- **Why:**
  - The backend's Swagger plugin never runs. The build uses SWC with `typeCheck: false` (BE `nest-cli.json`), so no schema metadata is generated.
  - 20 of the 27 DTO files have no `@ApiProperty`, and no handler declares a typed response.
  - The frontend copies the contract by hand: 6,023 lines of types and 1,737 lines of endpoint wrappers.
  - FE-12, FE-13 and FE-15 were all shape mismatches that generated types would have caught.
- **Do:**
  1. **Backend:** turn the plugin on, through type-checked builds or a generated `metadata.ts`, with `introspectComments`. Write `openapi.json` in CI. Swagger UI stays off in production.
  2. **Backend:** model the response envelope, paginated lists and the error body. Add response classes, starting with collateral, withdrawals, receipts and `/manager/*`.
  3. **Frontend:** generate types with `openapi-typescript`, and move over one file at a time.
  4. **Both:** run `oasdiff breaking` in the backend's CI. The frontend's CI regenerates the types and runs `tsc`.

<a id="s-5"></a>
**S-5 · Reach people outside the app** · M · extends P2-41 and OPS-06
- **Why:**
  - All 33 notification types go only to the in-app bell. Email covers just codes, resets and welcomes.
  - A pledge lapses after the bank's time limit (7 days by default) if nobody at the bank signs in.
  - Depositors don't hear that their receipt was issued, or their goods dispatched.
  - The alerts for changed bank details and payment accounts only appear in the app, where the person they guard against can see them first.
  - Notification preferences are stored three different ways and never read.
- **Do:**
  - **Backend:** a channel policy per notification type in the dispatcher, honouring a single preferences route.
  - **Backend:** about eight event emails:
    - pledge requested;
    - pledge accepted or rejected;
    - deposit approved or rejected;
    - withdrawal approved;
    - withdrawal dispatched;
    - release approved;
    - warehouse link requested.
  - **Backend:** security and account-change alerts always go by email, and can't be switched off. Admins get a daily digest.
  - **Backend:** store a typed target (`kind`, `id`) and the intended role on each notification.
  - **Frontend:** map each notification's target to a page in one place ([F-12](#f-12)).

<a id="s-6"></a>
**S-6 · Error tracking, and logs support can use** · S–M · extends OPS-08
- **Frontend:**
  - Add `@sentry/nextjs`, scrubbing the Authorization header and storage, and tag events with the `requestId` the app already reads.
  - Report web vitals.
- **Backend:**
  - Structured logs with redaction (pino) and Sentry.
  - Log queries over 200 ms.
  - Alert on 5xx responses, queue failures and failed scheduled jobs.

<a id="s-7"></a>
**S-7 · A local and CI environment anyone can run** · S · NEW (the open ask F)
- **Do:**
  - Compose services for `postgres:16`, `redis:7` and Mailpit, which catches all outgoing email.
  - A `.env.example`, and one command that migrates the database and runs `seed:fe-review`.
  - CI reuses the same setup.
- **What it unlocks:**
  - The frontend can run the review seed without a real inbox.
  - The frontend's browser tests ([F-6](#f-6)) have something to run against.

<a id="s-8"></a>
**S-8 · Creates that are safe to retry** · S–M · extends P2-14
- **Why:**
  - On mobile networks, a lost response followed by a resubmit is routine.
  - A retried deposit is recorded twice, because its ledger key is random (BE `warehouse-manager.service.ts:3919`).
  - Other creates answer a retry with an error, for something that actually worked.
- **Do:**
  - **Backend:** accept an `Idempotency-Key` header on deposit, withdrawal, pledge, release request, listing and the on-behalf routes.
  - **Backend:** store tenant, user, route and key, with the response, in Redis for 24 hours, and thread the key into the ledger's key.
  - **Frontend:** send a fresh key with each form submission.

<a id="s-9"></a>
**S-9 · Phone-first depositors** · decide now, build M · NEW
- **Why:**
  - Codes go by email only. Every on-behalf withdrawal or trade needs the depositor to read one out at the counter.
  - The frontend requires an email at registration; the backend doesn't. Managers will make up addresses to get past the form.
- **Decide:** whether depositors can use a phone number instead of an email.
- **Build:**
  - An SMS channel behind the existing OTP API, through a provider with a transactional route, such as Termii or Africa's Talking.
  - Phone numbers stored in E.164 format, and verified at onboarding.

<a id="s-10"></a>
**S-10 · The receipt as a document anyone can verify** · stubs S, PDF M · extends FEAT-01 (D-14)
- **Now:** the receipt PDF, receipt download and commodity export routes are stubs that answer 200 (BE `receipts.controller.ts:80-93`, `commodities.controller.ts:69-79`). Make them answer 501, or remove them.
- **Then, if D-14 is a yes:**
  - **Backend:** generate a PDF (pdfkit or pdfmake) with a QR code. The code opens a public, rate-limited verification page that shows only the receipt's status and whether it's under lien.
  - **Frontend:** add a print view. The ID card's print styles can be reused.

### Frontend

<a id="f-5"></a>
**F-5 · Visible polish** · S
- **Unstyled validation toasts.** The deposit and registration forms call the raw `toast.error`, which the app's toast setup renders without a card (`deposit-commodity-form/index.tsx:167-186`; `register-client-form/index.tsx:540, 557, 625`). Use `notifyError` instead, and add a lint rule that blocks importing `toast` anywhere else.
- **Generic success messages.** 22 success toasts show the backend's generic text, including "Signed in · Resource created successfully" (`use-login.ts:38`). Write success copy in the frontend, as error copy already is.
- **A raw unit code.** The deposit form labels its quantity field "Quantity (METRIC_TON)" (`step1-commodity-details.tsx:145-147`).
- **Internal ids on screen.** Settings shows the internal user id, and the ID card prints it and puts it in its QR code (`settings-setup/index.tsx:87`; `id-card.tsx:43-48, 121`). Show the client code instead.

<a id="f-6"></a>
**F-6 · CI and committed tests** · M · NEW
- **Why:**
  - The frontend has no test runner, no tests and no CI. Its only check script is `lint`.
  - The browser checks used during phases 0–2 lived outside the repository and are gone.
- **Do:**
  - A GitHub Actions workflow on every pull request: install, `tsc`, lint, build, and audit.
  - Vitest for the logic in `src/lib`: session paths, quantities, fees, edit permissions and error copy.
  - Playwright journeys for each role, run against [S-7](#s-7).

<a id="f-7"></a>
**F-7 · A content security policy, and HSTS** · S · extends FE-9
- **Why:** the session token sits in localStorage for 24 hours and can't be revoked. There's no CSP, so an injected script could send the token anywhere.
- **Do:**
  - Add a CSP, report-only first and then enforced:
    - `default-src 'self'`
    - `connect-src` limited to the API origin
    - `img-src 'self' blob: data:`
    - `object-src 'none'`
    - `base-uri 'self'`
    - `frame-ancestors 'none'`
  - Add HSTS.
  - Moving the session into an httpOnly cookie comes later ([F-27](#p2-frontend)).

<a id="f-8"></a>
**F-8 · Sessions across tabs, and at the shared desk** · S–M · NEW, pairs with [B-10](#b-10)
- **Why:**
  - The token, user and active role are read from localStorage on every request, but each tab keeps its own React state, and nothing syncs them.
  - If manager B signs in in a second tab, tab A starts sending B's token while still showing A.
  - Switching role in one tab changes what every other tab can see.
  - At the shared desk, closing the tab leaves a 24-hour session for the next person.
  - When a session expires, the app redirects straight to sign-in, losing any form in progress.
- **Do:**
  - Listen for `storage` events on the session keys, then reload or sign out.
  - Sign desk sessions out after about 15 idle minutes, with a countdown, back to the desk sign-in.
  - Warn 5 minutes before a session expires, and sign back in through a modal instead of a redirect.

<a id="f-9"></a>
**F-9 · Uploads fail on slow connections** · S
- **Why:** every request shares a 30-second timeout (`axios-config.ts:168`). That includes uploads of up to 25 MB, and document downloads.
- **Do:** give uploads their own timeout, a progress bar and a cancel button.

<a id="f-10"></a>
**F-10 · Data-fetching defaults** · S
- **Why:**
  - 403 and 404 responses are retried three times, so a skeleton shows for about 7 seconds before the error.
  - Actions taken while offline replay when the connection returns, so an approval or a withdrawal can go through minutes later.
  - Any stale-record error refetches every query in the app (`components/providers/index.tsx:27-45`).
- **Do:**
  - Don't retry 4xx responses.
  - Set mutations to `networkMode: 'always'`, and show an offline banner.
  - Invalidate only what each mutation touched.
  - Pass the abort signal through to axios.
  - Make 30 seconds the default `staleTime`.

<a id="f-11"></a>
**F-11 · Load less JavaScript** · S–M · NEW
- **The dashboard.** `/dashboard` imports all five role dashboards, recharts and three drawer forms for every user. Next's build reports 562 kB of first-load JS for it.
  - In a scratch build, loading the role dashboards with `next/dynamic` alone saved 71–255 kB gzipped, depending on the role.
  - Do the same for drawer and modal contents, each settings tab and the charts, and add a size budget in CI.
- **The app shell.** It lives in `app/(application)/template.tsx`, so it remounts on every navigation: the unread count refetches and the avatar downloads again. Move it into `layout.tsx`.

<a id="f-12"></a>
**F-12 · Links that open the item** · M · needs the typed target from [S-5](#s-5)
- **Why:** notification and dashboard links land on general pages.
  - The receipt and withdrawal pages ignore `?receipt=` and `?id=`.
  - Bank users' notifications open nothing.
  - Dashboard "Review" buttons don't say which item to review.
  - The notification drawer loads 20 items and has no "load more".
- **Do:**
  - One URL-state hook, following the lien-enforcement page, which already does this well. Use it for receipts, withdrawals, pledge and release requests, and liens.
  - Point every link at it.
  - Give the drawer "load more", a server-side Unread filter and a retry.

<a id="f-13"></a>
**F-13 · Don't lose a half-filled form** · M
- **Why:**
  - The shared drawer closes on Esc or a click outside without checking (`drawer-provider.tsx:101-104`). That wipes a four-step client registration, uploads included.
  - The "withdraw for a client" and "list for a client" drawers have no close button at all.
- **Do:**
  - Let a drawer declare unsaved changes, and ask "Discard changes?" before closing it.
  - Give every drawer a close button.
  - Confirm before switching between individual and organisation, which clears the form.

<a id="f-14"></a>
**F-14 · The desk's first deposit** · S–M
- **Why:** registering a client and recording their first deposit takes about 17 clicks.
- **Do:**
  - Offer "Record first deposit" on the registration success screen, and "Record deposit" in the client row menu.
  - Preselect the warehouse in a desk session, and the commodity when there's only one.
  - Search clients on the server; the picker only loads the first 100.
  - End with "Sent for approval · Record another".

### Backend

<a id="b-5"></a>
**B-5 · Changes to someone's recovery address** · S–M · NEW
- **Why:**
  - A global admin can change anyone's contact email without telling the old address or verifying the new one. They can then send a reset link to it (BE `admin-users.service.ts:131-200`).
  - Codes go to the same address, including a bank officer's acceptance codes.
  - Tenant admins can change a manager's contact email, and nothing is audited.
- **Do:**
  - Email the old address, with a link to undo the change.
  - Verify the new address before resets or codes use it.
  - Refuse an admin-triggered reset to an address changed in the last 72 hours, unless a second global admin approves.

<a id="b-6"></a>
**B-6 · Verify the depositor's own contact** · M · extends AZ-08
- **Why:** the depositor's code goes to the address the manager typed at registration, and nobody verifies it. A manager who enters their own address receives the depositor's codes, so the on-behalf confirmation proves nothing.
- **Do:**
  - The client verifies their address, or phone ([S-9](#s-9)), on their own device before on-behalf actions or resets are allowed.
  - Refuse addresses already used by staff or by another client.
  - Show tenant admins whether each client's contact is verified.

<a id="b-7"></a>
**B-7 · Re-confirm the riskiest admin actions, and require a second admin for some** · M · NEW
- **Why:** force release, changing the account clients pay into, and disabling, re-enabling or resetting users all need only the session token. Every bank decision, by contrast, needs a code.
- **Do:**
  - Add OTP purposes for these actions, bound to the record, as for banks.
  - A force release needs a second global admin's approval.
  - Email all admins when one goes through.

<a id="b-8"></a>
**B-8 · Two-factor sign-in for privileged roles** · M · NEW
- **Why:** global admins, tenant admins and bank users are one password away from a full 24-hour session.
- **Do:**
  - TOTP with recovery codes for those roles, and an emailed sign-in code until TOTP ships.
  - Raise P2-01 (the password policy) to P1.

<a id="b-9"></a>
**B-9 · Password and PIN checks can be guessed** · S · extends SEC-06 and AZ-05
- **Why:**
  - **Password re-entry.** The password asked for again before changing the password, PIN or 2FA has no attempt limit. It's also checked before the code, so a stolen token is enough to guess the password (BE `me.service.ts:1056-1082`; `security.service.ts:738-755`).
  - **The PIN lock.** It resets the attempt counter each time it locks, so it never escalates (BE `security.service.ts:670-676`). Anyone with the shared desk password gets 480 PIN guesses per manager per day.
  - **Unvalidated bodies.** 17 controller parameters read raw request-body fields, which skips validation. A password sent as a number or an object reaches bcrypt and returns a 500.
- **Do:**
  - One failed-attempt counter per account, shared by sign-in and every password re-check.
  - Check the code first, or return a single generic error.
  - Escalate PIN locks (15 minutes, then 1 hour, then 24 hours, then an admin reset), and email the manager when one locks.
  - Move to 6-digit PINs.
  - Use DTO classes for those bodies, and extend the architecture test to catch `@Body('field')`.

<a id="b-10"></a>
**B-10 · Shorter desk sessions, and a real logout** · S on top of AUTH-01
- **Why:** desk sessions last 24 hours with no idle limit, and logout is a stub.
- **Do:**
  - Desk sessions last one shift (8–10 hours), with a 15–30 minute idle timeout and a server-side logout.
  - Ask for the PIN again at deposit and at dispatch.

<a id="b-11"></a>
**B-11 · Clients confirm goods-moving actions by default** · S, plus FE · needs a decision
- **Why:** with 2FA off, which is the default, a session token alone is enough to withdraw, list or pledge a client's goods.
- **Do:**
  - Require the PIN for actions that move goods, and prompt clients to set one at first sign-in.
  - Require a code above a value threshold.
  - Make 2FA mandatory for organisation clients.

<a id="b-12"></a>
**B-12 · Mask personal data in responses** · S–M now, encryption L later · NEW
- **Why:** NIN, BVN, national ID, mother's maiden name, bank account and next-of-kin details are stored and returned in plain text (BE `schema.prisma:858-910, 951-960`; `warehouse-manager.service.ts:2943-3003`). Nobody records who read them.
- **Now:**
  - Return these fields masked, showing the last 4 digits.
  - Add a "reveal" action, limited by role, that writes an audit row.
- **Later (P2):**
  - Field-level encryption, with the key held in a key management service.
  - HMAC indexes for the NIN/BVN lookups. These also allow P2-19's unique index.

<a id="b-13"></a>
**B-13 · A manager can attach any client and read their full KYC** · S · extends AZ-04
- **Why:**
  - Attaching a client to a warehouse only checks that the client exists in the tenant. There's no consent, notice or audit (BE `warehouse-manager.service.ts:989-1065`).
  - Once attached, the client's KYC record and files are open to the manager (BE `storage-access.service.ts:130-136`).
- **Do:**
  - Require the client's code, or a tenant admin's approval.
  - Tell the client, and audit the attachment.
  - Limit file access to each manager's own clients.

<a id="b-14"></a>
**B-14 · Audit security events and configuration changes** · M · extends AUD-01 and OPS-08
- **Why:**
  - These events aren't recorded:
    - sign-in successes and failures, and desk sign-ins;
    - PIN locks and exhausted codes;
    - reset requests, and PIN or 2FA changes;
    - changes to fee policies, grading, warehouses, desk credentials and managers.
  - Audit rows carry no IP address, user agent or request id, and they can be edited.
- **Do:**
  - One audit helper that captures request context (`nestjs-cls`) and a before/after diff, called for those events.
  - Make `activity_logs` append-only through the database role.
  - Add `lastLoginAt`.

<a id="b-15"></a>
**B-15 · Security emails** · S · NEW
- **Why:** nobody is told when their password, PIN or 2FA changes, or when an admin changes their contact email. Bank-detail and payment-account changes are announced only in the app.
- **Do:** send a security email for each of these events. When the address itself changes, send it to the old address too.

<a id="b-16"></a>
**B-16 · Limits and timeouts on the database pool** · S · extends OPS-09
- **Why:**
  - The pool is `new Pool({ connectionString })` and nothing else (BE `prisma.service.ts:29-37`): 10 connections, no limit on waiting, and no statement timeout.
  - A couple of dashboard loads can hold every connection, while other requests wait indefinitely.
  - Ledger transactions give up after 5 seconds, and that surfaces as a 500.
- **Do:**
  - Set `max`, `connectionTimeoutMillis`, and idle and lifetime limits from the environment.
  - Log pool errors.
  - Set `statement_timeout` and `idle_in_transaction_session_timeout` on the database role.
  - Map pool and transaction-start timeouts to 503 with `Retry-After`.

<a id="b-17"></a>
**B-17 · Every receipt split scans the whole platform's receipt numbers** · S · NEW
- **Why:**
  - To choose a child suffix, the split runs a `startsWith` query on `receipt_number` across all tenants, inside a SERIALIZABLE transaction (BE `inventory.tx.ts:169-180`).
  - Unless the database collation is C, that query is a full scan. Its cost grows with every receipt on the platform.
  - It also makes unrelated splits conflict and retry, even across tenants.
- **Do:** list siblings by the indexed `root_receipt_id` instead, and add a test with 20 concurrent holds on 20 different receipts.

<a id="b-18"></a>
**B-18 · Staff transaction lists and dashboards load the whole history** · M · extends INF-04 and FLOW-05
- **Why:**
  - The staff feed loads every deposit, withdrawal, loan and trade, then filters and pages them in memory (BE `warehouse-manager.service.ts:1690-1873`).
  - It serves the manager's and the tenant admin's transaction pages, both exports, and both dashboards. The dashboards use it only to show 8 recent rows.
  - It leaves out pledges and releases, and maps a "pledge" filter to legacy loans.
- **Do:**
  - **Backend:** one feed in SQL: a `UNION ALL` of deposits, withdrawals, trades, pledges and release requests, with filters, keyset pagination and streamed exports. The dashboards take the 8 newest rows from each source.
  - **Frontend:** add Pledge and Release tabs.

<a id="b-19"></a>
**B-19 · The pending-approvals list grows forever** · S · extends P2-46
- **Why:**
  - The list has no limit.
  - It includes every live lien, listing and pledge, because they keep `approvalStatus: PENDING`.
  - It resolves each row's fee policy with up to four queries (BE `admin-receipt.service.ts:439-480`).
- **Do:**
  - List only `PENDING_APPROVAL` roots, with pagination.
  - Load the tenant's fee policies once per request. The fallback logic is currently copied in three places.

<a id="b-20"></a>
**B-20 · Codes and reset emails hang when Redis is down** · S · extends OPS-04
- **Why:** queueing an email waits through about 4 minutes of reconnect attempts before failing. By then the user's previous code has already been cancelled.
- **Do:**
  - Producer side: `enableOfflineQueue: false` with a 2-second timeout, answering 503 `EMAIL_UNAVAILABLE`.
  - Set worker concurrency to 3.
  - Check Redis in the readiness probe.

---

## 3. P2 · Soon after launch

<a id="p2-frontend"></a>
### Frontend

| ID | Item | Why | Effort |
|---|---|---|---|
| F-15 | Lighter pages everywhere: the Mantine theme as plain objects instead of `.extend`, framer-motion's `LazyMotion`, single-variant icons | The theme alone added about 53 kB gzipped to every route in a scratch build; each icon ships 6 variants | S–M |
| F-16 | One formatter for money, numbers and dates, with a fixed locale | 13 local money formatters, and 69 `toLocaleString()` calls without a locale | S–M |
| F-17 | Forms: inline errors, labels tied to fields, required markers, input masks | Registration checks only on Continue, via toasts; none of the 90 labels is tied to its field; the account number is free text; phone numbers aren't normalised; two placeholders are wrong; the ID number is asked for twice | M |
| F-18 | Lists keep their filters, search, page and tab in the URL | They live only in memory, so Back loses them and nothing can be shared | M |
| F-19 | Queues stay fresh, and the navigation shows counts | Refetching on window focus is off, and queues never refresh while open | S |
| F-20 | Keep the previous page on screen while the next one loads | Only 7 of 84 list hooks do; elsewhere the table blanks and the pager disappears | S |
| F-21 | A setup checklist for new tenant admins | Missing setup only shows up later, as deposit failures at the desk | M |
| F-22 | "Approve and next", with keyboard shortcuts | About 4 clicks and 2 page loads per deposit | M |
| F-23 | A page title per route, and record names in breadcrumbs | Every tab has the same title, so screen readers announce no page change | S |
| F-24 | One glossary for user-facing terms | Depositors read "tenant admin"; "financier" and "bank" are used for the same thing | S |
| F-25 | Small fixes, listed below | — | S each |
| F-26 | A printable receipt view, if [S-10](#s-10)'s PDF waits | The receipt detail has no print, download or share | M |
| F-27 | Move the session into an httpOnly cookie through a thin backend-for-frontend | After [F-7](#f-7); closes FE-9 | L |
| F-28 | An accessibility pass | Some grey text has about 2.5:1 contrast; pill tabs don't announce which is selected; most modals have no accessible name; there's no `main` landmark or skip link; Mantine and framer-motion ignore reduced motion | S–M |
| F-29 | Phone layouts for depositors | Tables keep a fixed minimum width and scroll sideways; the role switcher is hidden on phones; tap targets are 32–36 px | M |

The small fixes in F-25:
- confirm or undo when deactivating a fee policy;
- a client picker and server-side search in the tenant admin's transaction report, whose "Client ID" box needs an internal id;
- read error codes from failed CSV exports, which arrive as blobs;
- URL-encode ids in API paths;
- print with CSS instead of `document.write`;
- fetch `/users/me` under one query key instead of two;
- remove the unused `react-icons` and `@mantine/modals`.

<a id="p2-backend"></a>
### Backend

| ID | Item | Why | Effort |
|---|---|---|---|
| B-21 | Indexes for the busiest lists and feeds, and drop redundant ones | Receipts, withdrawals and activity logs are sorted by `createdAt` with only a `tenantId` index; receipts maintain three indexes that composites already cover | S |
| B-22 | Look up reference prices in one query | 8 places look them up one commodity at a time; also fixes P2-34 | S |
| B-23 | One pagination DTO: bounds, a NaN guard, a stable order | `?limit=1000000` works on three lists; a negative limit returns rows from the end; extends P2-36 | S |
| B-24 | Reconciliation that can actually fail | An inner join hides missing children; results are only logged; tests only assert that nothing failed | S |
| B-25 | Edits to pending deposits write a ledger event | The quantity changes without one, so a replay can't reproduce the receipt | S |
| B-26 | Expiry jobs: per-item error handling, batches, `waitForCompletion`, failure counts | One bad listing stalls every later expiry, silently | S |
| B-27 | Fee rates, bag weights and densities as Decimal; NGN only until multi-currency | They are floats, and a USD policy would produce a mixed total labelled NGN | M |
| B-28 | Charts and trends aggregated in SQL, in one business timezone (Africa/Lagos) | Raw rows are pulled into Node; months are bucketed in the server's local time | M |
| B-29 | Receipt numbers and references that can't collide | 32 random bits per year, and `Date.now()` plus 0–999; collisions aren't retried | S |
| B-30 | Uploads streamed (with INF-01), kinds allowed per role, orphan files deleted after 24 hours | 25 MB buffered in memory before any check; any role can upload any kind | M |
| B-31 | Headers: `Cache-Control: no-store` on the API and files, hardening headers on files, `Retry-After` on 429, `If-Match` on admin edits | KYC files can stay cached on shared desk PCs; admin edits silently overwrite each other | S |
| B-32 | Authentication on by default: global guards with a `@Public()` opt-out | A new controller is public until someone remembers its guards | S |
| B-33 | Close the account and identifier oracles: a dummy bcrypt compare, desk status checked after the password, NIN lookup as POST, a keyed hash for lookup audits | Response timing and order reveal which accounts and identifiers exist; extends P2-02 | S |
| B-34 | Reset tokens consumed atomically, and a token version bumped on every reset and password change | Two parallel uses of a reset token both succeed; AUTH-01 option B | S |
| B-35 | Remove the Paystack secret key from the API | It's used only to fetch the bank list, which can be a static file | S |
| B-36 | Privacy hygiene: no email addresses in logs, old codes and tokens purged, client data export and anonymisation | NDPA 2023 data-subject rights | M |
| B-37 | Set `responseMessage` deliberately, or drop it; return per-field validation errors | Today it's "Resource created successfully" for every POST, and validation is one joined string | S–M |
| B-38 | One list contract: sort, search, time window, numbers as decimal strings | Three list shapes, four ways to set a time window, quantities sent as numbers in some places and strings in others | M |
| B-39 | API versioning, with `Deprecation` and `Sunset` headers, before API-01…09 | The version is hard-coded in the prefix | S |
| B-40 | A timeline per record: who did what to this receipt or client; filters and CSV for activity | The data exists, but no route shows it per record | M |
| B-41 | Reminders before things lapse: pledges, listings, unpaid withdrawals, approvals waiting | The jobs only expire things, and nobody is warned first | S–M |
| B-42 | Exports: streamed, with a BOM, in Lagos time, capped, and large ones emailed; a lien portfolio export, a stock register and client statements | Exports are built in memory, uncapped, and garble "₦" in Excel | M |
| B-43 | Client search that matches full names, phone numbers and company names (`pg_trgm`) | Typing "Ada Okafor" finds nothing | M |
| B-44 | Tests for the jobs, reconciliation and aggregates, and a load baseline (k6) on a seeded tenant with 50,000 receipts | None of these is tested today | M |
| B-45 | Cleanup: duplicate and unused routes, the stubs, legacy loans (D-10), five empty modules, stale root docs, the README | 25 of 248 routes have no frontend caller | M |
| B-46 | Field-level encryption for KYC data, after [B-12](#b-12) | Defence in depth for a database or backup leak | L |

---

<a id="p3"></a>
## 4. P3 · Later

| ID | Item | Owner |
|---|---|---|
| S-11 | Live updates over Server-Sent Events for the bell and the approval queues, with the 30-second poll as a fallback | Both |
| S-12 | Bulk decisions, with one code per batch for banks | Both |
| S-13 | Global search (Ctrl/Cmd+K) over receipts, clients, liens and references, on [B-43](#p2-backend)'s indexes | Both |
| S-14 | Withdrawal fees paid through Paystack dedicated accounts, confirmed by webhook, instead of self-declared | Both |
| S-15 | Depositor codes sent to the BVN-linked phone through a KYC provider (Dojah, Youverify, Prembly or Smile ID), which the manager doesn't control | BE |
| F-30 | One shared receipt-detail and transaction-detail component; there are three of each today | FE |
| B-47 | Split the 4,299-line `WarehouseManagerService` along its seams (transaction feed, client onboarding, deposits, dashboards, on-behalf actions), one pull request at a time | BE |
| B-48 | WebAuthn for privileged roles, after [B-8](#b-8) | BE |

---

## 5. Decisions needed

| # | Question | Our recommendation |
|---|---|---|
| 1 | Must clients confirm goods-moving actions with their PIN by default ([B-11](#b-11))? | Yes, with a code above a value threshold |
| 2 | Two-factor sign-in for privileged roles ([B-8](#b-8)): TOTP or an emailed code at launch? | An emailed code at launch, TOTP straight after |
| 3 | Can depositors use a phone number instead of an email, and through which SMS provider ([S-9](#s-9))? | Yes; Termii or Africa's Talking |
| 4 | Is the receipt PDF in launch scope (D-14, [S-10](#s-10))? | Yes, with public verification |
| 5 | Do receipts expire (D-15)? | Product call |
| 6 | Token revocation (D-13, AUTH-01)? | Option B now; [B-10](#b-10) and [B-34](#p2-backend) build on it |
| 7 | The privacy notice, terms and consent wording ([S-3](#s-3))? | Legal |
| 8 | A fresh production database, or promote the current one (D-11)? | Fresh; this also decides how [B-21](#p2-backend)'s indexes are built |

## 6. Status of FE-1…FE-26 (for the go-live plan's checklist, row 66)

The plan lists FE-4…FE-15 as open. The real count is **18 done, 2 partly done and 6 open.**
- **Done:** FE-1…7 and FE-16…26.
- **Partly done:**
  - **FE-8.** The code matches all 79 error codes. Two FE docs are still stale: `docs/backend-spec-global-admin.md` §9.4, and `docs/backend-prelaunch-contract.md`.
  - **FE-10.** Links now depend on the reader's role, but the notification text is still blank ([F-2](#f-2)).
- **Open:**
  - FE-9: [F-7](#f-7), then [F-27](#p2-frontend).
  - FE-11 to FE-15: [F-2](#f-2).

## 7. The go-live plan's items that are still open

From `docs/backend-go-live-plan.md` §7. This review confirmed each is still open, with additions where noted.

- **P0:**
  - **SEC-09** (known passwords): [B-1](#b-1).
  - **OPS-01** (CI and Docker).
  - **OPS-02** (safe production bootstrap).
  - **OPS-03** (validated config): also require `NODE_ENV`.
  - **INF-01 / OPS-05** (object storage).
  - **EXP-03:** the frontend half is done (FE-1).
- **P1:**
  - **SEC-06 / INF-03 / OPS-04** (Redis-backed throttling, one worker, TLS for Redis). The `REDIS_URL` parser currently drops TLS.
  - **INF-02** (helmet, Swagger off, strict CORS, `trust proxy`).
  - **OPS-06** (transactional email on a domain we own).
  - **OPS-07 / OPS-08** (health checks, graceful shutdown, logs). `GET /` still answers "Hello World!".
  - **OPS-09 / OPS-10 / OPS-11** (database operations, dependencies, secrets).
  - **AUTH-01** (revocation, D-13).
  - **FEAT-01** (receipt PDF, D-14).
- **P2 register, still open:**
  - P2-01 (raise to P1, see [B-8](#b-8));
  - P2-02, P2-03, P2-04 and P2-05;
  - P2-13, P2-14, P2-19, P2-23, P2-29, P2-31, P2-32, P2-34, P2-36, P2-37, P2-39 and P2-46.
- **P2 register, partly done:** P2-16, P2-20 and P2-26. P2-22 is mitigated; removing the unused `tx` parameter closes it.
- **P2 register, done:** P2-12.
- **Release:** staging sign-off on every journey in the plan's §3.11, then the cutover.

## 8. A suggested order

1. **This week:** [S-1](#s-1), [S-2](#s-2), [F-1](#f-1), [F-2](#f-2), [F-4](#f-4), [B-2](#b-2), [B-3](#b-3), [B-16](#b-16), [B-17](#b-17). All small, and they remove the sharpest risks.
2. **Before launch:**
   - [B-1](#b-1), together with AZ-08 and SEC-05;
   - the plan's other blockers ([B-4](#b-4));
   - [F-3](#f-3), [F-5](#f-5), [F-6](#f-6) and [F-7](#f-7);
   - [S-3](#s-3), [S-6](#s-6) and [S-7](#s-7);
   - [B-12](#b-12) and [B-13](#b-13);
   - decisions 1–4 and 7.
3. **Launch week, or straight after:** the rest of P1.
4. **After launch:** P2, by value. Then P3.

## 9. What we'd leave alone

- **No caching layer yet.** Batching ([B-19](#b-19), [B-22](#p2-backend)) and SQL aggregation ([B-18](#b-18), [B-28](#p2-backend)) remove the repeated reads. Reconsider a short per-tenant dashboard cache only if p95 is still high after that.
- **No WebSockets.** Updates flow one way, so Server-Sent Events ([S-11](#p3)) are enough, and polling works until then.
- **No generated React Query hooks yet.** Generated types ([S-4](#s-4)) give most of the value. Orval can come later, if at all.
- **No new services.** The backend's modules are the right unit. [B-47](#p3) only splits a file that has grown too large.
- **No cookie session before launch.** A CSP ([F-7](#f-7)) covers most of the risk now. The backend-for-frontend ([F-27](#p2-frontend)) comes after.
- **No redesign.** The visual language is settled. Everything here is behaviour, robustness and polish.

## 10. What's already strong

These are worth protecting while doing the work above:
- **The ledger.**
  - Writes are serializable, with retries and a fixed lock order.
  - Idempotency keys are per tenant.
  - Conservation is asserted before commit.
  - Quantities are `Decimal(18,3)` and money is `Decimal(18,2)`.
- **Transactions.** None of the 59 transaction bodies waits on the network. Notifications and emails go after commit.
- **The error contract.** Every code is stable, its extra fields are part of the contract, a test enforces it, and every error carries a request id. The frontend has its own copy for every code and refreshes after stale-record errors.
- **Scope.** Tenant scope always comes from the token. `X-Active-Role` can only narrow a user's roles. Credential columns are left out of every query by default, and a test scans responses for secrets.
- **Files.** Reads are authorised against the record that uses the file. Keys are generated by the server, and denials answer 404.
- **The frontend.**
  - Strict TypeScript, and clean lint.
  - Routes are closed unless explicitly allowed.
  - One shared table, empty state and status badge.
  - Copy for every error code, and a support reference on errors.
  - The lien-enforcement page's URL handling, worth copying elsewhere ([F-12](#f-12)).

## How this was checked

- **The reviews.** Five read-only passes, run in parallel:
  - backend security and privacy;
  - backend reliability and performance;
  - API design and product;
  - frontend architecture and security;
  - frontend UX.
- **Verification.**
  - Each finding cites the code it rests on.
  - Every P0 claim, and the P1 claims with the widest impact, were checked again against the code before going into this document. The remaining items rest on the reviewers' line references.
  - `npm audit --omit=dev` was run on both repositories on 7 November.
- **Builds.** The bundle figures come from a production build of a copy of the frontend, made outside the working directory.
- **What wasn't changed.** No files in either repository, apart from this one.
