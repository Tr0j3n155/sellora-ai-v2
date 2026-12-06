# Implementation checklist

Legend: **Done** = implemented and verified locally. **Tested** = covered by an automated test that
runs in this repository. **Needs credentials** = real code, no live service available here.
**Not started** = not built.

## Foundation

| Item | State |
| --- | --- |
| Next.js App Router + TypeScript strict | Done |
| Design tokens (violet/fuchsia), Radix primitives | Done |
| Postgres schema, 33 tables, generated migration | Done |
| Drizzle migrations workflow | Done (`npm run db:migrate` applies `drizzle/*.sql` once each and records them) |
| Session auth (hashed tokens, httpOnly cookie) | Done, Tested (indirectly) |
| Supabase auth adapter | Not started (local provider only) |
| Workspace membership and role matrix | Done, Tested |
| Server-side tenancy guards | Done, Tested |
| Row-level-security policies | Done (`supabase/migrations/0001_rls.sql`, apply with `supabase db push`) |
| Audit log | Done (task and approval events) |

## Application core

| Item | State |
| --- | --- |
| App shell: sidebar, header, workspace context | Done |
| Overview page with real counts | Done |
| Onboarding | Done (explicit currency, timezone and modules; no country assumed) |
| Team and permissions screens | Done (member list, invite with hashed token, accept page, role-gated) |
| Brands | Done (list and create; switching brands inside modules not wired yet) |
| Arabic/English UI toggle | Done (writes the user locale, sets RTL and `lang` on the workspace shell) |

## AI Command Center

| Item | State |
| --- | --- |
| Provider-independent AI layer | Done |
| Deterministic mock provider | Done, Tested |
| OpenAI adapter | Needs credentials |
| Anthropic and Google adapters | Not started |
| Structured plan with Zod validation | Done, Tested |
| Tool registry with permission checks | Done, Tested |
| Approval separate from execution | Done, Tested |
| Execution records and per-step evidence | Done, Tested |
| Idempotency and single-run guard | Done, Tested |
| Usage and cost logging | Done |
| Durable execution via Inngest | Not started (synchronous runner only) |
| Command Center UI | Done (plan, approve, run against real endpoints) |

## Marketing

| Item | State |
| --- | --- |
| Content items, destinations, publishing results schema | Done |
| Content Studio API and UI | Done (list and create drafts) |
| Content calendar | Done (scheduled destinations grouped by day) |
| Media library and storage adapter | Done (Supabase Storage; uploads disabled and explained when unconfigured) |
| Social account OAuth adapters | Not started (credentials are read from `social_accounts`, none can be connected yet) |
| Publishing engine with per-destination outcomes | Done for text-only channels; adapters record every attempt in `publishing_results` and refuse to report success without a provider post id |
| Ads manager | Done for draft campaigns; no ad platform is called |

## Sales and conversations

| Item | State |
| --- | --- |
| Products and variants | Done, Tested (schema, repository, catalogue view) |
| Inventory with atomic reservation | Done, Tested |
| Orders priced server-side with snapshots | Done, Tested |
| Customers, deals, conversations, messages | Schema only |
| Unified inbox | Done (conversation list with unread counts); reply sending not built |
| WhatsApp sending path | Done against the Meta Cloud API; needs `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_ACCESS_TOKEN`, otherwise it returns 503 |

## Platform

| Item | State |
| --- | --- |
| Stripe billing and entitlements | Not started |
| Resend transactional email | Not started |
| Sentry | Not started |
| Playwright end-to-end suite | Not started |
| Landing page | Done |
| Vercel and Supabase setup guides | Not started |

## Test inventory

- `tests/money.test.ts` — integer-cent arithmetic, discount cap, tax ordering
- `tests/authz.test.ts` — role/action matrix
- `tests/tenancy.test.ts` — cross-workspace reads return nothing
- `tests/inventory.test.ts` — oversell refusal, concurrency, movement log
- `tests/orders.test.ts` — database pricing, totals, stock reservation, cross-tenant rejection
- `tests/ai-command.test.ts` — plan/approve/execute separation, permissions, single run
- `tests/publishing.test.ts` — adapters refuse to fake a publish without credentials, media or a post id

## Routes

24 routes build clean: landing, login, register, onboarding, invite accept, ten workspace pages (overview, command,
content, calendar, inbox, products, orders, brands, team, settings), and nine API handlers. `npx tsc --noEmit`, `npm run build` and `npx vitest run` (26 tests,
7 files) all pass as of the latest commit.

## Next up

1. Signed-in Playwright flows. `scripts/dev-db.ts` serves PGlite over the Postgres wire protocol and the app connects to it, but the app's own queries against that server hang: a plain `postgres` client runs selects and transactions against it fine, while a request through Next stalls with no server-side error. Not resolved yet, so the spec stays `test.fixme`.
2. Stripe billing, Resend email, Inngest durable runs, Sentry — config-only until credentials exist.
4. Playwright coverage for signed-in flows against a seeded workspace.
5. Supabase auth adapter.
