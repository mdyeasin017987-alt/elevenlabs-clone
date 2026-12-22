# Dohnilabs repair notes

## Changes made

- Removed the Projects page, navigation entry, mock API, frontend API export, backend Projects module, and project-specific TTS/history filtering.
- Added a database migration that removes the legacy `projects` table and `tts_generations.project_id` column.
- Added a consistent JSON success envelope and error envelope to match the frontend API client. Paginated responses are translated from `{ items, pagination }` to `{ success, data, meta }`.
- Aligned registration to `fullName`, aligned authentication responses to the frontend session shape, added POST `/auth/verify-email`, returned a logout message, and persisted access tokens after login/refresh in the frontend.
- Added user profile and preference endpoints backed by PostgreSQL JSONB, and account deletion with explicit confirmation.
- Added `/health` and `/health/ready`.
- Fixed the generated audio URL to include `/api/v1`, made file MIME type and extension follow the generated format, and added the Fish Audio S3 Pro provider adapter.
- Added read-only billing plan/subscription/invoice endpoints. Paid checkout and portal endpoints return HTTP 503 until a payment provider is configured; they do not simulate successful payments.
- Removed password hashes and refresh-token hashes from admin user-list responses.
- Connected voice/model catalogues, generation history, usage, and speech generation to their backend APIs.
- Fixed live app session refresh, account profile display, and backend logout from the application sidebar.
- Removed the stale frontend Projects route/API and replaced hard-coded OAuth sample credentials with placeholders.

## Fish Audio configuration

Set these variables in the backend environment:

```env
FISH_API_KEY=
FISH_AUDIO_MODEL=s3-pro
FISH_DEFAULT_REFERENCE_ID=
FISH_VOICE_MAP_JSON={}
FISH_AUDIO_TIMEOUT_MS=180000
```

`FISH_VOICE_MAP_JSON` maps Dohnilabs voice IDs to Fish Audio `reference_id` values, for example:

```json
{
  "voice-ayesha": "YOUR_FISH_REFERENCE_ID",
  "voice-rahim": "ANOTHER_FISH_REFERENCE_ID"
}
```

The API key must remain on the backend. The Fish Audio model appears as `fish-s3-pro`; the existing public TTS route remains `POST /api/v1/tts/generations`.

## Database migration

Before deploying the updated backend, run:

```bash
cd backend/backend
npm run db:migrate
```

Migration `0002_remove_projects_add_user_preferences.sql` drops the Projects table and its generation foreign-key column, then adds `workspace_name` and `preferences` to `users`. The Projects data is deleted by this migration.

## Integrations that still require product/provider decisions

- Paid billing: no payment gateway credentials or provider contract were included in the repository. The API routes exist, but checkout and portal deliberately return 503 until a real provider is configured.
- Voice cloning: the frontend still has `/voices/clones` calls, but the repository does not contain a backend clone persistence/provider workflow. The Fish Audio TTS adapter is not a substitute for a full voice-clone upload, consent, provider model creation, ownership, and deletion lifecycle.
- Background jobs: generation is still synchronous. BullMQ/Redis are not configured in this repository, so the API has not been falsely represented as queue-backed.
- Audio storage remains local-disk storage. Production deployments with ephemeral disks need an R2/S3 storage adapter before launch.

## Validation status

The previous repair notes recorded successful frontend and backend checks for the earlier archive. The authentication changes in this archive are newer and have not been fully revalidated: dependency installation timed out in this environment, so the updated frontend checks, backend build, and tests must be run before production deployment. Live database/API integration, provider-backed speech generation, OAuth, browser cookie behavior, and migrations also require configured external services.

## Authentication hardening applied in this repair

- Google OAuth no longer places the access token in the callback URL fragment. The backend sets the refresh token as an HttpOnly cookie and redirects to `/auth/callback`; the frontend exchanges that cookie at `/auth/refresh` and keeps the access token in memory.
- Google token exchange and profile lookup now have 10-second abort timeouts.
- Email verification now rejects a missing expiry timestamp as well as an expired token. After verification, the frontend exchanges the newly set refresh cookie and redirects to the dashboard when the session is established.
- Added `users.token_version` and included it in access/refresh JWTs. The JWT guard checks it on authenticated requests. Password reset and logout increment the version and clear the stored refresh-token hash, invalidating previously issued tokens.
- Refresh and logout reject browser requests whose `Origin` does not match the configured `CORS_ORIGIN` or `FRONTEND_URL`.
- Added migration `0004_auth_token_version.sql`.

### Authentication deployment requirements

- Same-site custom-domain deployment (recommended): use frontend and API subdomains under the same registrable domain, e.g. `app.example.com` and `api.example.com`; `COOKIE_SAME_SITE=lax` is suitable.
- Cross-site deployment (e.g. `*.vercel.app` frontend and `*.onrender.com` API): set `COOKIE_SAME_SITE=none` and serve both over HTTPS. Browser third-party-cookie restrictions can still prevent refresh cookies from being sent; a same-site custom domain is the reliable production configuration.
- Set `CORS_ORIGIN` to the exact frontend origin and `FRONTEND_URL` to the frontend base URL. Do not use `*` with credentialed cookies.
- Apply migrations before deploying: `cd backend/backend && npm run db:migrate`.

### Remaining authentication limitation

Refresh-token storage remains one hash per user, so a new login replaces the previous device's refresh session. This repair hardens revocation but does not implement independent multi-device sessions. That requires a dedicated sessions table and a session-aware access-token strategy; it should be a separate migration rather than a risky partial patch.

### Validation performed for this repair

Source and migration changes were inspected. Automated build/test execution could not be completed in this environment because dependency installation did not finish before the execution timeout. Run the frontend checks and backend build/tests in the project's supported Node.js environment before production deployment. Live OAuth, cookie behavior, database migration, and cross-browser testing still require configured deployment credentials and domains.
