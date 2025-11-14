<!-- eea3738e-08d7-4b76-b2b1-5a898e354c1e 753908fa-349a-40c8-bf25-bd5763e9b52c -->
# SAM Bid Alerts - Multi-Tenant SaaS Platform

## 1. Project Initialization & Dependencies

Initialize Next.js 15 with TypeScript and core dependencies:

- Create Next.js 15 app with App Router, TypeScript, Tailwind, `src/` directory
- Install: `@clerk/nextjs`, `drizzle-orm`, `drizzle-kit`, `@neondatabase/serverless`, `resend`, `@react-email/components`, `zod`, `@hookform/resolvers`, `date-fns`
- Initialize shadcn/ui with components: button, form, input, label, select, card, table, badge, separator, tabs, toast, dropdown-menu, dialog
- Create `.env.example` with: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`, `SAM_API_KEY`, `RESEND_API_KEY`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`

## 2. Multi-Tenant Database Schema (Drizzle)

Create `src/db/schema.ts` with 9 tables for full multi-tenant architecture:

**Core identity:**

- `users`: id (uuid pk), clerk_user_id (unique), email, created_at, updated_at
- `organizations`: id (uuid pk), name, slug (unique), created_at, updated_at
- `organization_members`: id (uuid pk), organization_id (fk), user_id (fk), role (enum: owner/admin/member), created_at, updated_at
- `subscriptions`: id (uuid pk), organization_id (fk), plan (enum: free/starter/pro/enterprise), status (enum: trialing/active/past_due/canceled), current_period_start, current_period_end, max_watchlists (int), max_daily_alerts (int), created_at, updated_at

**Core business logic:**

- `watchlists`: id (uuid pk), organization_id (fk), user_id (fk, created_by), name, keywords, states (text[]), naics_codes (text[]), procurement_types (text[]), set_aside_codes (text[]), org_names (text[]), notification_frequency (enum: immediate/daily/weekly), last_checked_at, is_active, created_at, updated_at
- `opportunities`: notice_id (text pk), title, solicitation_number, posted_date (date), type, base_type, naics_code, classification_code, set_aside, active (boolean), department, subtier, office, place_city, place_state, place_zip, ui_link, description_url, raw (jsonb), first_seen_at, last_seen_at

**Notifications & tracking:**

- `user_opportunity_notifications`: id (uuid pk), organization_id (fk), user_id (fk), watchlist_id (fk), notice_id (fk), first_notified_at, last_notified_at, last_email_id (uuid, fk to email_logs), status (enum: sent/bounced/failed)
- `email_logs`: id (uuid pk), organization_id (fk), user_id (fk), watchlist_id (fk nullable), notice_id (fk nullable), resend_message_id, subject, to_email, status (enum: queued/sent/bounced/failed), error_message (nullable), created_at
- `usage_events`: id (uuid pk), organization_id (fk), user_id (fk), event_type (enum: email_sent/opportunity_matched/watchlist_created), metadata (jsonb), occurred_at

Create `src/db/index.ts` with Neon connection, Drizzle client export, and `getOrCreateUserAndOrg(clerkUserId)` helper that upserts user, creates default org if needed, and returns `{ user, organization, subscription }`

## 3. SAM.gov API Client

Create `src/lib/sam.ts` with comprehensive SAM integration:

- TypeScript interfaces for SAM API response fields (SamOpportunity, SamResponse, etc.)
- `formatSamDate(date: Date): string` using `date-fns` to return MM/dd/yyyy format
- `fetchSamOpportunities(fromDate: Date, toDate: Date, extraParams?: Record<string,string>)` - server-side only, uses SAM_API_KEY env, handles pagination (limit=1000, offset loop), returns only `active === "Yes"` records
- `buildWatchlistSqlFilter(watchlist)` - returns Drizzle where-clause for matching opportunities in Postgres (keywords, states, NAICS, org_names, set_aside)
- `buildSamPreviewParams(watchlist, fromDate, toDate)` - builds query params for direct SAM API preview queries

## 4. Auth & Multi-Tenant Helpers

Create `src/lib/auth-helpers.ts`:

- `getOrCreateUserAndOrg()` function that:
- Gets current Clerk user
- Upserts into `users` table
- Checks `organization_members` for existing org membership
- If no org exists, creates default `organization` with slug, creates `organization_member` with role=owner, creates default `subscription` (free plan)
- Always returns `{ user, organization, subscription }`

