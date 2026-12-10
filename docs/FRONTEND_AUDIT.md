# Vocalis Frontend Audit & Implementation Plan

> **Audit scope:** Static code review, dependency/toolchain verification, route/component inventory, and build/type-check diagnostics across the existing Vocalis SvelteKit frontend (`frontend/`).
> **Baseline verified on:** 2026-12-05 (`node v24.12.0`, `@sveltejs/kit 3.1.1`, `svelte 5.57.3`, `typescript 6.0.3`, `vite 8.3.6`).

---

## 1. Executive Summary & README Discrepancies

The repository contains a well-structured visual UI foundation (`frontend/`) built with SvelteKit, Svelte 5 runes, Tailwind CSS v4, and `shadcn-svelte` / `bits-ui` primitives. However, the codebase is currently **demo-only** and **not production-ready**:

1. **Type-checking currently fails (`npm run check` exits with code 1):** 3 TypeScript errors exist in `frontend/src/lib/data/navigation.ts` under TypeScript 6.0.3. (`npm run build` succeeds because Vite/esbuild strips types without type-checking.)
2. **SvelteKit 3 architecture discrepancy vs. standard SvelteKit 2 assumptions:** The project uses **`@sveltejs/kit@3.1.1`** and **`vite@8.3.6`**. There is no `svelte.config.js`; SvelteKit is configured directly inside `frontend/vite.config.ts` via `sveltekit({ ... })`. Furthermore, SvelteKit 3 uses `src/env.ts` (`defineEnvVars` from `@sveltejs/kit/env`) and `$app/env/public` / `$app/env/private` instead of `$env/static/*` or `$env/dynamic/*`.
3. **Onboarding route discrepancy in root `README.md`:** `README.md` lists routes `/` through `/cloning` and omits `/onboarding`, even though `frontend/src/routes/onboarding/+page.svelte` and `src/lib/onboarding.svelte.ts` exist and `/sign-up` redirects there.
4. **Zero backend integration, auth boundary, or testing:** No API client, runtime schema validation, `.env.example`, authentication/route guards, test runner, linter, or `+error.svelte` error boundary exist. Production UI components directly import static demo data from `src/lib/data/dashboard.ts` and invoke `window.speechSynthesis`.
5. **Leftover scaffolding directory:** `frontend/my-app/` contains tracked stale `.svelte-kit/` build/type files and an untracked `node_modules/` folder unrelated to the active app.

---

## 2. Architecture & Toolchain Summary

| Area | Current Implementation | Observations |
| --- | --- | --- |
| Workspace root | `package.json`, `README.md` | Root scripts delegate to `frontend/` (`npm --prefix frontend ...`). |
| Framework | `@sveltejs/kit@^3.0.0` (`3.1.1`), `svelte@^5.57.2` (`5.57.3`) | Runes mode enforced for app files in `frontend/vite.config.ts:10-14`. |
| TypeScript | `typescript@^6.0.3`, `tsconfig.json` extends `$app/tsconfig` | `strict: true`, `#lib` mapped to `./src/lib/index.ts`. Note: `frontend/package.json` `"imports"` maps `"#lib": "./src/lib/index.js"` even though the file on disk is `src/lib/index.ts`. |
| Styling & UI | Tailwind CSS v4 (`@tailwindcss/vite`), `shadcn-svelte@1.8.1`, `bits-ui@2.21.0`, `@lucide/svelte@1.73.0`, `mode-watcher@1.1.0`, `svelte-sonner@1.2.3` | Design tokens live in `frontend/src/app.css`. Landing page uses a separate scoped stylesheet `src/lib/components/landing/landing.css` under `.page-shell`. `<Toaster />` (`ui/sonner`) exists but is never mounted. |
| Adapter | `@sveltejs/adapter-auto@^8.0.0` | Build warns: `Could not detect a supported production environment`. |
| State management | Module-level `$state` exports in `src/lib/*.svelte.ts` (`onboardingState`, `player`, `studio`, `theme`) | Risk of SSR cross-request leakage if ever read/mutated server-side; currently updated in client `onMount`/handlers. |
| Browser speech | `src/lib/speech.svelte.ts` (`window.speechSynthesis`) | Demo preview only; pitch/rate variation simulates different voices. |
| Test / Lint | None | No `test`, `lint`, or `format` scripts in `package.json`. |

