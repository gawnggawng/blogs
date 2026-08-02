# Engineering Blog

Self-hosted Next.js blog: author writes in a rich-text studio; readers browse, search, and comment.

## Stack

- Next.js 16 (App Router, Cache Components)
- Tailwind CSS 4 + shadcn/ui (Base UI)
- Postgres 17 (Docker locally, Neon in production)
- Drizzle ORM, Vitest, Playwright

## Local setup

```bash
pnpm install
cp .env.example .env
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
```

### Scripts

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Dev server |
| `pnpm build` / `pnpm start` | Production build and serve |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest unit tests |
| `pnpm test:integration` | Database-backed Vitest (needs Docker) |
| `pnpm test:e2e` | Playwright against a production build |
| `pnpm db:generate` | Generate Drizzle migrations from schema |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Seed sample posts and comments |

## Environment

See [`.env.example`](.env.example). `DATABASE_URL` and `DATABASE_URL_TEST` point at Docker Postgres (`blog` / `blog_test`). Optional vars cover auth and Blob in later phases.