Setup Clerk:

- Wrap `app/layout.tsx` with `<ClerkProvider>`
- Create `middleware.ts` using `clerkMiddleware` to protect `/app(.*)` and `/api/(?!public/).*`
- Create auth pages: `app/(auth)/sign-in/[[...sign-in]]/page.tsx` and `app/(auth)/sign-up/[[...sign-up]]/page.tsx`

## 5. API Routes - Watchlists CRUD

Create shared Zod schemas in `src/lib/validators.ts` for watchlist payloads

**`app/api/watchlists/route.ts`:**

- `GET`: list watchlists for current organization (with count of matched opportunities in last 7 days)
- `POST`: create watchlist with Zod validation, enforce `max_watchlists` from subscription, insert `usage_events` row (type=watchlist_created)

**`app/api/watchlists/[id]/route.ts`:**

- `GET`: fetch single watchlist (verify organization ownership)
- `PUT`: update watchlist fields
- `DELETE`: soft delete (set `is_active = false`)

**`app/api/watchlists/[id]/preview/route.ts`:**

- `GET`: run live SAM preview for last 7 days using `buildSamPreviewParams`, do NOT store in DB, return opportunities array directly

All routes use `getOrCreateUserAndOrg()` for auth and org context

## 6. Cron Jobs - Two-Stage Architecture

### 6.1 Global SAM Ingest Job

**`app/api/cron/sam-ingest/route.ts`:**

- Check `Authorization: Bearer ${CRON_SECRET}` header
- Compute `fromDate` / `toDate` (last 24 hours)
- Call `fetchSamOpportunities(fromDate, toDate)` with broad filters
- For each record:
- Upsert into `opportunities` by `notice_id`
- On insert: set `first_seen_at = now()`
- On update: set `last_seen_at = now()`
- Return JSON summary with ingested count

### 6.2 Match Watchlists & Send Notifications

**`app/api/cron/match-watchlists/route.ts`:**

- Check `Authorization: Bearer ${CRON_SECRET}` header
- Load all active watchlists where `last_checked_at` is stale based on `notification_frequency`:
- immediate: > 1 hour ago
- daily: > 24 hours ago
- weekly: > 7 days ago
- For each watchlist:
- Build Drizzle query using `buildWatchlistSqlFilter(watchlist)` on `opportunities` table
- Limit to opportunities with `posted_date >= last_checked_at` (or sensible default window if null)
- Exclude opportunities where `user_opportunity_notifications` already exists for this watchlist + notice
- Insert new `user_opportunity_notifications` rows
- Insert `usage_events` rows (type=opportunity_matched)
- Group pending notifications by `(organization, user, notification_frequency)`
- For each user group:
- If `immediate`: send one email per opportunity (or small batch)
- If `daily` or `weekly`: build digest email with all new matches
- Call `sendNotificationsForUser()` helper which:
- Sends via Resend
- Inserts into `email_logs` with status
- Updates `user_opportunity_notifications` (last_notified_at, status, last_email_id)
- Adds `usage_events` (type=email_sent)
- Update `watchlists.last_checked_at` for all processed watchlists
- Return JSON summary with counts (watchlists processed, emails sent, opportunities matched)

Create `vercel.json` to configure Vercel Crons (hourly for both ingest and matching)

## 7. Email Notifications with Resend

Create `src/lib/resend.ts`:

- Initialize Resend client with `RESEND_API_KEY`
- Export `sendDigestEmail(params)` helper
- Export `sendImmediateAlertEmail(params)` helper

**`src/components/emails/DigestEmail.tsx`:**

- React email component using `@react-email/components`
- Props: `userName`, `orgName`, `items` (array grouped by watchlist)
- Render greeting, and for each watchlist show table with columns: Title, Solicitation #, Posted Date, NAICS, Location, Link to SAM UI

**`src/components/emails/ImmediateAlertEmail.tsx`:**

- React email for single-opportunity immediate alerts
- Props: `userName`, `orgName`, `watchlistName`, `opportunity`

## 8. Frontend - Marketing & Auth

**`app/(marketing)/layout.tsx`:**

- Public layout with top nav, logo, "Sign in", "Get started" buttons

**`app/(marketing)/page.tsx`:**

- Hero section: headline about SAM.gov contract tracking, subheading about watchlists + alerts, CTA "Get started" → `/sign-up`
- Features section: custom filters, email digests, multi-tenant
- "Built for agencies" section
- Simple pricing teaser

