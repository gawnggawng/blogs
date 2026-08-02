# Engineering Blog

Self-hosted Next.js blog: author writes in a rich-text studio; readers browse, search, and comment.

## Stack

- Next.js 16 (App Router, Cache Components)
- Tailwind CSS 4 + shadcn/ui (Base UI)
- Postgres 17 (Docker locally, Neon in production)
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

See [`.env.example`](.env.example). `DATABASE_URL` and `DATABASE_URL_TEST` point at Docker Postgres (`blog` / `blog_test`). Optional vars cover auth and Blob in later phases.