---

## 3. Route & Component Inventory

### 3.1 Routes (`frontend/src/routes/`)

| Route | File | Layout | Current Behavior | Backend / Auth Status |
| --- | --- | --- | --- | --- |
| `/` | `+page.svelte` | Root `+layout.svelte` | Static marketing landing page (`SiteHeader`, `HeroSection`, `FeaturesSection`, `UseCasesSection`, `VoiceLibrarySection`, `ConversionSection`, `SiteFooter`) with browser `speechSynthesis` demos and demo newsletter form. | Public; newsletter is local demo state only. |
| `/sign-in` | `sign-in/+page.svelte` | `AuthLayout` + `LoginForm` | Unconditionally calls `goto('/home')` on submit; ignores email/password values and server errors. | Demo only; no auth call or redirect check. |
| `/sign-up` | `sign-up/+page.svelte` | `AuthLayout` + `SignupForm` | Checks `password.length >= 8` and `password === confirm`, calls `prefillOnboardingName()`, then `goto('/onboarding')`. | Demo only; ignores email/server validation. |
| `/onboarding` | `onboarding/+page.svelte` | `OnboardingFlow` | 5-step wizard persisted only to `localStorage` (`vocalis-onboarding`, `vocalis-onboarding-complete`). | Unprotected; no backend sync. |
| `/home` | `(app)/home/+page.svelte` | `(app)/+layout.svelte` | Reads `onboardingState` + renders `HomeHero`, `TrendingVoices`, `QuickAccess`, `NewModels` using static `dashboard.ts` data. | Unprotected; static demo data. |
| `/studio` | `(app)/studio/+page.svelte` | `(app)/+layout.svelte` | Renders `SpeechStudio` (bound to global `studio.voice`) and `RecentActivityCard`. Uses `speechSynthesis`. | Unprotected; static voices; no real TTS job/audio. |
| `/cloning` | `(app)/cloning/+page.svelte` | `(app)/+layout.svelte` | Static `<Empty>` placeholder ("Voice cloning is coming soon"). | Unprotected; placeholder only. |
| `/voices` | `(app)/voices/+page.svelte` | `(app)/+layout.svelte` | Client-side search/filter over 9 static voices in `dashboard.ts`; sets `studio.voice`. | Unprotected; static demo data. |
| `/projects` | `(app)/projects/+page.svelte` | `(app)/+layout.svelte` | Renders 3 static project cards (`ProjectList` -> `ProjectCard`). | Unprotected; no CRUD/pagination. |
| `/models` | `(app)/models/+page.svelte` | `(app)/+layout.svelte` | Renders 3 static model cards (`ModelList` -> `ModelCard`). | Unprotected; static demo catalogue. |
| `/history` | `(app)/history/+page.svelte` | `(app)/+layout.svelte` | Renders 5 static activity rows (`ActivityList`). | Unprotected; no filters/pagination/audio. |
| `/settings` | `(app)/settings/+page.svelte` | `(app)/+layout.svelte` | Displays `onboardingState` summary, product updates toggle (`localStorage`), and `AppearanceSettings` (mode + palette). | Unprotected; no profile/billing/account deletion. |

### 3.2 Shared / Service Modules (`frontend/src/lib/`)

- `data/navigation.ts`: Single source of truth for `(app)` sidebar & header title (`navGroups`, `settingsNavItem`, `isActivePath`, `titleForPath`).
- `data/dashboard.ts`: Static `currentUser`, `languages`, `voices`, `trendingVoices`, `activities`, `projects`, `models`.
- `onboarding.svelte.ts`: Role/purpose constants + module-level `$state` + `localStorage` persistence.
- `speech.svelte.ts`: Chunked `window.speechSynthesis` wrapper + global `player` `$state`.
- `studio.svelte.ts`: Module-level `$state({ voice: 'Ayesha' })`.
- `theme.svelte.ts`: Palette switching (`ink`, `blue`, `violet`, `emerald`, `rose`) via `data-palette` attribute + `localStorage`.
- `components/shared/PlayButton.svelte`, `StatTile.svelte`: Shared UI controls.
- `components/ui/*`: ~60 `shadcn-svelte` primitives plus custom `BrandMark.svelte` and `SectionHeading.svelte`. Many installed UI folders (`code-block`, `chart`, `bubble`, `trace`, `questionnaire`, `message`, `carousel`, `drawer`, `form`, `resizable`) and `hooks/highlighter.ts` / `hooks/use-highlighted-code.svelte.ts` are currently unused by any route.

