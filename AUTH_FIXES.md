# Authentication repair summary

See `REPAIR_NOTES.md` for the full repair notes and deployment requirements.

Important: apply the new database migration before starting the updated backend:

```bash
cd backend/backend
npm run db:migrate
```

For production, prefer same-site custom domains for the frontend and API. If they are on different sites, use `COOKIE_SAME_SITE=none` with HTTPS, while accounting for third-party-cookie restrictions.

## Round 6
- `POST /auth/verify-email` now takes `{ token, password }` (was `GET ?token=`). The password must match the one used at sign-up, which stops someone from pre-registering another person's email and getting them to verify it. It also stops mail scanners from consuming the link.
- Untrusted-`Origin` errors on refresh/logout now return 403 instead of 401.
