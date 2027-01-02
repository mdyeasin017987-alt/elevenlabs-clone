# TalkingBirds frontend

SvelteKit 5 + TypeScript + Tailwind CSS v4 + shadcn-svelte.

## Run locally

Requirements: Node.js **22.17 or newer**.

```bash
npm ci
npm run dev
```

Validate and build:

```bash
npm run check
npm run build
```

## Routes

| Route | Page | Main components |
| --- | --- | --- |
| `/` | Landing page | `components/landing/*` |
| `/sign-in`, `/sign-up` | Auth (login-04 / signup-04 layout) | `components/auth/*` |
| `/home` | Welcome dashboard | `components/home/*` |
| `/studio` | Text to speech | `components/studio/*`, `components/history/RecentActivityCard` |
| `/cloning` | Voice cloning (placeholder, needs backend) | `ui/empty` |
| `/voices` | Voice library (search + filter) | `components/voices/*` |
| `/models` | Models | `components/models/*` |
| `/history` | History | `components/history/*` |
| `/settings` | Appearance (mode + accent colour) | `components/settings/*` |

All `(app)` routes share `src/routes/(app)/+layout.svelte` (shadcn Sidebar + header).

## Project structure

```text
src/
├── app.css                  # THEME: every colour is a CSS variable here
├── routes/
│   ├── +layout.svelte       # global CSS + ModeWatcher (light/dark)
│   ├── +page.svelte         # landing
│   ├── sign-in/  sign-up/   # auth
│   └── (app)/               # sidebar layout + all dashboard pages
└── lib/
    ├── components/
    │   ├── ui/              # shadcn-svelte primitives (+ BrandMark, SectionHeading)
    │   ├── layout/          # AppSidebar, AppHeader
    │   ├── home/ studio/ voices/ projects/ models/ history/ settings/ auth/ landing/ shared/
    ├── data/
    │   ├── dashboard.ts     # demo data (voices, projects, models, activity, usage)
    │   └── navigation.ts    # ONE list drives sidebar, header title and active state
    ├── speech.svelte.ts     # browser speechSynthesis preview (demo only)
    ├── studio.svelte.ts     # selected voice shared between /studio and /voices
    └── theme.svelte.ts      # accent palette switching
```

## Customising

- **Colours:** edit `--brand` (and the `--palette-*` swatches) in `src/app.css`. Or pick a palette in Settings → Appearance. Neutral tokens (`--background`, `--card`, ...) have a light and a `.dark` set in the same file.
- **Light / dark:** toggle in the sidebar footer (mode-watcher adds the `dark` class on `<html>`).
- **Add a page:** create `src/routes/(app)/<name>/+page.svelte`, then add one line to `src/lib/data/navigation.ts`.
- **Replace demo data:** edit `src/lib/data/dashboard.ts` (later: load it in a route `load` function).
- The landing page keeps its own light-only stylesheet, `components/landing/landing.css`, scoped under `.page-shell`.

## Backend API

Copy `.env.example` to `.env` to use the live backend at `http://localhost:3000/api/v1`.
Set `PUBLIC_API_MODE=mock` only when intentionally using the local demo adapter.
The sign-in and sign-up forms use the backend auth endpoints. Authenticated app routes
refresh the session before rendering, and the speech studio sends generations to the
backend TTS API. Maya3 supports Bangla; Fish Audio requires server-side provider
configuration for English generation.

The refresh token is stored in an `HttpOnly` cookie, so it is intentionally not
visible through `document.cookie` or frontend JavaScript. The frontend sends it
automatically with credentialed API requests. For local HTTP development, use
`COOKIE_SAME_SITE=lax`; cross-site deployments require HTTPS and
`COOKIE_SAME_SITE=none`, and may still be affected by browser third-party-cookie
restrictions.

The Projects page and voice cloning are not available because the backend does not
provide those workflows.

## Payment verification

The standalone `/payment-verification` page accepts bKash, Nagad, Rocket, Upay, and
Binance transaction IDs. Payment records are stored by the NestJS backend using
Drizzle and its configured PostgreSQL connection. Apply backend migrations with
`bun run db:migrate` from `backend/backend` before using the page. The form action saves each transaction ID once with `PENDING` status. An
authenticated admin can review pending submissions with
`GET /api/v1/payments/transactions/pending`, then approve or reject one with
`PATCH /api/v1/payments/transactions/<transaction-id>/review` and a JSON body
such as `{"status":"VERIFIED"}`. Approval grants the selected plan's monthly
credit limit once; a higher plan verified in the same UTC month sets the
account's limit rather than stacking plan allowances.
