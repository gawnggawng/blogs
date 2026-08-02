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
# Fill DATABASE_URL / DATABASE_URL_TEST after Docker is up (Phase 1 U2)
pnpm dev
```

### Scripts

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Dev server |
| `pnpm build` / `pnpm start` | Production build and serve |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest unit tests |
| `pnpm test:e2e` | Playwright against a production build |

## Environment

See [`.env.example`](.env.example). `DATABASE_URL` is required once the database layer is wired; optional vars cover auth and Blob in later phases.
