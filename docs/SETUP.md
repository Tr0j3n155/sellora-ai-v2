# Setup guide

Everything in this guide is config. No module fakes a service it is not connected to: without the
credentials below, the related feature returns `not_configured` and the UI says so.

## 1. Database (Supabase Postgres)

1. Create a project at supabase.com. Copy the pooled connection string into `DATABASE_URL` and the
   direct one into `DIRECT_DATABASE_URL` (migrations must not run through the pooler).
2. Apply the schema: `npm run db:migrate` (Drizzle, files in `drizzle/`).
3. Apply the security policies: `supabase db push` with the Supabase CLI, or
   `psql "$DIRECT_DATABASE_URL" -f supabase/migrations/0001_rls.sql`. The migration creates
   `is_workspace_member`, `workspace_role_of`, `can_write_workspace` and `can_manage_workspace`, then
   enables row level security on every workspace-scoped table with member-read and role-gated write
   policies. The API enforces the same matrix in `src/lib/authz.ts`.
4. Create a Storage bucket named `media` (public read off) and set `SUPABASE_STORAGE_BUCKET`.

## 2. Auth

- `AUTH_PROVIDER=local` uses email plus password with hashed session tokens. It needs only
  `SESSION_SECRET` (32+ random characters, e.g. `openssl rand -base64 48`).
- `AUTH_PROVIDER=supabase` is reserved for Supabase Auth. The adapter is not implemented yet, so
  leave `local` until it ships. `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
  `SUPABASE_SERVICE_ROLE_KEY` are read by the storage and future auth adapters.

## 3. Deploy (Vercel)

1. Import the repository, framework preset Next.js, no build overrides needed.
2. Add every variable from `.env.example` that you use. `NEXT_PUBLIC_*` values are inlined at build
   time, so set them before the first build.
3. Set `NEXT_PUBLIC_APP_URL` to the production URL so session cookies and webhook callbacks match.
4. Run migrations from CI or your machine against `DIRECT_DATABASE_URL`, not from the deploy hook.

## 4. Billing (Stripe)

1. Create three recurring prices (starter, growth, scale) and put their ids in
   `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_GROWTH`, `STRIPE_PRICE_SCALE`.
2. Add `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
3. Add a webhook endpoint at `/api/webhooks/stripe` and copy its signing secret into
   `STRIPE_WEBHOOK_SECRET`. The handler must verify the signature and record each event in
   `webhook_events` before acting, so a retry cannot bill twice. The endpoint is not built yet.

## 5. Background jobs (Inngest)

1. Create an app in Inngest, copy the event key and signing key.
2. Serve `/api/inngest` from this app (route not built yet) and register it in the Inngest dashboard.
3. Durable runs replace the synchronous runner in `src/lib/ai/service.ts` once wired. Until then AI
   tasks execute in the request and record every step, which is honest but not retryable across
   restarts.

## 6. Email (Resend)

1. Verify your sending domain, create an API key, set `RESEND_API_KEY` and `EMAIL_FROM`.
2. Transactional email only (invites, receipts, password reset). Marketing sends go through the
   publishing adapters, not through this key.

## 7. Monitoring (Sentry)

Set `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN`. Nothing is reported until the SDK is initialised in
`instrumentation.ts`, which is not added yet.

## 8. Social channels

Publishing needs per-platform OAuth apps, and each platform reviews the app before it can post:

| Channel | Variables | Notes |
| --- | --- | --- |
| Facebook, Instagram | `META_APP_ID`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN` | App review required for `pages_manage_posts` and `instagram_content_publish` |
| TikTok | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` | Content posting API access is granted per app |
| WhatsApp | `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID` | Business verification required |
| X, LinkedIn, YouTube | no variables yet | Adapters exist in `src/lib/publishing/adapters.ts` and read tokens from `social_accounts`; the OAuth flows are not built |

Connected accounts are stored in `social_accounts` with the token in `access_token_encrypted`. The
column is a placeholder for an application-level envelope encryption step that is not implemented
yet, so do not store production tokens in it until that lands.

## 9. Local checks

```bash
npm run typecheck   # tsc --noEmit
npm test            # vitest, PGlite in-process, no services needed
npm run build       # production build, 18 routes
```
