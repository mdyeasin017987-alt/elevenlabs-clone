# Text-to-speech API

Routes are under `/api/v1` and require `Authorization: Bearer <accessToken>`.
Swagger documentation is available at `/api/v1/docs`. List endpoints return
`{ items, pagination: { page, limit, total, totalPages } }`.

| Method & path | What it does |
| --- | --- |
| `GET /api/v1/models`, `GET /api/v1/models/:id` | TTS models |
| `GET /api/v1/voices`, `/api/v1/voices/categories`, `/api/v1/voices/:id`, `/api/v1/voices/:id/preview` | Voice library |
| `POST /api/v1/tts/generations` | Generate speech from text |
| `GET /api/v1/tts/generations/:id` | Read a generation |
| `GET /api/v1/tts/generations/:id/audio` | Read audio metadata |
| `GET /api/v1/tts/generations/:id/file` | Stream the WAV file |
| `POST /api/v1/tts/generations/:id/cancel` | Cancel a queued generation |
| `GET /api/v1/history`, `GET/DELETE /api/v1/history/:id` | List or remove generated audio |
| `GET /api/v1/usage/me`, `/api/v1/usage/history`, `/api/v1/usage/estimate` | Read credit usage |
| `GET/POST /api/v1/projects`, `GET/PATCH/DELETE /api/v1/projects/:id`, `GET /api/v1/projects/:id/generations` | Manage projects |

One credit represents one input character. `402` indicates insufficient
credits. Generation is synchronous and may take several minutes during a Modal
cold start.

## Setup

1. Configure the auth, email, database, and Maya3 variables in `.env` using
   `.env.example` as a template. JWT access and refresh secrets must be distinct
   random values of at least 32 characters.
2. Set `DIRECT_URL` for Drizzle migrations. Generate and apply the schema:
   `npm run db:generate`, then `npm run db:migrate`.
3. Run `npm run start:dev`.

Generated audio is stored locally under `AUDIO_STORAGE_DIR`. Use persistent
storage or object storage in deployments where local disks are ephemeral.