---

## 4. Existing Demo / Mock Behavior Map

| Surface | Demo Mechanism | Risk if Left Unisolated |
| --- | --- | --- |
| Auth forms (`LoginForm`, `SignupForm`) | `goto('/home')` / `goto('/onboarding')` without API calls. | Anyone can bypass login/signup in production. |
| `AppSidebar` user identity | Falls back to `currentUser` (`Sahadat`, `Personal workspace`) in `dashboard.ts:9`. | Shows hardcoded author's name to real users. |
| `Home` (`TrendingVoices`, `NewModels`) | Imports `trendingVoices` and `models[0]` directly from `dashboard.ts`. | Displays fake usage counts (`1.2M uses`) and static catalogue in production. |
| `SpeechStudio` | Calls `speak('studio', ...)` via `window.speechSynthesis`, builds deterministic pseudo-waveform from character codes (`SpeechStudio.svelte:57-67`), estimates duration at `14 chars/sec`. | Presents browser robotic speech as "Generate Voice" without distinguishing demo vs. backend TTS. |
| `VoiceLibrary`, `Projects`, `Models`, `History` | Static arrays from `dashboard.ts`. | No real persistence, pagination, loading, or error states. |
| `Onboarding` & `Settings` | `localStorage` only (`vocalis-onboarding`, `vocalis-onboarding-complete`, `vocalis-palette`). | User workspace profile is lost across devices/browsers and never synced to backend. |
| Landing `SiteFooter` | Newsletter sets `subscribed = true` with `(Demo form — nothing was submitted.)`. | Acceptable placeholder copy, but needs clear disabled/contract or explicit demo state. |

---

## 5. Confirmed Bugs & Findings (Prioritized)

### Critical

1. **Type-check failure blocks `npm run check`**
   - **Location:** `frontend/src/lib/data/navigation.ts:30, 37`
   - **Issue:** `navGroups` uses `as const`, giving `group.items` a union of two incompatible readonly tuple types. Spreading `navGroups.flatMap((group) => group.items)` fails TypeScript 6.0 type inference, causing `allItems` / `item` in `titleForPath` to become `unknown`/`{}` (`3 errors` in `svelte-check`).
   - **Impact:** `npm run check` fails (`exit code 1`).

2. **No authentication boundary or route protection on app routes**
   - **Location:** `frontend/src/routes/(app)/+layout.svelte`, `frontend/src/routes/onboarding/+page.svelte`, `frontend/src/lib/components/auth/LoginForm.svelte:7-10`, `SignupForm.svelte:16-22`, `AppSidebar.svelte:97`
   - **Issue:** Every dashboard route (`/home`, `/studio`, `/cloning`, `/voices`, `/projects`, `/models`, `/history`, `/settings`) and `/onboarding` is accessible unauthenticated. Sign-out link (`AppSidebar.svelte:97`) only navigates to `/sign-in` without clearing state or revoking server session.
   - **Impact:** Unauthenticated access to private app UI; impossible to enforce real auth/session lifecycle.

3. **Static demo data & fake success flows rendered unconditionally without mock-mode isolation**
   - **Location:** `frontend/src/lib/data/dashboard.ts` and all consumers (`AppSidebar`, `TrendingVoices`, `NewModels`, `SpeechStudio`, `VoiceLibrary`, `ProjectList`, `ProjectCard`, `ModelList`, `ActivityList`)
   - **Issue:** No environment configuration or explicit mock-mode switch exists. Production builds display hardcoded demo data (`Sahadat`, fake voice usage, fake projects/history) instead of loading/error states.
   - **Impact:** Severe production integrity defect; violates non-mock production requirement.

### High

