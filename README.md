# TalkingBirds

TalkingBirds is a SvelteKit frontend and NestJS API for text-to-speech generation.
The frontend lives in `frontend/`; the active backend lives in `backend/backend/`.

## Run locally

Install dependencies in each app:

```powershell
cd backend/backend
npm ci
cd ../../frontend
npm ci
```

Configure `backend/backend/.env` from `.env.example` and `frontend/.env` from
`.env.example`, then run each application in a separate terminal:

```powershell
cd backend/backend
npm run start:dev
```

```powershell
cd frontend
npm run dev
```

Root package scripts forward backend commands to `backend/backend`, for example:
`npm run build`, `npm test`, and `npm run db:migrate`.

## Validate

```powershell
cd frontend
npm run check
npm run build
```

```powershell
cd backend/backend
npm test
npm run build
```

The backend API is served under `/api/v1`; its OpenAPI documentation is available
at `/api/v1/docs`. See [the TTS API guide](docs/tts-api.md) for generation details.

The refresh token is an `HttpOnly` cookie and is not readable from frontend
JavaScript. Local HTTP development uses `COOKIE_SAME_SITE=lax`; cross-site
deployments require HTTPS and `COOKIE_SAME_SITE=none`.
