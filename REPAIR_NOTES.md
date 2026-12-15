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

Frontend `npm run check` and `npm run build` pass. Backend `npm run build` and `npm test` pass (1 test). Live database/API integration, provider-backed speech generation, and migrations were not run because they require configured external services.