4. **Module-level `$state` singletons pose SSR state leakage risk**
   - **Location:** `frontend/src/lib/onboarding.svelte.ts:186`, `frontend/src/lib/studio.svelte.ts:2`, `frontend/src/lib/theme.svelte.ts:16`, `frontend/src/lib/speech.svelte.ts:4`
   - **Issue:** Top-level exported `$state(...)` objects live in shared module scope on the SSR server. If populated during SSR `load` or server code, user A's onboarding/voice/session data would leak to user B across requests.
   - **Impact:** Potential cross-user data leakage in SSR deployments.

5. **Stale `language` state & out-of-sync playback state in `SpeechStudio`**
   - **Location:** `frontend/src/lib/components/studio/SpeechStudio.svelte:27, 42, 82-86, 102-122`
   - **Issue:**
     - `let language = $state(voiceByName(selectedVoice).lang)` only initializes once; when `selectedVoice` changes externally (e.g., selecting a voice on `/voices` and navigating to `/studio`), `language` does not update if still bound or reused.
     - Direct calls to `window.speechSynthesis.resume()` / `.pause()` mutate local `paused` without verifying `speechSynthesis.paused` or listening to teardown; navigating away from `/studio` leaves speech playing without cleanup (`onDestroy` / effect cleanup missing for stopping studio playback when unmounted).
     - Clicking Play on another page (`FeaturesSection` uses ID `'studio'`, `VoiceLibrarySection` uses `'voice-${name}'`) shares global `player.active` IDs with `SpeechStudio` (`'studio'`) and `VoiceCard` (`'voice-${name}'`).
   - **Impact:** Broken playback/language sync and audio continuing after route transitions.

6. **Misleading `"Add new speaker"` control and unavailable download in `SpeechStudio`**
   - **Location:** `frontend/src/lib/components/studio/SpeechStudio.svelte:124-128, 199-201, 294-303`
   - **Issue:** `"Add new speaker"` appends `\n\n` to the textarea rather than inserting a speaker/turn or opening speaker controls. `"Generate Voice"` invokes browser `speechSynthesis` rather than TTS generation and permanently disables Download.
   - **Impact:** Confusing/broken user expectation.

7. **Missing `typeof document !== 'undefined'` guard in `setPalette` and unvalidated `localStorage` attribute in `app.html`**
   - **Location:** `frontend/src/lib/theme.svelte.ts:30`, `frontend/src/app.html:9-12`
   - **Issue:** `setPalette()` accesses `document.documentElement` directly without a browser guard. `app.html` writes arbitrary `localStorage.getItem('vocalis-palette')` directly to `data-palette` without validating against allowed palette IDs.
   - **Impact:** Potential SSR crash if `setPalette` is ever called outside client event handlers; unvalidated DOM attribute injection from tampered `localStorage`.

### Medium

8. **ARIA & keyboard accessibility bugs across interactive widgets**
   - **Location:** `SpeechStudio.svelte:165-184`, `FeaturesSection.svelte:32-34`, `OnboardingFlow.svelte:333-351, 394-419, 453-482`, `AppearanceSettings.svelte:30-34`, `AppSidebar.svelte:72`
   - **Issues:**
     - `SpeechStudio` custom voice picker (`ul[role="listbox"]`) does not close on `Escape` or outside click, puts `<button>` inside `<li role="option">`, and lacks keyboard arrow navigation or `max-w-[calc(100vw-2rem)]` viewport clamping.
     - `FeaturesSection.svelte:32` puts `role="img"` on `.studio-panel`, which contains interactive `<button>` elements (`Generate Speech`, `Play`, `Copy link`), hiding/breaking interactive descendants for screen readers.
     - `OnboardingFlow.svelte` renders `<Field.Error>` without associating its `id` to the input via `aria-describedby`.
     - `AppearanceSettings.svelte:30` mode buttons (`Light`, `Dark`, `System`) have no `aria-pressed` or active visual indicator, and the `CardDescription` exposes developer implementation notes (`src/app.css`).
     - `AppSidebar.svelte:72` Settings link is missing `aria-current={active ? 'page' : undefined}`.
     - `LoginForm.svelte` & `SignupForm.svelte` lack password visibility toggles, `aria-describedby` error association, pending submit disable states, and forgot-password/email-verification routes.