## 9. Frontend - Authenticated Dashboard

**`app/app/layout.tsx`:**

- Protected layout using server component to fetch user + organization via `getOrCreateUserAndOrg()`
- Sidebar with nav: Dashboard, Watchlists, Organization, Account
- Top-right: `<UserButton />` from Clerk

**`app/app/page.tsx` - Dashboard:**

- Stats cards: total watchlists for org, opportunities matched in last 7 days, alerts sent this period (from `usage_events`)
- Table of recent opportunities matched across all watchlists

**`app/app/watchlists/page.tsx` - Watchlists List:**

- Table columns: name, filters summary (states, NAICS), notification_frequency, last_checked_at, # matches (last 7 days), actions (view, edit, preview, deactivate)
- "Create Watchlist" button

**`app/app/watchlists/new/page.tsx` - Create Watchlist:**

- Form using React Hook Form + Zod + shadcn UI
- Fields: name, keywords (comma-separated), states (multi-select), NAICS codes (chips/comma-separated), procurement_types (checkbox group), set_aside_codes (multi-select), org_names (textarea/chips), notification_frequency (radio: immediate/daily/weekly)
- Submit → `POST /api/watchlists`

**`app/app/watchlists/[id]/page.tsx` - Edit Watchlist:**

- Same form as "new" but pre-filled with existing data
- "Preview Results" button: calls `GET /api/watchlists/[id]/preview`, shows modal dialog (shadcn) with preview table

**`app/app/watchlists/[id]/results/page.tsx` - Watchlist Results:**

- Paginated table of matching opportunities from DB
- Columns: title, solicitation_number, posted_date, NAICS, location, link
- Filters: date range, NAICS, state
- Stub CSV export button for future

**`app/app/organization/page.tsx` - Organization Settings:**

- Show org name and slug
- Show subscription info (plan, status, limits: max_watchlists, max_daily_alerts)
- Optional: members list with roles

**`app/app/account/page.tsx` - Account Settings:**

- Show email, profile info
- Link to Clerk account portal if desired

## 10. Configuration & Deployment

Create `drizzle.config.ts` with Neon connection and schema import

Add `package.json` scripts:

- `"db:generate"`: `drizzle-kit generate`
- `"db:migrate"`: `drizzle-kit migrate`
- `"db:push"`: `drizzle-kit push`
- `"db:studio"`: `drizzle-kit studio`

Create `README.md` with:

- Setup instructions (clone, install, env vars, db migrations)
- Environment variables documentation (what each does, where to get keys)
- Vercel deployment steps (push to GitHub, import to Vercel, configure Cron endpoints in dashboard)
- SAM API key registration notes (link to SAM.gov API docs)

## Architecture Notes

- **Multi-tenancy**: All data scoped by `organization_id`, enforced at API layer
- **Two-stage cron**: Global ingest populates `opportunities` table once, then matching runs for all watchlists efficiently
- **Usage tracking**: `usage_events` and `email_logs` enable analytics and billing
- **Subscription limits**: Enforce `max_watchlists` and `max_daily_alerts` from `subscriptions` table
- **Server-side only**: All SAM API calls, DB queries, and sensitive logic in server components/route handlers
- **SAM API constraints**: MM/dd/yyyy dates, max 1-year range, pagination with limit=1000 + offset, filter `active === "Yes"`
- **Separation of concerns**: Use `src/lib/` for utilities, `src/features/` for domain logic, `src/db/` for schema

### To-dos

- [ ] Initialize Next.js 15 project with TypeScript, Tailwind, and install all dependencies (Clerk, Drizzle, Resend, shadcn/ui)
- [ ] Create Drizzle schema with users, watchlists, opportunities, and user_opportunity_notifications tables
- [ ] Build SAM.gov API client with TypeScript types, query builder, and pagination handler
- [ ] Set up Clerk authentication with middleware, layouts, and sign-in/sign-up pages
- [ ] Create watchlist CRUD API routes with Zod validation
- [ ] Implement sync-opportunities cron job with SAM API integration and new match detection
- [ ] Create Resend email digest templates with React Email components
- [ ] Build public landing page and authentication pages
- [ ] Create authenticated dashboard, watchlist management, and results pages
- [ ] Add configuration files (vercel.json for cron, drizzle.config.ts, .env.example, README)