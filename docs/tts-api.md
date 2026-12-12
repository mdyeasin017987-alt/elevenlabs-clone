# Text-to-speech API (ElevenLabs-clone backend)

All routes are under `/api`, need `Authorization: Bearer <accessToken>` (same
JWT guard as `tasks`) and are documented in Swagger at `/api/docs`.
List endpoints return `{ items, pagination: { page, limit, total, totalPages } }`.

| Method & path | What it does |
| --- | --- |
| `GET /models`, `GET /models/:id` | TTS models (only `maya3`) |
| `GET /voices`, `/voices/categories`, `/voices/:id`, `/voices/:id/preview` | Voice library (filters: `q, language, gender, category, sort=popular\|name`) |
| `POST /tts/generations` | Text -> speech (waits for Maya3, then returns the finished generation) |
| `GET /tts/generations/:id` | One generation |
| `GET /tts/generations/:id/audio` | Audio details (`url`, duration, size) |
| `GET /tts/generations/:id/file` | The WAV file itself (needs the Bearer header) |
| `POST /tts/generations/:id/cancel` | Cancel a queued/processing generation |
| `GET /history`, `GET/DELETE /history/:id` | My generated audio (filters: `q, voiceId, projectId, status, from, to, sort=created_desc\|created_asc`) |
| `GET /usage/me`, `/usage/history`, `/usage/estimate` | Credits (1 credit = 1 character) |
| `GET/POST /projects`, `GET/PATCH/DELETE /projects/:id`, `GET /projects/:id/generations` | Projects |

Errors use the existing filter shape (`statusCode`, `message`). `402` means not enough credits.

## Setup

1. Copy the new variables from `.env.example` into `.env` (MAYA3_URL, MODAL_PROXY_TOKEN_ID, MODAL_PROXY_TOKEN_SECRET are required for generation).
2. Create the new tables: `npm run db:push`
3. `npm run start:dev`

## Things to verify

- `engineVoice` in `src/voices/voices.data.ts`: only the Maya3 voice `Ahana` is confirmed, so every voice currently speaks with `MAYA3_DEFAULT_VOICE`.
- `supportedLanguages` / `maxInputLength` in `src/models/models.data.ts` are assumptions (only Bangla `bn` is proven by `inference/maya3/test_voice.py`).
- Audio is stored on local disk (`AUDIO_STORAGE_DIR`). Use object storage (S3/R2) on hosts with an ephemeral disk.
- Generation is synchronous: the request stays open until Maya3 answers (a Modal cold start can take minutes). Clients need a long timeout.