9. **Landing footer grid mismatch & uncleaned `setTimeout`**
   - **Location:** `frontend/src/lib/components/landing/landing.css:995`, `SiteFooter.svelte:4-14`, `FeaturesSection.svelte:20`
   - **Issue:** `.footer-top` defines 5 grid tracks (`1.5fr repeat(3, minmax(0, 1fr)) 1.5fr`), assuming 3 link columns, while `SiteFooter.svelte` renders only 1 link column (`Products`), leaving 2 blank tracks between `Products` and the newsletter block on desktop. Also `FeaturesSection.svelte:20` schedules `setTimeout` without clearing on component destroy.
   - **Impact:** Broken desktop footer alignment; potential timer leak on quick unmount.

10. **Touch target & mobile layout defects**
    - **Location:** `HomeHero.svelte:43-51, 86-109`, `PlayButton.svelte:26-33`, `SpeechStudio.svelte:263-313`, `AppSidebar.svelte:102`, `settings/+page.svelte:38`
    - **Issues:**
      - `HomeHero` dot indicators are `size-5` (`20px × 20px`) and prev/next buttons are `hidden sm:inline-flex`, leaving mobile users with tiny 20px controls.
      - `PlayButton` and `SpeechStudio` transport buttons use `size="icon"` (`32px × 32px`), below the `44×44` CSS px mobile touch target target.
      - `AppSidebar.svelte:102` renders `{displayName[0]}`, which renders `undefined` if `displayName` is empty/whitespace.
      - `settings/+page.svelte:38` uses `flex-row` unconditionally in `<CardHeader>`, squeezing copy next to the `Update` button on 360px screens.

11. **Missing global `<Toaster />` and route error boundary (`+error.svelte`)**
    - **Location:** `frontend/src/routes/+layout.svelte`, `frontend/src/routes/`
    - **Issue:** `svelte-sonner` and `ui/sonner` exist, but `<Toaster />` is not mounted; no `+error.svelte` exists to render safe user-facing errors.

12. **Package subpath & leftover directory hygiene**
    - **Location:** `frontend/package.json:6-9`, `frontend/my-app/`
    - **Issue:** `package.json` `"imports"` maps `"#lib": "./src/lib/index.js"` instead of `"./src/lib/index.ts"`. Leftover `frontend/my-app/` contains tracked `.svelte-kit/` files and untracked `node_modules/`.

### Low

13. **Silent failure when `speechSynthesis` is unsupported in `PlayButton`**
    - **Location:** `frontend/src/lib/components/shared/PlayButton.svelte:32`, `src/lib/speech.svelte.ts:58-59, 86-89`
    - **Issue:** `toggleSpeech` ignores the boolean `false` returned by `speak()` when `speechSynthesis` is unavailable, giving zero feedback on click.

14. **External Unsplash hotlinks in landing page without fallback**
    - **Location:** `HeroSection.svelte:24`, `FeaturesSection.svelte:33`, `VoiceLibrarySection.svelte:5-8`
    - **Issue:** Hardcodes external `images.unsplash.com` URLs; if blocked offline or by strict CSP, avatars/cards show broken image icons without `onerror`/fallback styling.

15. **Model selection not propagated from `/models` to `/studio`**
    - **Location:** `frontend/src/lib/components/models/ModelCard.svelte:35`
    - **Issue:** `"Try Now"` navigates to `/studio` without passing the selected model ID (`?model=...`).

---

## 6. Risks & Unknowns (Cannot Verify Without Live Backend)

The following items depend on the future NestJS backend implementation and are explicitly flagged in `docs/API_CONTRACT.md` and `docs/BACKEND_HANDOFF.md`:

1. **Auth transport & CORS/CSRF topology:** Cookie-based `HttpOnly` sessions (`credentials: 'include'`) are assumed, requiring exact `SameSite`, `Secure`, `Domain`, `Access-Control-Allow-Credentials: true`, and CSRF header/origin alignment between frontend and NestJS.
2. **Audio delivery mechanism:** Whether `GET /tts/generations/:id/audio` returns a short-lived Cloudflare R2 signed URL (JSON or 302 redirect) or streams audio bytes directly with `Range` support.
3. **Model capabilities & limits:** Exact supported sliders (`stability`, `similarity`, `style`, `speed`, `speakerBoost`), max input characters, and supported output formats (`mp3`, `wav`, `ogg`, `pcm`) per model.
4. **TTS async job completion SLA & SSE availability:** Whether NestJS provides SSE/WebSocket updates or relies solely on `GET /tts/generations/:id` polling, and whether `POST /tts/generations/:id/cancel` is supported.
5. **Voice cloning constraints & consent schema:** Exact MIME types, max file sizes, sample counts, and duration bounds enforced by NestJS + storage.
6. **Billing provider readiness:** Stripe/SSLCommerz/Paddle checkout & portal availability and invoice endpoints.
7. **SvelteKit production adapter:** Currently `@sveltejs/adapter-auto`; deployment target (Node, Cloudflare, Vercel) must be selected before production deployment.

