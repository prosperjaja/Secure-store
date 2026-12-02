# SecureStore frontend

This is the web app for SecureStore, a digital warehouse-receipt platform. Depositors store commodity with a warehouse, which grades it and issues a receipt. The depositor can then pledge that receipt to a financier, who places a lien on it, or withdraw the stock, or trade the receipt.

The backend is the NestJS service in the sibling repo `secure-store-BE`. The pre-launch backend fix list is in [docs/backend-prelaunch-contract.md](docs/backend-prelaunch-contract.md).

## Stack

- Next.js 15 (App Router) with React 19 and TypeScript.
- Mantine 8 for components, and Tailwind CSS v4 for layout and tokens.
- TanStack Query 5 for server state. Axios is the HTTP client.
- Recharts for charts and sonner for toasts.

## Getting started

```bash
npm install
cp .env.example .env   # then fill in the values
npm run dev            # http://localhost:3003
```

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | yes | Backend origin without a path, e.g. `https://api.example.com`. The app calls `${NEXT_PUBLIC_API_BASE_URL}/store/v1`. `npm run build` fails without it, or without `https://` unless it's localhost. |
| `ALLOW_INSECURE_API_URL` | no | `true` lets a build use a plain-http API address, for a test server. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | no | Where the public site's contact form writes to. Unset, the contact page shows no form. |

Scripts: `npm run dev`, `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`, `npm run test:e2e`.

## Tests

Playwright smoke tests live in `e2e/`, and `.github/workflows/ci.yml` runs them on every push and pull request, after the type check, lint and build.
- `e2e/public.spec.ts` needs no backend: the public pages render, never scroll sideways, and unknown addresses get the 404 page.
- `e2e/roles.spec.ts` signs in as each role on a seeded backend and opens every page in that role's sidebar. It only reads, so it's safe on shared staging.

```bash
npm run build && npm run test:e2e                                  # public tests, against the build on :3100
E2E_BASE_URL=http://localhost:3003 PW_CHANNEL=chrome npm run test:e2e   # against a running app, with your installed Chrome
```

Role journeys need `E2E_<ROLE>_EMAIL` and `E2E_<ROLE>_PASSWORD` for each role to cover (`CLIENT`, `WAREHOUSE_MANAGER`, `TENANT_ADMIN`, `FINANCIER`, `GLOBAL_ADMIN`); a role without them is skipped. Use single-role accounts. In CI, set the staging address as the repository variable `E2E_BASE_URL` and the accounts as secrets.

## Roles

A user can hold several roles. The header's role switcher changes the active persona, which the app sends as the `X-Active-Role` header. The backend uses that header only to narrow permissions, never to widen them.

| Role | Main screens |
|---|---|
| Client (depositor) | Dashboard, receipts, commodities, financing (pledges and release requests), withdrawals, trades, reports |
| Warehouse manager | Dashboard, clients (register, deposit, act on the client's behalf), commodity management, withdrawal requests, reports |
| Tenant admin | Dashboard and approvals, managers, warehouses, receipts, financier links, reports, grading and storage-fee settings |
| Financier | Dashboard, partner warehouses, pledge and release requests, lien portfolio, pledge settings |
| Global admin | Platform overview, institutions, financiers, network warehouses, lien enforcement, system activity |

Route access for each role is defined once in `src/config/route-access.ts` and enforced by `RouteGuard`. The sidebar comes from `src/config/navigation.ts`, so keep the two files in sync. The backend's role guards remain the real security boundary.

## Project layout

```
app/
  (marketing)/             public site: home, how it works, who it's for, fees,
                           security, FAQ, contact (pages listed in config/site-pages.ts)
  (auth)/                  sign-in, warehouse-desk sign-in, forgot/reset password
  (application)/           authenticated app; template.tsx = RouteGuard + shell
src/
  api/endpoints, api/types typed route helpers per backend module
  hooks/<domain>/          one React Query hook per file; query keys exported
  components/ui/           design-system kit (see below)
  components/<feature>/    feature screens
  config/                  navigation, route access, the public site's pages
  contexts/                auth context, session sync
  lib/                     axios instance, session helpers, formatters, errors
```

## Session handling

- The access token and the user are stored in `localStorage`.
- The backend issues fixed-lifetime JWTs and has no refresh endpoint. The app reads the token's `exp` claim and signs the user out when it passes, then shows "session expired" on the sign-in page.
- Any 401 response outside `/auth/*` does the same.
- Signing in or out clears the React Query cache, so one account's data never shows for another.

## Design system

The look is a calm fintech style: neutral surfaces and one pine brand colour, with colour reserved for status and actions.

| Area | Where it lives |
|---|---|
| Tokens | `app/theme/color.css` (Tailwind `@theme`) and its JS mirror `src/components/ui/tokens.ts`. The JS mirror is for icon colour props, charts and the Mantine theme. |
| Palettes | `brand-*` (pine), `gray-*` (neutral; overrides Tailwind's default), `success/warning/danger/info-*`, `gold-*` accent |
| Typography | Geist and Geist Mono via `next/font` |
| Theme | `src/components/ui/theme.tsx` (Mantine) and `src/components/ui/mantine/*` |
| Page kit | `ui/page.tsx`: `Page`, `PageHeader`, `Card`, `Toolbar`. `Page` owns scrolling, so headers can't be squeezed. |
| Stat cards | `ui/stat-card.tsx`: `StatCard`, `StatGrid` |
| Tables | `ui/data-table.tsx`: `DataTable` with loading, empty and error states and `Pagination` |
| Filters | `ui/filters.tsx`: `FilterMenu`, `SearchField`, `ClearFilters` |
| Status badges | `ui/status-badge.tsx`: `StatusBadge`, which maps every backend status enum to a tone and label |
| Formatting | `src/lib/format.ts`: quantities, units, dates and deltas |
| Charts | `chartPalette` and `sequential` in `tokens.ts`. The palette is validated for colour-vision deficiency and contrast; add series from it in order and never invent hues. |

Rules of thumb:

- Use tokens, never hex, in class names.
- Use one primary button per surface.
- Write labels in sentence case.
- Right-align numbers in tables.
- Don't add dark gradient banners, glows or decorative animation.

## Before you deploy

- Set `NEXT_PUBLIC_API_BASE_URL` for the target environment. Make sure the backend's `CORS_ORIGINS` includes this app's origin and allows the `X-Active-Role` header.
- Work through the P0 items in [docs/backend-prelaunch-contract.md](docs/backend-prelaunch-contract.md). Several claims on the public site (separate approval, liens that hold) depend on them.
- `next.config.ts` sets baseline security headers and, in production builds, a Content Security Policy that lets the app talk only to itself and the API.
