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
| Drizzle migrations workflow | Done |
| Session auth (hashed tokens, httpOnly cookie) | Done, Tested (indirectly) |
| Supabase auth adapter | Not started (local provider only) |
| Workspace membership and role matrix | Done, Tested |
| Server-side tenancy guards | Done, Tested |
| Row-level-security policies | Not started |
| Audit log | Done (task and approval events) |

## Application core

| Item | State |
| --- | --- |
| App shell: sidebar, header, workspace context | Done |
| Overview page with real counts | Done |
| Onboarding | Not started |
| Team and permissions screens | Not started |
| Brand switcher | Not started (schema only) |
| Arabic/English UI toggle | Dictionaries done; toggle not wired |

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
| Command Center UI | Not started |

## Marketing

| Item | State |
| --- | --- |
| Content items, destinations, publishing results schema | Done |
| Content Studio API and UI | Not started |
| Content calendar | Not started |
| Media library and storage adapter | Not started |
| Social account OAuth adapters | Not started |
| Publishing engine with per-destination outcomes | Not started |
| Ads manager | Not started |

## Sales and conversations

| Item | State |
| --- | --- |
| Products and variants | Done (schema + repository) |
| Inventory with atomic reservation | Done, Tested |
| Orders priced server-side with snapshots | Done, Tested |
| Customers, deals, conversations, messages | Schema only |
| Unified inbox | Not started |
| WhatsApp sending path | Not started |

## Platform

| Item | State |
| --- | --- |
| Stripe billing and entitlements | Not started |
| Resend transactional email | Not started |
| Sentry | Not started |
| Playwright end-to-end suite | Not started |
| Landing page | Not started |
| Vercel and Supabase setup guides | Not started |

## Test inventory

- `tests/money.test.ts` — integer-cent arithmetic, discount cap, tax ordering
- `tests/authz.test.ts` — role/action matrix
- `tests/tenancy.test.ts` — cross-workspace reads return nothing
- `tests/inventory.test.ts` — oversell refusal, concurrency, movement log
- `tests/orders.test.ts` — database pricing, totals, stock reservation, cross-tenant rejection
- `tests/ai-command.test.ts` — plan/approve/execute separation, permissions, single run