---

## 7. Phased Implementation Plan

1. **Step 2 — Stabilize Foundation**
   - Fix `navigation.ts` TS6 error; fix `package.json` `#lib` target (`./src/lib/index.ts`); add `src/env.ts` + `.env.example` with production mock-mode guard.
   - Create domain types (`src/lib/types/*`), runtime schema validators (`src/lib/schemas/*`), normalized error/result layer, centralized API client (`src/lib/api/client.ts`), DTO mappers, and deterministic mock adapter (`src/lib/mocks/*`).
   - Add SSR-safe context-based session/app state (`src/lib/stores/*`) + route guards for `(app)` and `/onboarding` + safe `redirectTo` sanitizer + `<Toaster />` + `+error.svelte`.
   - Set up minimal compatible test tooling (`vitest` + `jsdom` or native/Playwright verification) and confirm `npm run check`, `npm run build`, and initial unit tests pass.

2. **Step 3 — Feature-by-Feature Backend Client & UI Integration**
   - **Slice 1 (Auth):** Wire `/sign-in`, `/sign-up`, sign-out, session restore, 401 handling, plus `/forgot-password`, `/reset-password`, `/verify-email`.
   - **Slice 2 (User / Onboarding / Home):** Sync onboarding & preferences with `users` service (preserving unsaved draft on failure without faking success), wire `/home` to real user, usage summary, trending voices, and featured models with skeletons/empty/error/retry states.
   - **Slice 3 (Voices & Models):** Wire `/voices` to paginated/filtered/debounced search API with URL query sync and voice detail dialog; wire `/models` with capability badges, disabled unavailable models, and `/studio?model=...` handoff.
   - **Slice 4 (TTS Studio & Audio Player):** Upgrade `SpeechStudio` with model selector, capability-driven controls, idempotency key, real job lifecycle (`idle -> submitting -> queued -> processing -> completed | failed | cancelled`), bounded backoff polling with unmount cleanup, real `<audio>` player + blob URL revocation + sanitized downloads, and explicitly labeled browser preview fallback.
   - **Slice 5 (Projects):** Add Create, Rename/Edit, Delete confirmation (`AlertDialog`), search/sort/pagination, and Project Generations detail drawer.
   - **Slice 6 (History):** Add paginated/filtered `/history`, authorized audio playback/download, detail modal, delete confirmation with clear semantics, and live `RecentActivityCard`.
   - **Slice 7 (Voice Cloning):** Replace placeholder with contract-ready cloning UI (sample upload with client MIME/size checks, consent confirmation, status polling, delete clone, honest unavailable state when backend endpoint is not live in production).
   - **Slice 8 (Settings & Billing):** Profile & preference forms, active mode indicators in `AppearanceSettings`, account deletion confirmation, and honest billing/plans UI (`not available yet` when disabled/unimplemented).

3. **Step 4 — UX, Accessibility & Responsive Polish**
   - Fix landing `SiteFooter` grid, `FeaturesSection` ARIA `role="img"` + timer cleanup, image fallbacks, `HomeHero` touch targets, `SpeechStudio` accessible dropdown + `"Add new speaker"` clarification, `OnboardingFlow` `aria-describedby`, and 360px–1440px responsive checks (including long Bangla & mixed-language text).

4. **Step 5 & 6 — Full Verification & Documentation Handoff**
   - Run full type-check, production build, unit/component tests, and E2E/SSR verification.
   - Deliver all required docs: `API_CONTRACT.md`, `API_ENDPOINT_MATRIX.md`, `FRONTEND_ARCHITECTURE.md`, `ENVIRONMENT.md`, `TESTING.md`, `BACKEND_HANDOFF.md`, `CHANGELOG.md`.
