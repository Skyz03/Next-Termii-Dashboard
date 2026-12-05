# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

`Termi Officer Dashboard MVP — Claude Code Brief.pdf` is the source of truth for scope. Work happens in the four phases below. **Phases 1–4 are built; only the Vercel deploy is left.** The user switched the LLM from the brief's Anthropic Claude to **Google Gemini**, and uses Supabase's new key format.

## Commands

```bash
npm run dev         # dev server on :3000
npm run build       # production build (also lints and typechecks)
npm run lint        # eslint
npm run typecheck   # tsc --noEmit
npm run db:seed     # wipe and reseed Supabase (doubles as the demo reset); reads .env.local
```

There's no test runner. Database setup: run `supabase/migrations/0001_init.sql` in the Supabase SQL editor, copy `.env.example` to `.env.local`, then `npm run db:seed`. Without env vars, pages render a `SetupNotice` instead of crashing.

## Conventions and gotchas

- **shadcn/ui** uses the `base-nova` style (Base UI primitives, not Radix), so pass links with `render={<Link …/>}`, not `asChild`. A `Button` rendered as a link also needs `nativeButton={false}`, or Base UI logs a console error. `components.json` aliases point at `src/core/ui` and `src/core/lib/utils`. The shadcn CLI currently writes a broken `import { cn } from "cn"` into new components: after `npx shadcn add …`, rewrite it to `@/core/lib/utils`.
- **Supabase clients:** `core/lib/supabase/server.ts` uses the secret key (`SUPABASE_SECRET_KEY`, falling back to the legacy `SUPABASE_SERVICE_ROLE_KEY`). It's guarded by `server-only`, bypasses RLS and handles all writes. `browser.ts` is a publishable-key singleton that only reads (RLS allows public `select`), which is what Realtime needs. The demo has no auth.
- **AI:** AI SDK v7. Use `generateText({ output: Output.object({ schema }) })` and read `result.output`, not `generateObject`. The provider and model are chosen only in `core/lib/ai.ts` (Gemini, default `gemini-3.5-flash-lite`, override with `GEMINI_MODEL`). `gemini-2.5-flash` is closed to new API keys.
- **Triage layering:** `features/triage/triage.ts` (`runTriage`) holds the logic: prompt, Zod rule check, one retry with feedback, then a repair that forces `needs_review`. It imports nothing server-only, so a script can run it with `npx tsx --env-file=.env.local --tsconfig tsconfig.json <script>`. `actions.ts` (`"use server"`) wraps it as `triageRequest` and holds `submitSimulatedSms`. `features/requests/ingest.ts` (`ingestInboundSms`) is the single inbound pipeline used by both `/simulate` and `/api/inbound` (POST `{ phone, text }`). `retriageStoredRequest` re-runs triage for requests still `new`.
- **After screen:** the region comes from `?region=<id>` (defaults to the first region by name). `features/requests/queue.ts` holds pure helpers (`compareQueue`: urgency, then oldest first, with untriaged ranked as high; `isOpen` = `new`/`ai_drafted`) shared by the server and client. Reuse them when merging Realtime rows in Phase 4. `RequestQueue` is the client component Realtime should hook into. `approveAndSend` (in `features/requests/actions.ts`) sets `sent` directly. SMS delivery is simulated and logged, and the approver is the region's officer, since there's no auth. Stats are computed in `features/metrics/stats.ts` from every request in the region.
- **Realtime:** `RequestQueue` subscribes to `postgres_changes` on `requests` (filtered by `region_id`) with the publishable key. It merges rows into local state right away, then debounces `router.refresh()` so the server-rendered stats, map and chart catch up. A fresh server render clears the merged rows. Supabase can drop events in the first second or two after a subscribe, so an UPDATE for an unseen id also counts as a new arrival. The queue's filter chips (All, High urgency, Needs review, categories) are client-only state, and live arrivals bypass the filter so the demo's Realtime moment is never hidden. `SentReplies` (the "Recently sent" card) is server-rendered from `recentlySent()` in `queue.ts` and refreshes through the same `router.refresh()`. Toasts use `sonner`: `<Toaster>` sits in the root layout, and `ApproveButton` fires the "Simulated SMS sent" toast.
- **Map and chart** (`features/metrics`) cover the whole programme (`getProgrammeRequests`), while the queue and stats are per region. `RegionMap` is Leaflet, loaded only through `next/dynamic({ ssr: false })` in `RegionMapCard`. It uses OSM tiles, because CARTO basemaps now need an API key. Category colours are CSS tokens (`--cat-*` in `globals.css`, light and dark): dataviz reference slots 1–4 in fixed order, validated. Light-mode contrast is below 3:1 for two slots, so keep the chart's "Show as table" view.
- **Fonts:** the Geist variable classes go on `<html>`, not `<body>`, because `globals.css` applies `font-sans` on `html`.
- **Demo chrome:** `core/ui/demo-nav.tsx` (the Before/After toggle and Simulate link, in the root layout), `core/ui/before-after-toggle.tsx` (landing), `core/ui/next-steps.tsx` (the out-of-scope and roadmap panel).
- To call server actions from a tsx script, add `--conditions=react-server` (so `server-only` resolves). `revalidatePath` throws outside Next, but the DB writes still happen.
- **DB types** in `core/lib/supabase/types.ts` are hand-written to mirror the migration. `Relationships` are empty, so embedded/joined selects aren't typed: query the tables separately and join in TS. Keep the file in sync when the schema changes.
- **Domain enums and limits** (categories, urgencies, statuses, languages, `REVIEW_THRESHOLD`, `SMS_MAX_CHARS`) live in `core/lib/domain.ts`. Build the Zod schema from them.
- `supabase/seed.ts` runs under `tsx`, outside Next.js. It must not import `server-only` modules, and it uses relative imports.
- Server-rendered pages that read Supabase use `export const dynamic = "force-dynamic"`.

