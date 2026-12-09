# Neon PostgreSQL + Drizzle connection

This backend uses `pg` (node-postgres) with Drizzle ORM. The NestJS process connects through Neon’s pooled endpoint. Drizzle Kit uses the direct endpoint for migrations.

## 1. Install/sync dependencies

```bash
bun install
```

This updates `bun.lock` from `package.json` and installs `pg`, `@types/pg`, and `dotenv`.

## 2. Configure environment

Copy `.env.example` to `.env`, then replace both example URLs with values copied from Neon Console → Project → Connect.

- `DATABASE_URL`: choose the pooled connection string (hostname usually contains `-pooler`). Used by the running NestJS app.
- `DIRECT_URL`: choose the direct, non-pooled connection string. Used only by Drizzle Kit migrations.

Keep `.env` private. Never commit real database credentials.

## 3. Start the backend and verify the connection

```bash
bun run start:dev
```

On startup, `DatabaseService` runs `SELECT 1`. A successful log says `Connected to Neon PostgreSQL successfully`. No migration is needed just to verify connectivity.

## 4. Migrations (later, when the schema is ready)

When you are ready to create the database tables, generate and apply migrations:

```bash
bun run db:generate
bun run db:migrate
```

The current `users.schema.ts` is retained from the uploaded project, but no user module, CRUD endpoints, or migration is being added in this connection-only step.

## Notes

- Runtime uses the pooled Neon URL; migrations use the direct URL.
- Do not run migrations in every app replica or in `DatabaseService` startup. Run them once as a deployment/release step.
- `max: 5` is a starting pool size per app instance; tune it against the number of replicas and your Neon connection budget.
- The sample env file contains placeholders only. If a real database password was ever committed or shared, rotate it in Neon.
