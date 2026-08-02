# Engineering Blog

Self-hosted Next.js blog: author writes in a rich-text studio; readers browse, search, read, and comment.

## Stack

- Next.js 16 (App Router)
- Tailwind CSS 4 + shadcn/ui (Base UI)
- Postgres 17 (Docker locally, Neon in production)
- Vercel Blob for images
- Drizzle ORM, Vitest, Playwright

## Local setup

```bash
bun install
cp .env.example .env
docker compose up -d
bun run db:migrate
bun run db:seed
bun run dev
```

### Scripts

| Script | Purpose |
| --- | --- |
| `bun run dev` | Dev server |
| `bun run build` / `bun run start` | Production build and serve |
| `bun run lint` | ESLint |
| `bun run test` | Vitest unit tests |
| `bun run test:integration` | Database-backed Vitest (needs Docker) |
| `bun run test:e2e` | Playwright against a production build |
| `bun run db:generate` | Generate Drizzle migrations from schema |
| `bun run db:migrate` | Apply migrations |
| `bun run db:seed` | Seed sample posts and comments |

## Environment

See [`.env.example`](.env.example).

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. Must be available at **build time** on Vercel because `generateStaticParams` queries published slugs. |
| `DATABASE_URL_TEST` | local tests | Must differ from `DATABASE_URL`. |
| `ADMIN_PASSWORD` | auth | Single author password. |
| `SESSION_SECRET` | auth | ≥32 chars. Signs sessions, comment form tokens, and IP hashes for rate limits. |
| `BLOB_READ_WRITE_TOKEN` | uploads | From Vercel Blob. |
| `FORCE_SEED` | no | Set `1` to allow seeding a non-local database. |
| `ENABLE_CRASH_ROUTE` | e2e only | Never in production. |
| `ENABLE_DESIGN_ROUTE` | local only | Never in production. |

## Deploy (Vercel + Neon + Blob)

1. Create a Vercel project from this repo (Bun install/build).
2. From the Vercel Marketplace, provision **Neon** and **Blob** and link them so `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` inject automatically.
3. Set `ADMIN_PASSWORD` and `SESSION_SECRET` (≥32 characters) in the Vercel project env. Ensure `DATABASE_URL` is present for Production **and** available to the Build environment.
4. Build command: `bun run build` (or Vercel’s detected Bun build). Add a migrate step before/at deploy — e.g. Vercel deploy hook / build command `bun run db:migrate && bun run build` — so `rate_limit_events` and prior migrations apply.
5. Do **not** set `ENABLE_CRASH_ROUTE` or `ENABLE_DESIGN_ROUTE` in production.
6. After the first deploy, sign in at `/login`, publish a post, and confirm the feed, article, search, and comments paths.

Caching: published post and feed reads use Next’s Data Cache (`unstable_cache`) tagged `posts` / `post:{slug}`. Mutating Server Actions call `revalidateTag(..., "max")` and `revalidatePath`. Comments are not cached with the article body.
