# AlterNote health check (15 Dec 2026)

A read-only review of all four repos at their latest local commits: the backend (about 8,700 lines), the app (9,700), the web dashboard (1,700) and the planning repo. The published report is https://claude.ai/artifact/MVUBskG3oskkQknx4EdTGa; each finding is also a decision in `docs/open-decisions.md`.

**Verdict.** AlterNote is well built: tenancy, sign-in and money handling are careful and heavily tested, above average for a product that hasn't launched. One gap must close before real SMS goes out (S1). Most other points are fine for the pilot and worth fixing before you grow.

**Do these first:**
1. **Before MSG91 goes live:** cap SMS codes by IP address and per day, and add a free bot check on signup (S1).
2. **Before the pilot:** slow down repeated wrong passwords instead of locking accounts outright (S2, S3).
3. **Soon:** run the app's tests against the real backend, not only its 1,500-line stand-in server.
4. **Before about 50 boutiques:** add database indexes on the main foreign keys.
5. **Decide:** Supabase Storage instead of AWS S3 (A4), and one repo instead of three (A7).

## Security

**Done well:**
- **The boutique lock.** Row-level security is forced on every boutique table, and the server connects as a role that owns nothing. Every route has an other-boutique test.
- **Sessions.**
  - Access tokens last 15 minutes and are signed with a pinned algorithm.
  - Refresh tokens rotate, and a reused one ends its session.
  - Tokens are tied to the device, and the session is checked on every request, so signing out or removing someone takes effect at once.
- **Secrets.** Salted scrypt for passwords, PINs and SMS codes; the worker secret is compared in constant time; no secrets are committed.
- **Input and files.** Every route is validated against the API contract. Uploads are signed for one key, one type and 5 MB, for 5 minutes; read links expire.
- **Dashboard.** Tokens live only in httpOnly, SameSite=Strict, Secure cookies, and changes need a CSRF header.
- **Data.** A client's data can be erased; error reports and logs leave out names, phones and measurements; all data stays in Mumbai.

**Findings:**

| ID | Risk | What and where | Fix |
|---|---|---|---|
| S1 | High | SMS cost abuse: `POST /auth/otp` texts any number for signup, limited only to one code a minute per number, with no per-IP or daily limit (`services/otp.ts`). | A per-IP and daily cap in Postgres, a free bot check (such as Cloudflare Turnstile) on signup, and MSG91's daily limit. |
| S2 | Medium | Lockout abuse: 5 wrong passwords lock a phone's password sign-in for 10 minutes, repeatable by anyone who knows the number (`services/auth.ts`). | Key the lock on phone plus IP address, or add a growing delay instead. |
| S3 | Medium | No general rate limiting; password guesses spread across many numbers aren't slowed. | As S1. |
| S4 | Low | Sign-in answers faster for unregistered numbers, which reveals who has an account. | Check a dummy hash. |
| S5 | Low | scrypt at Node's default cost (N=16384) (`secrets.ts`). | N=2^17, or argon2id. |
| S6 | Low | The dashboard passes `..` in paths on to the backend; no CSP or frame-ancestors headers. | Reject `..` segments; add the headers. |
| S7 | Low | The API allows any origin (safe with bearer tokens). | Allow only the dashboard and the preview. |
| S8 | Low | While WhatsApp is in log mode, client message text is written to the server log. | Log the message key only. |
| S9 | Low | The offline PIN is a SHA-256 hash in the phone's secure store. | Acceptable. |

**Dependencies** (npm audit, runtime packages):
- Backend: 1 moderate issue, in `serveStatic`, which the API doesn't use.
- App: 25 moderate issues, all in build and test tooling that doesn't ship.
- Dashboard: none.

## Code

- **Backend (very good).**
  - The layers hold everywhere: no model calls a service, and no controller touches a model.
  - No `any` and no suppressed type errors. The API contract generates both apps' types.
  - 199 tests run against real Postgres.
  - *Gap:* only 12 indexes. `order_parts.order_id`, `payments`, `sessions` and `orders.client_id` have none; add them in one migration before about 50 boutiques.
- **App (good, one risk).**
  - Its own components, translation keys everywhere, and pseudo-language tests.
  - *Risk:* `src/api/demo.ts` (1,507 lines) re-implements the backend for the preview. The 88 Jest tests run against it, so they can pass while the real backend differs; only 3 end-to-end journeys use the real server. *Fix:* run the scenarios against the real backend in CI, or cut the stand-in down to sample data.
- **Dashboard (good, small).** Its session logic is unit-tested. It has no CI until its repo exists.
- **Across repos.** Copy scripts keep API types, wording, tokens and the architecture notes in step. Only the backend's CI checks freshness (see A7).

## Design

- **Strong:**
  - a distinct and consistent identity (Wine & Ivory; Gloock, Hanken Grotesk, Plex Mono; Devanagari faces for Hindi);
  - every screen comes from the prototype;
  - states are exposed to screen readers.
- **Improve:**
  - the bill's action sheet stacks five full-width buttons: keep *Record payment* as the main one and put the rest under *More*;
  - the dashboard's board is sparse at 1280 px: show more per card, or add a list view.
- **Check:** in a test view of the preview the Hindi fonts didn't load. Confirm in the real viewer.

## Architecture decisions

| ID | Decision | Verdict | Why |
|---|---|---|---|
| A1 | Postgres on Supabase, Mumbai | Keep, with a change | The right database for orders, bills and money, with the boutique lock as a second defence and data kept in India. With AlterNote's own sign-in, Realtime's database feed won't apply the lock: broadcast changes from the server on locked channels when live updates arrive (R5). |
| A2 | Own sign-in, not Supabase Auth | Keep | Needed for phone, password and PIN with several boutiques per person; it brings the rate limits (S1–S3) with it. |
| A3 | Vercel functions in Mumbai, Hono | Keep for the pilot | Hono runs unchanged as a Node server, so moving is cheap; watch the function bill as polling grows. |
| A4 | AWS S3 for files | Revisit | Supabase Storage is S3-compatible and in Mumbai, and would drop a vendor. The code already reads `S3_ENDPOINT`; check signed POST uploads, or switch to signed PUT. |
| A5 | Outbox and worker, started by Supabase Cron | Keep | Reliable sends, saved together with the change that caused them. |
| A6 | Polling | Keep for the pilot | Requests grow with each open screen (every 5 s in a chat, 30 s on lists); move to Realtime broadcast before about 100 active boutiques. |
| A7 | Three repos | Revisit | One repo with npm workspaces would share types, wording and tokens, and remove four copy scripts. |
| A8 | Separate Next.js dashboard | Keep | Its server-held session is safer. If web parity grows, it means a second set of screens; reconsider Expo's web build then. |
| A9 | Paise integers, India time, Expo, MSG91, Meta's WhatsApp API | Keep | Each fits an Android-first, India-only product. |
| A10 | No staging, no point-in-time recovery | Fine for the pilot | Decide both at launch. |

## How this was checked

- **Read-only, at the latest local commits.** Nothing since Milestone 10 is pushed.
- **What was covered:**
  - the source;
  - the 17 migrations and their security policies;
  - the sign-in and token code;
  - the dashboard's proxy;
  - file storage;
  - an `npm audit` of each repo;
  - a scan for committed secrets;
  - the end-to-end screenshots.
- **Test counts** come from the last full runs, 10–11 December.
- **Not run:** a load test or a penetration test. S1–S3 come from reading the code.
