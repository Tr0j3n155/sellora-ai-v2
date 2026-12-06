# Sellora AI

One workspace for marketing, conversations, sales and operations. This repository is the
implementation of the Sellora AI build specification: a modular, multi-tenant SaaS where each
module works on its own and the AI Command Center can chain them.

Status is tracked honestly in [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md): what is
implemented, what is tested, what needs credentials, and what is not built yet.

## Stack

- Next.js (App Router) + React + TypeScript in strict mode
- Tailwind CSS with a token layer, Radix primitives, Lucide icons
- PostgreSQL with Drizzle ORM and generated migrations
- Supabase for auth, storage and realtime in production; a local session provider for development
- Inngest for durable background work, Stripe for billing, Resend for email, Sentry for errors
- Vitest for unit and integration tests, Playwright for end-to-end

## Local setup

```bash
npm install
cp .env.example .env          # fill in DATABASE_URL and SESSION_SECRET at minimum
npm run db:migrate            # applies drizzle/ to the database
npm run dev                   # http://localhost:3000
```

`SESSION_SECRET` must be at least 32 characters. `AI_PROVIDER=mock` keeps the whole AI pipeline
runnable with no API key and deterministic output.

## Tests

```bash
npm run typecheck
npm test
```

The integration tests run against a real Postgres compiled to WebAssembly (PGlite) in-process, so
they need no database server and no network. They cover tenant isolation, the authorization matrix,
inventory concurrency, server-side order pricing, and the plan/approve/execute separation.

## Database

```bash
npm run db:generate           # regenerate SQL after editing src/db/schema.ts
npm run db:migrate            # apply pending migrations
```

Supabase row-level-security policies live in `supabase/migrations/`. They are applied in addition
to the application's own server-side authorization, never instead of it.

## What is not configured here

No Supabase project, Stripe keys, Inngest keys, Resend keys, Sentry DSN or platform app credentials
exist in this repository or in the environment it was built in. The code paths and configuration
are present; the services are not live. Anything requiring them is marked in the implementation
checklist rather than claimed as working.