## Goal

A demo web app for **Termi**, an agriculture client in Africa. It compares a plain legacy SMS campaign screen ("before") with an AI-assisted dashboard for regional awareness officers ("after"). Farmers receive seasonal awareness SMS and reply with support requests (pests, seeds, advice). Each request needs to reach the right regional officer or NGO. All data is fake. The demo has to run end to end in **3 minutes**, so favour demo reliability over production concerns.

## Tech stack

- Next.js 15 (App Router), TypeScript in strict mode
- Tailwind CSS and shadcn/ui
- Supabase (Postgres plus Realtime)
- Vercel AI SDK with Google Gemini via `@ai-sdk/google` (the brief said Anthropic; the user switched). Keep the provider swappable by centralising model config in `src/core/lib/ai.ts`. Use Zod for structured output.
- Recharts (charts), React Leaflet (region map)
- Deployed to Vercel

Env vars (see `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, optional `GEMINI_MODEL`.

## Architecture

Feature-sliced layout under `src/`:

- `app/`: routes only. `/` is the landing page with a Before/After toggle, plus `/before`, `/after`, `/simulate` (fake incoming SMS form) and `api/inbound/route.ts` (webhook-style inbound endpoint).
- `features/<feature>/`: domain logic and components. `triage/` (`actions.ts` holds the `triageRequest` server action, `schema.ts` the Zod schema), `requests/components/` (RequestCard, RequestQueue, ApproveButton), `metrics/components/` (StatCards, ResponseTimeChart, RegionMap), `legacy/components/` (DeliveryStats, RawInbox).
- `core/`: shared code. `lib/supabase/` (separate server and browser clients), `lib/ai.ts`, `ui/`.
- `supabase/migrations/0001_init.sql` and `supabase/seed.ts`.

### Inbound request flow (the core of the demo)

Simulate form or `/api/inbound` → insert the `requests` row → `triageRequest(rawText, farmerContext)` → update the row with the AI fields and set status `ai_drafted` → Supabase Realtime pushes the row to the `/after` queue with no page refresh → the officer edits the draft and clicks Approve & Send → status `approved`/`sent`, with `approved_at`/`approved_by` set. No real SMS is ever sent.

### AI triage contract

Validate the output with Zod: `category` (pest|seed|advice|other), `urgency` (low|medium|high), detected `language`, `summary_en` (25 words or fewer, English), `draft_reply` (in the farmer's language, **under 160 chars**, so it fits in one SMS), `confidence` (0–1).

Rules:
- The model only drafts and never sends. A human approves every reply.
- Flag anything with `confidence < 0.6` as "needs review".
- Log every triage input and output to the console (this is part of the demo).

## Data model

- `regions`: id, name, lat, lng
- `officers`: id, name, region_id
- `farmers`: id, name, phone (fake), region_id, language
- `requests`: id, farmer_id, region_id, raw_text, language, category, urgency, summary_en, draft_reply, status (new|ai_drafted|approved|sent), created_at, approved_at, approved_by. The migration also adds `confidence` and `needs_review`, which aren't in the brief, to persist the review flag.
- `campaign_messages`: id, region_id, body, sent_count, delivered_count, failed_count, sent_at

Seed data: 4 regions, 4 officers, about 60 farmers, about 50 requests (some in Swahili, Hausa or French, with mixed urgency and status) and 10 campaign messages tied to a crop calendar.

## Screens

- **Before** (deliberately plain): total sent/delivered/failed counts and a flat table of raw replies. No sorting, tags or region filter. Don't "improve" it, because the contrast is the point.
- **After**: a region selector (each officer sees only their own area), a request queue sorted by urgency then waiting time, cards (farmer, original text, English summary, AI tags, editable draft reply, Approve & Send), stat cards (open requests, average response time, % resolved within 24h), a region map with demand markers, a chart of requests by category over the season, and live Realtime inserts.
- **Next steps panel**: list the out-of-scope items here instead of building them.

## Out of scope

Real SMS sending, multi-role auth, NGO and admin portals, production hardening.

## Build phases

1. Scaffold, Tailwind and shadcn, Supabase migration and seed, Before screen
2. Zod schema, `triageRequest` action, Simulate page, inbound route
3. After screen: queue, cards, approve flow, stats
4. Realtime, map, chart, Before/After toggle, polish, deploy to Vercel

**At the end of each phase, run lint and typecheck, then summarise what changed.**
