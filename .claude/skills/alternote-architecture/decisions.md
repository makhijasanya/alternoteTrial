# Decisions

Newest first within each group. "Settled" = the user decided. Add new rows here in the same change that acts on them.

## Build and stack

| ID | Decision | When |
|---|---|---|
| B17 | Milestone 6 build details (Claude's calls, open to veto): the worker finds due outbox work through a read-only `worker` policy (`app.worker` on) and does each piece inside its boutique's transaction under a row lock, three tries 5 and 10 minutes apart; `POST /internal/outbox/run` with the worker secret is the scheduler's door (Supabase Cron every minute in production, documented only per B16; the dev server runs it itself). Times in India: the delivery alert at 10:00 two days before delivery, the fitting reminder at 10:00 the day before, payment reminders at 10:00 N days before and N and M days after the delivery date (one a day per bill), the overdue sweep at 00:01 (one alert per order per day; the prototype's 6-hourly repeat is left out), the unused-upload sweep at 03:00 (files nothing points to after a day). Sweeps are per boutique, started at signup. Alerts never go to the person who acted; an order's alerts reach its tailors, whoever decides its requests (its approver, or the Admins) and the Admins; switches for delivery, overdue, new orders and cancellations, approvals. Client messages: placed, in progress, for fitting, delivered, payment due, cancelled, in en and hi, reworded per boutique; staff can switch a message off on the sheet; an approved request tells the client. Prefilled-link mode opens wa.me on the phone, so only roles that see clients get the switch there; the order sheet previews the message for them. Left out: weekly summary, payment received (needs Razorpay), team alerts on WhatsApp, the final-invoice message (needs attachments), push registration until an Expo project exists. Shared components state their on/off, selected and busy states as `aria-*` props so web screen readers get them. | Dec 2026 |
| B16 | **Nothing that charges money** (the user's rule): everything runs locally or on stand-ins (local Postgres, the preview's stand-in server, uploads off, SMS, push and WhatsApp written to the log, plans recorded without charging). No paid service is signed up for, switched on or deployed to (AWS, Supabase, Vercel, MSG91, Expo EAS builds, a WhatsApp provider, Razorpay), and no real messages are sent. Milestone 10 becomes the DevOps doc, config and a setup script, with nothing deployed. Code reviews run in the main session, not as separate agents. Whether to keep GitHub Actions on the private repos (free monthly minutes) is the user's call. | Dec 2026 |
| B15 | Milestone 5 build details (Claude's calls, open to veto): messages look again by polling (every 5 s in a thread on screen, 30 s for lists and an open chat, and when the app comes back) until Supabase Realtime. The Workroom is made the first time anyone asks for it; one direct chat per pair; groups are named, of two or more people on the team (`GET /chats/people` lists them, without phone numbers). Chat files: JPEG, PNG or WebP photos, PDFs, and voice notes in AAC/MP4 up to 59 s (the length the phone reports), all up to 5 MB; links are signed as of the quarter hour so polls hand out the same link. An order's chat is for its tailors, its approver and roles that see all orders; it turns read only after Completed or a cancel, and then leaves the Messages list (still readable from the order). A chat is read up to the newest message the phone shows on screen; a new member's unread count starts when they joined. Order cards show the number, title and stage to everyone in the chat, and the client only to people who may open the order (as the prototype); order cards aren't offered inside an order's own chat. The dock gets a Messages tab when its count would leave the bar unbalanced. In-app voice calls are deferred. | Dec 2026 |
| B14 | Milestone 4 build details (Claude's calls, open to veto): GST is worked out per line, at the line's own rate (the bill's unless changed), and rounded once, to the paisa; extras are taxed at the bill's rate. Discounts come off the garments only: an order's off its own lines, then whole-bill ones off what is left, shared by amount; neither can be more than the lines it comes off, so a discount never eats a cancellation charge or another extra. A cancellation charge can't be removed or changed by hand. Booking's advance can be up to the bill's total, GST included. Merging moves the earlier bill's orders, lines, discounts and extras; its payments stay where they were recorded and count on the bill it went into, which leaves the earlier bill at ₹0. Payments carry no order link. No screen or route makes a reversal yet. Analytics is worked out on each request. The Admin's Workshop moves into a Studio tile, because Bills takes its place in the dock. The discount, extra, line-rate and remove sheets show the new total from the server before saving. A new `bills.create` action (from `billing.create`) gates hand-made alteration bills. Alerting the Admin when someone merges bills comes with alerts (M6). | Dec 2026 |
| B13 | Milestone 3 build details (Claude's calls, open to veto): until Bills (M4) exists every role gets a Workshop tab (Bench for roles without client access), which also balances the Admin's dock; it moves into a Studio tile when Bills takes its place. The account sheet holds language, switch boutique and sign out; changing name or PIN comes later. "Delivered recently" is the last 30 days (searching finds all). A booking's garments come from the boutique's sheets only (no sheet-less custom garment yet). Order rows carry their tailors' names, order parts say whether they are the viewer's own, and register rows carry the nearest delivery of the client's orders in work (the in-work dot; "By upcoming work" says when it's due). The orders list looks again every 30 seconds. Dates and numbers use the Indian locale (en-IN, hi-IN) in both languages. From the review: tags stay a list on the order (no `order_tags` table); order numbers appear once placed, not on review; the landing screen greets by name, with My orders as a tailor's tab title; the `payments` table and the invoice's GST fields arrive with M3 because the advance needs them; a request-mode role asks for Fitting approved; roles without money book without prices; orders record who changed them last, so a late save names them. | Dec 2026 |
| B12 | Milestone 2a build details (Claude's calls from the code review, open to veto): erasing a client's data is a catalog action, `clients.erase`, Admin only, and works after the client was deleted; a deleted role stays for removed members' history and frees its name, and only a role nobody on the team holds can be deleted; roles and measurements are saved with a version check like clients, sheets and the profile; a role can't be given stage or cancel moves stronger than the giver's own; body measurements are lengths (no choices); a stale save reloads the screen to the winner's version with a note that doesn't yet name who and when (orders add that in M3); onboarding after signup sits behind its own guard at the app's root, remembered on the phone only until the app closes. | Dec 2026 |
| B11 | **Build all** (Milestones 2–10 in one approved plan; the user adds AWS and other keys separately). Claude's calls, open to veto: stage stays per order (Q36), payout fields wait (Q38); the proposed renames are adopted; alterations share the `orders` table (`kind`, own ALT counter); measurements stored in inches, shown in cm when the boutique chooses; live updates poll until Supabase exists, then Realtime (R5); outbox + an internal worker route run by Supabase Cron (R6); append-only audit log (R10), Sentry later; bill PDF and UPI QR made on the phone, bill maths ported from `calc()` with its fixes; voice calls, Shiprocket and the WhatsApp auto-reply deferred; only detail responses carry `actions`, version checks for saves, row locks for counters and money; offline is read-only (R4); Razorpay when keys exist. The action catalog gains `measurements: [view, edit]`. Security doc: `docs/security.md`. | Dec 2026 |
| B10 | Milestone 1 build details: the server connects as `alternote_app` (owns nothing, can't bypass the boutique lock) and migrations run as the owner; sign-in reads a person's own links, boutiques and sessions through a person read rule (`app.user_id`), not a privileged function, so FORCE row-level security holds everywhere. One SMS-code pair for every purpose (`/auth/otp` + `/auth/otp/verify`: signup, setup, reset); the new password is set at `/auth/reset`. Wrong codes carry over to the next code (5 in total → 30-minute block). `PATCH /me` (language) and `POST /team/:id/confirm-reset` (an Admin confirms a dormant reset). A link can also be `locked` (lock/unlock). Owner signup sets the 4-digit PIN. Only the newest SMS code works, and a verified code is spent by the one step it unlocks. Only an Admin can make someone Admin or change an Admin. Before a session exists (picking a boutique, refresh, PIN), the boutique comes from the request or the refresh token and is proven by the person's own link or the session's secret. End-to-end tests run locally until the mobile CI can fetch the backend. | Dec 2026 |
| B9 | While building: fake SMS (the OTP is written to the server log; MSG91 before the first test server); Google sign-in after number sign-in works. Preview = a published web build of the app with a built-in stand-in server, plus end-to-end tests against the real local server. App styling: our own components with a typed theme from the tokens. GitHub Actions in both repos. | Dec 2026 |
| B8 | **Coding starts** with Milestones 0–1 (backend + mobile). Replaces Q31: each remaining doc (security, costing, DevOps, UI/UX) is written just before the milestone that needs it. | Dec 2026 |
| B7 | Sign-in internals: one membership record per person per boutique, read from the database on every request (no cache yet); no token blocklist: logout and removal end the session on that record and the door check refuses it. Replaces the per-user permission version and the denylist. | Dec 2026 |
| B6 | Accepted: R1 `/api/v1`, R2 row-level security, R3 15-min access token + device-bound 30-day refresh unlocked by PIN, R7 data in Mumbai, R8 local/test/live setups, R9 rule tests incl. another boutique's login failing on every route; the API contract (OpenAPI from the backend → generated client in the apps). | Dec 2026 |
| B5 | Files in **AWS S3, Mumbai**: private bucket, server-signed uploads, a folder per boutique, short-lived links; the phone shrinks photos before upload. Not Cloudinary (files would sit outside India). From Milestone 2. | Dec 2026 |
| B4 | **Supabase** (Mumbai) for the database and live updates; our own sign-in, not Supabase Auth. Local Postgres 16 while building; the Supabase project from the first test server. | Dec 2026 |
| B3 | Server on **Vercel functions** (Mumbai region), written with **Hono + Drizzle** (OpenAPI from the same route rules; migrations as SQL files). | Dec 2026 |
| B2 | One repo per app: **backend**, **mobile** (`makhijasanya/alternote_beta`), **web dashboard**. Not a monorepo. | Nov 2026 |
| B1 | Hosting/deploy target is the user's separate call. Docs stay host-neutral; options go in the costing doc. | Nov 2026 |
| A15 | Google sign-in for **owners only**; staff use number + password. | Nov 2026 |
| A8 | Automatic WhatsApp to clients is **configurable per boutique**; default = the boutique's own number (via a WhatsApp provider, Studio plan+). Other settings: one AlterNote number, or prefilled-only (opens WhatsApp with text ready). | Nov 2026 |
| Q30 | **React Native + Expo, TypeScript** for the app (Android + iPhone). Next.js for the admin web dashboard. Flutter and the CRED NeoPOP library were considered and dropped; NeoPOP's pressed-button feel may be borrowed for primary actions. | Nov 2026 |
| Q31 | (Replaced by B8.) Docs before code, then build. No code without an approved plan. Doc set: architecture design, flows, build plan, DevOps, security, costing, UI/UX design system. | Nov 2026 |
| Q32 | Concurrency: version check on save, row lock before write, stage moves check the current stage, payments append-only, DB counters for numbers, the loser's screen refreshes to the winning version with a note. | Nov 2026 |
| Q3 | Real backend from day one. | Oct 2026 |
| Q1 | Mobile app first; admin web dashboard after. | Oct 2026 |
| Q4 | Offline is view-only in v1. | Oct 2026 |

## Where the rules live

| ID | Decision | When |
|---|---|---|
| D1 | **Door check** before every route (token, active link, current role, boutique set per transaction) + Postgres row-level security as the backup lock; membership read from the database on every request (B7); another boutique's record → 404. | Nov 2026 |
| D2 | Backend is **MVC + a service layer**: thin controllers, rules in services (Order stage, Bill, Order team, Notifications), models only load and save. | Nov 2026 |
| D3 | Apps get **allowed actions, never permission keys**: one catalog of parent slugs with arrays of child slugs; the role's list at sign-in, each order and bill carries its own list; the server re-checks every action. | Nov 2026 |
| D4 | Alerts and WhatsApp go through an **outbox row saved with the change + a worker**. | Nov 2026 |

## Identity and login

| ID | Decision |
|---|---|
| Tenancy | People and boutiques are separate entities, linked by **`user_business_map`** (keep this name). `users` = the person (unique phone, one password, one PIN); `businesses` = the tenant; the link holds role and status (active/locked/archived), invited_by, joined_at. Replaces the earlier "users live inside one tenant" model. |
| Links | An Admin manages only their own boutique's link to a person; name, phone and password belong to the person. Inviting an existing number only adds a link. Every boutique keeps at least one active Admin. No boutique sees another boutique's links. |
| Revoke | Removing someone archives the link and is instant: that boutique's sessions end through the live channel and every request re-checks the link. The account and other boutiques are untouched. |
| Removed member's work | Their unfinished parts become **"Needs a tailor"** at the same stage, and the order's approver (or Admin) is alerted to reassign. Orders they approve fall back to Admin with a banner. Their waiting requests stay open, marked "Raised by a removed member". Chats and history stay, shown as "Name (removed)". |
| Reset | Forgot password by OTP: valid 5 min, single use, 60 s resend, 5 wrong codes (counted across resends) block OTP for 30 min. Dormant 15+ days → each linked boutique's Admin confirms. Sole-Admin exception: the owner's Google sign-in replaces that confirmation, else AlterNote support. |
| Q46/Q55 | Sign-in: number → password → pick from only that person's boutiques (last used remembered); none → "No boutique has added this number" (ask your boutique, or start one). |
| Q47 | Login = mobile + password. Admin sets a temporary password when adding staff; first sign-in confirms by OTP and the person sets their own password. Forgot password → OTP. 5 wrong → 10-minute lock. |
| Q48 | No profile picker. Daily open by PIN or fingerprint/face; full password after logout, 30 days, or a new phone. |
| Q50 | The boutique username becomes a unique **boutique code / handle** (invite links, future public page), not a login field. |
| Q51 | Staff and future customers are **separate** login systems. |
| Q52 | Removing a person archives only that boutique's link (see Revoke). |
| Q53 | Owner signs up with their own number + password (OTP), then creates the boutique. |
| Q21 | Each staff member has their own phone. |

## Orders, money, measurements

| ID | Decision |
|---|---|
| Q5 / Q37 | A tailor per **part**. A tailor sees the whole order (all parts, photos, who has each) but measurements only for their own parts. |
| Q6 | Optional fitting date with a reminder the day before. |
| Q7 / Q33 | Only Admin and approvers move an order back one stage, with a reason. Admin and approvers can reopen a Delivered order (reason; Admin alerted). |
| Q8 | Cancelling one sibling keeps the others on the bill; its lines become the cancellation charge. |
| Q9 | Cancellation alerts go to the order's tailors, approvers and Admin. |
| Q10 | An order's chat is open to its assigned tailors, its approver, Admin, and roles that see all orders. |
| Q11 / Q12 | A charge above the advance shows as owed. Partial refunds allowed. |
| Q13 | "Add earlier orders to a bill" is a role permission (`billing.merge`); Admin always has it; Admin is notified when others use it. No undo in v1. |
| Q41b | GST is the boutique's choice **per invoice**. On → "Tax invoice" with GSTIN; off → plain "Bill". Turning it on with no GSTIN prompts for one (saved to the profile). |
| Q14 | Default GST rate, changeable per line. Exact garment slabs need a CA before launch. |
| Q15 / Q40 | Collect via UPI deep link ("Pay now") + QR on bills and reminders. Staff tap **Mark payment received**; only `billing.record_payment` roles, every tap logged. |
| Q39 | Payment reminders: on For fitting, N days before delivery (default 1), N and M days after (defaults 3, 7). Each on/off and timing configurable by Admin; manual send always available. |
| Q22 | Payouts next phase. |
| Q16 | Measurement settings screens get redesigned in the UI/UX design doc. |
| Q17 | Inches by default; cm per boutique or per field. |
| Q18 | Measurement sync popup: **Update** is the primary button, "Only this order" secondary. |

## Plans, language, scope

| ID | Decision |
|---|---|
| Q44 | Plans: Solo ₹499, Studio ₹799, Growth ₹1,499 (recommended), Pro ₹2,499, Couture ₹3,999. UPI links and all languages on every plan. Prices can change before launch. |
| Q19 / Q20 | Features outside the plan stay visible with a lock + upgrade prompt; anything outside the plan is blocked; limits block new adds, saved data stays usable. |
| Q24 / Q43b / Q42 | Per-user app language. English + Hindi at launch. Hindi style: everyday Hindi with common English words kept in English script ("Meera का Order fitting के लिए तैयार है"), checked by 2–3 boutique staff. Client WhatsApp language: boutique default (English), changeable per client. |
| Q56 | i18n like big apps: string keys + ICU MessageFormat from day one, glossary of trade words, English fallback, strings updatable over the air, per-language WhatsApp templates submitted to Meta, Devanagari font, pseudo-localisation tests. |
| Q23 / Q25 / Q27 | Next phase: WhatsApp auto-reply to leads; video calls (voice only now); CSV export. |
| Q26 | Analytics: revenue by month, money owed, orders by stage, late deliveries, top clients. |
| Q28 | Success targets stay rough until pilot data replaces them. (PRD v3's proposals differ from `documents/Alternote_Brief.md`'s targets — alignment is open.) |

## Open

| ID | Question |
|---|---|
| Q36 | Stage on the whole order (current) vs per part. |
| Q38 | Work record fields per part, for future payouts. |
| Q54 | ADR v1.1 replaces ADR v1.0's login and repo sections — confirm after the architecture review. |
| R4–R6, R10, R11 | Still Proposed: offline viewing, live updates detail, scheduled work (now outbox + worker; Supabase's scheduler every minute is Claude's call), Sentry + audit log, Razorpay subscriptions. |
| Accounts | Vercel, Supabase, AWS, MSG91, Expo accounts and plans (costing doc), created by the user when a milestone needs them. |
| Figma | Whether design moves to Figma (Dev Mode / MCP). Not decided; prototype + design doc remain the design source. |
| Renames | Proposed column names: `delivery_date`, `fitting_date`, `reference_images`, named stages, `order_part_tailors`, `message_templates`, `made_by_boutique`, `chats.kind` + `order_id`. |
| Plan check | Findings from the plan review, not yet decided (the member record and the denylist were settled in B7): outbox `send_at` instead of a separate job-queue product (depends on hosting); fold the Member service into the door check; send `actions` only on detail responses, not lists; one test that the action list matches what the server accepts; version check alone for ordinary saves, row locks only for counters and money. |
