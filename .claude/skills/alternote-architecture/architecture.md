# Architecture

Status per item: **Settled** or **Proposed** (Claude's recommendation; the user is reviewing the whole architecture before accepting). Proposed items are the planning default; confirm before coding against them.

## System at a glance

```
 Mobile app (Expo, all roles) ─┐                        ┌─ Postgres (Supabase, Mumbai)
                               ├─ HTTPS /api/v1 ─▶ Backend API ─┼─ File storage (private, per boutique)
 Web dashboard (Next.js, Admin)┘        ▲            │           ├─ Outbox + worker (scheduled sends, retries)
                                        │            │           └─ File storage: AWS S3, Mumbai
               Realtime channel per boutique ◀───────┘
 Outside: SMS OTP (MSG91) · WhatsApp provider · Expo push · Razorpay subscriptions · Sentry
```

## Repos (Settled: B2)

| Repo | Holds |
|---|---|
| backend — `makhijasanya/alternote_backend` | API, database schema + migrations, jobs, integrations, PDF generation, OpenAPI spec |
| mobile — `makhijasanya/alternote_beta` | Expo app for every role (Expo Router), offline cache, push, i18n strings |
| web dashboard — `alternote_web` (local until the repo exists) | Next.js admin-only dashboard (min 1280×800), same API through its own cookie-session route (B20) |

**API contract (Settled, B6):** the backend publishes an OpenAPI spec each release; both apps generate their typed client from it, so a renamed field fails the app build, not the live app. Old app versions in the field are why this matters.

## Stack

| Layer | Choice | Status |
|---|---|---|
| Language | TypeScript everywhere | Settled (Q30) |
| Mobile | React Native + Expo (EAS builds, OTA updates) | Settled |
| Web dashboard | Next.js | Settled |
| Backend | Separate repo; Hono + Drizzle on Vercel functions, Mumbai region; MVC + services | Settled (B3) |
| Database | Supabase Postgres, Mumbai region; Supabase for live updates; local Postgres 16 while building | Settled (B4) |
| Files | AWS S3, Mumbai; private, server-signed uploads, short-lived links | Settled (B5) |
| Scheduled work | Outbox table + worker; Supabase's scheduler starts it every minute; no Redis yet | Outbox Settled (D4); scheduler Proposed |
| Errors | Sentry on app, web, backend; off until each DSN is set | Settled (B23) |

## Tenancy and identity (Settled)

```
users                 user_business_map                     businesses
(the person)          (the link)                            (the boutique)
Ramesh ───────────── Ramesh ↔ Silk Route  · Tailor · active ── Silk Route
  one phone,         Ramesh ↔ Meher Studio · Tailor · active ── Meher Studio
  one password,
  one PIN
```

- **People and boutiques are separate.** `users` is the person: one phone number (unique), one password, one PIN. `businesses` is the tenant (boutique). `user_business_map` links them and holds the role and status for that boutique. Ramesh stitching for two boutiques is one user with two links; he can be a Tailor at one and a Manager at the other.
- Inviting a number that already has a user only adds a link (no new password; the boutique appears at their next sign-in). A new number gets a user with a temporary password.
- An Admin manages only their own boutique's link to a person: invite, role, remove, lock/unlock. Name, phone and password belong to the person.
- Every boutique keeps at least one active Admin; the last active Admin can't be removed or demoted.
- **Removing someone is instant.** The link is archived, never deleted; that boutique's sessions for the person end at once through the live channel; every request re-checks that the link is still active. The person's account and their other boutiques are untouched. Their open work follows "Removing a member" in `business-rules.md`.
- No boutique ever sees another boutique's links. Owner signup on a number that already has a user adds the new boutique to that user.
- Owners may also use Google sign-in (A15).
- Every query is scoped by the boutique from the session, never from the request.
- **Accepted (R2):** Postgres row-level security as a second lock; the same session scopes realtime.
- **How the lock is set (B10):** the server connects as `alternote_app`, which owns nothing; every boutique table has FORCE row-level security. A transaction sets either `app.business_id` (one boutique, from the session) or `app.user_id` (one person's own links, boutiques and sessions, used only by sign-in and password reset). Migrations run as the owner.

## Login and sessions

Settled:
- Sign-in: number → password (one per person) → pick a boutique from only that person's active links (the last one used is remembered; "Switch boutique" in the app). No active link → "No boutique has added this number" (ask your boutique, or start one).
- First sign-in with a temporary password: OTP, then the person sets their own password and PIN.
- 5 wrong passwords → that number waits 10 minutes at that address, twice as long each time (B25); 200 in a day pause the number. The app asks for the PIN again after 5 minutes in the background. No profile picker; daily PIN or biometric; full password after logout, 30 days or a new phone.
- **Forgot password** is the person's own reset; admins can't reset it. OTP to their number: valid 5 minutes, single use, resend after 60 s, 5 wrong codes (counted across resends) block OTP for 30 minutes. Codes are capped per address, per number and per day (B25).
- **Dormant 15+ days:** a reset also needs each linked boutique's Admin to confirm, which guards against a recycled phone number. **Exception:** where the person is that boutique's only active Admin, the owner's Google sign-in replaces that confirmation, or AlterNote support if they have no Google sign-in.

**Accepted (R3, B7):**
- Access token 15 min; refresh token 30 days, rotating, stored hashed, bound to the device. The token before the newest works for 30 more seconds, for requests that refresh together (B25).
- PIN/biometric unlocks the device's refresh; the PIN is checked server-side; 5 wrong PINs → full password.
- Every request reads the session and the membership record (link status, role) from the database, so a role change applies on the next request and a removal at once. No cache and no token blocklist yet.
- Logout/removal ends the session on that record; the door check refuses it.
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
| users | id, name, phone (unique), password_hash, temp_password_hash, pin_hash, lang, google_email (owners), last_seen_at |
| user_business_map | user_id, business_id, role_id, status (active/locked/archived), invited_by, joined_at, accepted_at (first opened; until then the link holds nothing), archived_by/at; unique (user_id, business_id) |
| roles / role_permissions | name (unique per boutique, case-insensitive), color, stage_mode, cancel_mode / permission key, granted_by |
| clients | name, phone (warn on duplicate), email, tags[], notes, birthday, anniversary, wa_lang, body (json field→value), body_updated_by/at, deleted_at |
| fields / templates | label, unit, kind (body/garment), zone / name, field_ids[] |
| invoices | invoice_number INV-YYYY-NNNN, client_id, gst_on, gst_rate, extras[], discounts[], merged_into, created_by/at |
| orders | group_no + suffix → ORD-YYYY-NNNN-S, invoice_id, client_id, title, brief, reference_images[], tags[], delivery_date, fitting_date (nullable), stage (received / in_progress / for_fitting / fitting_approved / completed / delivered), approver_id, status (active/cancelled), cancel {reason, charge, by, at}, version |
| order_parts | order_id, template_id, name, values (json), done |
| order_part_tailors | order_part_id, member_id (→ `user_business_map`); a join table, so a removed member's open parts can be found and reassigned (Proposed) |
| alterations | ALT-YYYY-NNNN, made_by_boutique, instructions, changes [{field, current, target}], invoice_id (manual) |
| payments | invoice_id, order_id, kind (advance/payment/full/refund/reversal), method, amount, created_by/at — **append-only** |
| approvals | order_id, kind (stage/cancel), from/to stage, requested_by, approver_id, status, note |
| chats / messages | kind (dm/group/order), order_id (nullable), members / kind (text/photo/doc/voice/order card/system) |
| audit_log | actor, action, entity, before/after, at — append-only (Proposed R10) |
| limits | key, count, ends_at, blocked_until — tries per address, number or day (B25) |
| requests | business_id, id (from the app), result — a booking or payment sent again gets its first answer (B25) |
| counters | business_id, kind (ORD/INV/ALT), year, next — row-locked |
| message_templates | business_id, channel, key, lang, text, provider_status |
| outbox | business_id, event, payload, send_at, status — written in the same transaction as the change |

Names changed from the first draft (Proposed): `due` → `delivery_date`, `fit` → `fitting_date`, `refs` → `reference_images`, numbered stages → named stages, `tailor_ids[]` → `order_part_tailors`, `wa_templates` → `message_templates`, `made_here` → `made_by_boutique`, `chats.ref` strings → `kind` + `order_id`.

## Where the rules live

Each business rule has one home in the backend, so the two apps and every route agree.

```
app ──▶ door check ──▶ Controller ──▶ Service ──▶ Model ──▶ Postgres
                         (thin)       (rules)     (rows)
         ◀────────── View: the response data, with allowed actions
Service ──▶ outbox row (same transaction) ──▶ worker ──▶ push · WhatsApp
```

- **Door check (Settled).** One step before every route: token valid → the person's `user_business_map` link is active (read from the database on every request; a cache can come later if load needs it) → role current → the boutique is set for the request. This is the common pattern for shared-database multi-tenant apps (AWS and Supabase guidance). Details: the boutique is set at the start of each transaction, because pooled connections could carry the last one; every table uses `FORCE ROW LEVEL SECURITY`; a record from another boutique answers 404, not 403.
- **MVC + services (Settled).** Controllers read the request, call one service and return the view. Services hold the rules: **Order stage** (moves, approvals, fitting, cancel), **Bill** (payments, refunds, GST, merge, preview), **Order team** (tailors, approver, who is alerted, removal), **Notifications** (run by the worker), **Measurements** (only if booking and editing repeat the logic). Models only load and save rows.
- **Allowed actions (Settled).** The apps never get permission keys. The server sends a defined catalog as a parent slug with an array of child slugs, only the allowed ones:
  ```json
  {
    "clients":   ["view", "add", "edit", "delete", "erase"],
    "orders":    ["view", "book", "edit", "assign_tailor", "mark_part_done", "move_forward", "request_move",
                  "move_back", "reopen", "fitting_approved", "fitting_needs_changes", "cancel", "request_cancel",
                  "approve_request", "reject_request", "open_chat"],
    "bills":     ["view", "create", "record_payment", "mark_paid", "refund", "add_discount", "add_extra", "switch_gst",
                  "add_earlier_order", "send_reminder", "share"],
    "analytics": ["view"],
    "settings":  ["team", "roles", "templates", "boutique"],
    "measurements": ["view", "edit"]
  }
  ```
  At sign-in the role's list decides which tabs and screens exist (a missing parent means the tab is absent); it is sent again when the role changes. Each order and bill carries `actions` in the same shape, cut down to what applies to it now. Money changes have a preview call that runs the real maths without saving. The server re-checks every action.
- **Outbox + worker (Settled).** Each change saves an event row in the same transaction; a worker sends push and WhatsApp from those rows, retries, and moves reminders when a date changes. WhatsApp sits behind one seam with three adapters (own number, AlterNote number, prefilled link), since `wa_mode` differs per boutique.
- **No wrapper yet (Proposed).** MSG91, Razorpay, Shiprocket, the PDF renderer, the number counters and file storage each have one provider: call them directly; add a seam only when a second provider arrives. (`src/storage.ts` is where the backend calls S3; it is not a seam.)

## API conventions

- REST under `/api/v1/…` (Proposed R1; versioned so old app versions keep working).
- Error shape `{ error, code }` plus details where useful (`field`, `triesLeft`, `retryAfter`, `reason`, `boutique`); 401 unauthenticated, 403 not allowed (before revealing existence), 404, 409 conflict (version clash, role in use), 410 OTP expired or used, 422 business rule, 429 too many tries (password lock, SMS-code cooldown and block).

## Concurrency (Settled Q32)

Version column on mutable rows; a write with a stale version → 409 with the current row; the app refreshes and shows "X changed this at HH:MM (what)". Row lock before write. Stage move = "from S to T", rejected if not at S. Money append-only; corrections are reversing entries. Numbers from row-locked counters.

## Live updates and offline (Proposed R4, R5)

Per-boutique realtime channel invalidates cached queries on every app; chat rides it. Offline viewing (built in Milestone 8, B19): the app keeps what its screens loaded for 7 days (TanStack Query's persister on AsyncStorage; previews and searches left out), NetInfo drives the online state, every screen shows an offline banner and saves are refused. It opens offline with the PIN, checked against a salted hash kept at the last online unlock. If a boutique's saved copy nears AsyncStorage's 2 MB row limit on Android, move it to MMKV or SQLite.

## Scheduled work (Proposed R6)

A job queue fires: payment reminders (configurable timings), 48 h delivery alerts, fitting reminders, WhatsApp sends, push. Retries on failure; a changed date cancels and reschedules. Daily 00:01 IST overdue sweep.

## Integrations

| Service | Use | Status |
|---|---|---|
| MSG91 | OTP SMS, through a Flow with the DLT-approved template | Settled (ADR); built (B23) |
| WhatsApp | Meta Cloud API. Per-boutique mode: AlterNote's number (default for now), the boutique's own number (after Meta's Tech Provider review), or prefilled link; per-language templates approved by Meta | Settled (A8, B24) |
| UPI deep link + QR | `upi://pay?pa=…&am=…&tn=INV…`; no auto-confirmation | Settled (Q15) |
| Expo push | Alerts (Android through a free Firebase FCM key) | Settled; built (B23) |
| Razorpay Subscriptions | Boutiques paying AlterNote | Out for now (B24) |
| Shiprocket | Shipping (Studio+) | Settled (plans) |
| Invoice PDF | Server-side, Devanagari font, shared by link | Proposed |

## Languages (Settled Q56)

String keys + ICU MessageFormat in every app from the first screen; English fallback; strings updatable over the air; glossary of trade words; user content never translated; Indian number/date formatting (₹1,25,000).

## Environments and quality (Proposed R8, R9, R10)

Local / staging / production; preview builds per change; EAS preview + production channels. Tests: unit tests on rules (money, stages, permissions); an API test per route that uses another boutique's token and must fail; end-to-end on mobile (Maestro) and web (Playwright); all in CI. Sentry + append-only audit log for money, permission, stage and cancel events.

## Hosting (Settled: B3–B5)

Vercel functions for the API, Supabase for Postgres and live updates, AWS S3 for files, all in Mumbai. Accounts and plans go in the costing doc; the user creates them when a milestone needs them.

## Build plan

Each milestone ends tested, pushed, and with a preview link. A doc or account listed under "needs" is done before that milestone starts.

| # | Milestone | Needs first |
|---|---|---|
| 0 | Foundations: both repos, CI, local database, health check, theme, API contract | — |
| 1 | Sign-in and teams: boutiques, `user_business_map`, sign-in, OTP, PIN, invite, roles, instant removal, door check | — |
| 2 | Register and measurements: clients A–Z, body measurements, templates, logo and photo uploads | AWS S3 bucket; security doc; first test server (Vercel, Supabase, MSG91) |
| 3 | Orders: booking sets, parts with tailors, stages, approvals, fitting, move back/reopen, removal of a member's open work | UI/UX design doc |
| 4 | Bills: invoices, GST switch, payments, refunds, cancel charges, merge, UPI link + QR, PDF | — |
| 5 | Messages: chats, order chat, live updates | — |
| 6 | Alerts and reminders: outbox worker, scheduler, push, WhatsApp, payment reminders, overdue sweep | WhatsApp provider; Expo account |
| 7 | Plans and trial: plan limits, trial states, Razorpay subscriptions | costing doc; Razorpay |
| 8 | Hindi everywhere and offline viewing | Hindi checked by 2–3 boutique staff |
| 9 | Web dashboard (admin) | web repo |
| 10 | Pilot launch | DevOps doc; store accounts |

## Changes from ADR v1.0

| Area | ADR v1.0 | Now |
|---|---|---|
| Login | Boutique username + password → profile picker → PIN | Own number + password per person, linked to boutiques through `user_business_map`; pick a boutique after the password; PIN/biometric daily |
| Repos | Mobile repo + web/API repo | Backend, mobile, web dashboard repos |
| Backend | Next.js API routes on Vercel | Separate backend; shape and host open |
| Roles | Admin, Help, Tailor + custom | + Manager/approver; stage and cancel modes; approver routing |
| Orders | One order, one template, one invoice | Invoice → sibling orders → parts with tailors; 6 stages incl. Fitting approved |
| Design tokens | Crimson/Navy, DM Sans | Wine & Ivory, Gloock + Hanken Grotesk + IBM Plex Mono (see `design.md`) |
