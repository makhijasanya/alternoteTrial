# Architecture

Status per item: **Settled** or **Proposed** (Claude's recommendation; the user is reviewing the whole architecture before accepting). Proposed items are the planning default; confirm before coding against them.

## System at a glance

```
 Mobile app (Expo, all roles) ─┐                        ┌─ Postgres (Supabase, Mumbai)
                               ├─ HTTPS /api/v1 ─▶ Backend API ─┼─ File storage (private, per boutique)
 Web dashboard (Next.js, Admin)┘        ▲            │           ├─ Redis (permission versions, rate limits, denylist)
                                        │            │           └─ Job queue (scheduled sends, retries)
               Realtime channel per boutique ◀───────┘
 Outside: SMS OTP (MSG91) · WhatsApp provider · Expo push · Razorpay subscriptions · Sentry
```

## Repos (Settled: B2)

| Repo | Holds |
|---|---|
| backend | API, database schema + migrations, jobs, integrations, PDF generation, OpenAPI spec |
| mobile — `makhijasanya/alternote_beta` | Expo app for every role (Expo Router), offline cache, push, i18n strings |
| web dashboard | Next.js admin-only dashboard (min 1280×800), same API |

**API contract (Proposed):** the backend publishes an OpenAPI spec each release; both apps generate their typed client from it, so a renamed field fails the app build, not the live app. Old app versions in the field are why this matters.

## Stack

| Layer | Choice | Status |
|---|---|---|
| Language | TypeScript everywhere | Settled (Q30) |
| Mobile | React Native + Expo (EAS builds, OTA updates) | Settled |
| Web dashboard | Next.js | Settled |
| Backend | Separate repo; shape (API server vs serverless) and host are the user's call | Settled: separate; Open: shape/host |
| Database | Supabase Postgres, Mumbai region | Proposed (R7) |
| Cache/queue | Redis + a job queue (e.g. Upstash Redis + QStash) | Proposed (R6) |
| Errors | Sentry on app, web, backend | Proposed (R10) |

## Tenancy and identity (Settled)

- Tenant = boutique (`businesses`). **Users live inside one tenant**; `users` is unique on `(business_id, phone)`. The same number in two boutiques is two users.
- Login lookup by phone across tenants returns only that number's boutiques (name + city), never others.
- Owners may also use Google sign-in (maps the Google email to their owner user).
- Every query is scoped by the `business_id` from the token, never from the request.
- **Proposed (R2):** Postgres row-level security keyed on the token's `business_id` as a second lock; the same token scopes realtime.

## Login and sessions

Settled: number + password; admin-set temporary password; first sign-in OTP → own password + PIN; forgot password via OTP; 5 wrong passwords → 10-min lock; no profile picker; daily PIN or biometric; full password after logout / 30 days / new phone.

**Proposed (R3):**
- Access token 15 min; refresh token 30 days, rotating, stored hashed, bound to the device.
- PIN/biometric unlocks the device's refresh; the PIN is checked server-side; 5 wrong PINs → full password.
- Permission changes: a per-user permission version in Redis, checked each request; stale → forced refresh (meets "within 60 s").
- Logout/removal revokes the refresh token and denylists the access token.
- Storage: Expo SecureStore on mobile; httpOnly cookie on web.

## Permissions (Settled)

- Keys: `clients.view/add/edit/delete`, `orders.view/create/edit/approve`, `measurements.view/edit`, `billing.view/create/send/record_payment/merge`, `settings.business/staff/roles/templates`. Analytics and finance are Admin-only, never grantable (403).
- Each role also has a **stage mode** and **cancel mode**: direct / request approval / none.
- **Approver** = anyone whose role has `orders.approve` (Admin always). Routing by count of non-admin approvers: 0 → Admin; 1 → auto-assigned to every order; 2+ → each order names its approver (banner if missing).
- Without `billing.view`, money UI is absent from the DOM; the API returns 403.
- Tailor-type roles see only orders they're assigned on (order or part level), first names only (boutique toggle), measurements only for their parts.

## Data model (Settled shape; columns indicative)

| Table | Key fields |
|---|---|
| businesses | id, name, code (unique handle), city, phone, email, logo, gstin (nullable), gst_rate, upi_id, address, unit (in/cm), wa_lang, wa_mode (own/alternote/prefill), reminder settings, plan, trial_ends_at, tailor_names_visible |
| users | id, business_id, name, phone, password_hash, temp_password_hash, pin_hash, role_id, lang, google_email (owners), is_active, locked_until |
| roles / role_permissions | name (unique per boutique, case-insensitive), color, stage_mode, cancel_mode / permission key, granted_by |
| clients | name, phone (warn on duplicate), email, tags[], notes, birthday, anniversary, wa_lang, body (json field→value), body_updated_by/at, deleted_at |
| fields / templates | label, unit, kind (body/garment), zone / name, field_ids[] |
| invoices | invoice_number INV-YYYY-NNNN, client_id, gst_on, gst_rate, extras[], discounts[], merged_into, created_by/at |
| orders | group_no + suffix → ORD-YYYY-NNNN-S, invoice_id, client_id, title, brief, refs[], tags[], due, fit (nullable), stage 0–5, approver_id, status (active/cancelled), cancel {reason, charge, by, at}, version |
| order_parts | order_id, template_id, name, values (json), done, tailor_ids[] |
| alterations | ALT-YYYY-NNNN, made_here, instructions, changes [{field, current, target}], invoice_id (manual) |
| payments | invoice_id, order_id, kind (advance/payment/full/refund/reversal), method, amount, created_by/at — **append-only** |
| approvals | order_id, kind (stage/cancel), from/to stage, requested_by, approver_id, status, note |
| chats / messages | ref (`dm:…`, `group:…`, `order:<id>`), members / kind (text/photo/doc/voice/order card/system) |
| audit_log | actor, action, entity, before/after, at — append-only (Proposed R10) |
| counters | business_id, kind (ORD/INV/ALT), year, next — row-locked |
| wa_templates | business_id, key, lang, text, provider_status |

## API conventions

- REST under `/api/v1/…` (Proposed R1; versioned so old app versions keep working).
- Error shape `{ error, code }`; 401 unauthenticated, 403 not allowed (before revealing existence), 404, 409 conflict (version clash, role in use), 410 OTP expired, 422 business rule.

## Concurrency (Settled Q32)

Version column on mutable rows; a write with a stale version → 409 with the current row; the app refreshes and shows "X changed this at HH:MM (what)". Row lock before write. Stage move = "from S to T", rejected if not at S. Money append-only; corrections are reversing entries. Numbers from row-locked counters.

## Live updates and offline (Proposed R4, R5)

Per-boutique realtime channel invalidates cached queries on every app; chat rides it. The app persists the last-seen orders, bills and chats on the device for offline viewing (TanStack Query + MMKV); writes need a connection.

## Scheduled work (Proposed R6)

A job queue fires: payment reminders (configurable timings), 48 h delivery alerts, fitting reminders, WhatsApp sends, push. Retries on failure; a changed date cancels and reschedules. Daily 00:01 IST overdue sweep.

## Integrations

| Service | Use | Status |
|---|---|---|
| MSG91 | OTP SMS | Settled (ADR) |
| WhatsApp | Per-boutique mode: own number via provider (default, Studio+), AlterNote number, or prefilled link; per-language templates approved by Meta | Settled (A8) |
| UPI deep link + QR | `upi://pay?pa=…&am=…&tn=INV…`; no auto-confirmation | Settled (Q15) |
| Expo push | Alerts | Settled |
| Razorpay Subscriptions | Boutiques paying AlterNote | Proposed (R11) |
| Shiprocket | Shipping (Studio+) | Settled (plans) |
| Invoice PDF | Server-side, Devanagari font, shared by link | Proposed |

## Languages (Settled Q56)

String keys + ICU MessageFormat in every app from the first screen; English fallback; strings updatable over the air; glossary of trade words; user content never translated; Indian number/date formatting (₹1,25,000).

## Environments and quality (Proposed R8, R9, R10)

Local / staging / production; preview builds per change; EAS preview + production channels. Tests: unit tests on rules (money, stages, permissions); an API test per route that uses another boutique's token and must fail; end-to-end on mobile (Maestro) and web (Playwright); all in CI. Sentry + append-only audit log for money, permission, stage and cancel events.

## Hosting (Open)

Requirements: Mumbai region, managed Postgres, a process that can run scheduled jobs and hold realtime connections (or managed equivalents). Options and costs go in the costing doc.

## Changes from ADR v1.0

| Area | ADR v1.0 | Now |
|---|---|---|
| Login | Boutique username + password → profile picker → PIN | Own number + password per user inside a boutique; PIN/biometric daily |
| Repos | Mobile repo + web/API repo | Backend, mobile, web dashboard repos |
| Backend | Next.js API routes on Vercel | Separate backend; shape and host open |
| Roles | Admin, Help, Tailor + custom | + Manager/approver; stage and cancel modes; approver routing |
| Orders | One order, one template, one invoice | Invoice → sibling orders → parts with tailors; 6 stages incl. Fitting approved |
| Design tokens | Crimson/Navy, DM Sans | Wine & Ivory, Gloock + Hanken Grotesk + IBM Plex Mono (see `design.md`) |
