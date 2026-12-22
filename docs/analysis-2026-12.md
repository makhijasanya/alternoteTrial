# AlterNote health check (15 Dec 2026, updated 22 Dec)

A review of all four repos at their latest local commits: the backend (about 8,700 lines), the app (9,700), the web dashboard (1,700) and the planning repo. The published report is https://claude.ai/artifact/MVUBskG3oskkQknx4EdTGa; each finding is also a decision in `docs/open-decisions.md`.

**Verdict.** AlterNote is well built: tenancy, sign-in and money handling are careful and heavily tested. Two closer audits found 23 problems the first review missed (N1–N23), seven of them serious; N13 and N15 came in with the first round of fixes. All are fixed in local commits (decisions B25, B26); nothing is pushed or deployed.

**Correction.** The 15 December version said a client's data could be erased in full, and that logs left out names. Both were wrong. Both are true now, except for the limits noted under N2.

**Still yours to do:**
1. **Before MSG91 goes live:** add a free bot check on signup, and set MSG91's own daily limit (S1).
2. **Before the first tax invoice:** ask your CA which GST rate applies when two bills are merged. Today the earlier bill's garments take the new bill's rate (BI-15).
3. **Soon:** run the app's tests against the real backend, not only its 1,500-line stand-in server (QA-1).
4. **Decide:** Supabase Storage instead of AWS S3 (A4), and one repo instead of three (A7).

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
- **Data.** A client's data can be erased, on their orders too; error reports and logs leave out names, phones and measurements; all data stays in Mumbai.

**Findings:**

S findings are from 15 December, N1 to N12 from 22 December, and N13 to N23 from a second pass over the fixed code. Automated tests cover the fixes, except S4, S5 and S7, which were checked by reading the code, and N23, which was tried by hand on a test database.

| ID | Risk | What was wrong | Now |
|---|---|---|---|
| N1 | High | A team member who manages the team, but isn’t an Admin, could give themselves or a new number a stronger role, billing included. | Fixed: nobody gives a role with more than their own has. |
| N2 | High | Erasing a client left their measurements, notes, photos and WhatsApp texts on their orders. | Fixed. What people typed in team chats, and the reasons kept in the audit log, stay. |
| S1 | High | SMS cost abuse: codes had no limit per address or per day, and parallel requests got past the one-a-minute rule. | Fixed: 30 an hour per address, 10 a day per number, 500 a day for new numbers in all. A bot check on signup and MSG91’s own daily limit are still yours to add. |
| N3 | High | The dashboard signed people out after 15 idle minutes, when several requests refreshed the session at once. | Fixed: requests that refresh together get the same new token for 30 seconds. |
| N4 | High | The bills list copied every garment into every bill: 2.2 GB of memory at 4,000 bills. | Fixed: 34 MB at 4,000 bills. |
| N5 | High | A payment or booking sent again after a lost reply was recorded twice. | Fixed: each carries an id and is recorded once. |
| N13 | High | When the host showed its own error page, the new “Try again” screen crashed and left the app or dashboard blank. | Fixed: it counts as no answer, and the screen says so. |
| N14 | High | A deleted client’s reopened order couldn’t be delivered again, and reminders to an erased client went to an empty number. | Fixed: they get no messages, and their orders still move. |
| N6 | Medium | Adding someone’s number to a team stopped them signing up, and made their password reset wait for that boutique. | Fixed: an invitation counts only once the person has opened the boutique. |
| N7 | Medium | A team manager who isn’t an Admin could confirm an Admin’s password reset. | Fixed: only an Admin can. |
| N8 | Medium | The app asked for the PIN only when it started afresh. | Fixed: it asks again after 5 minutes in the background. |
| N9 | Medium | Screens stayed blank, or said there was nothing, when loading failed. | Fixed in the app and the dashboard: they say why and offer “Try again”. |
| N10 | Medium | Every order ever made was sent to every open screen each 30 seconds. | Fixed: orders in work and the last 30 days; older ones come through search. |
| S2 | Medium | Anyone who knew a staff member’s number could keep them locked out. | Fixed: the wait grows per number and address, so it doesn’t reach the person elsewhere. 200 wrong passwords in a day still pause a number for that day. |
| S3 | Medium | No general rate limiting. | Fixed for sign-in, signup, SMS codes and resets: 100 calls in 10 minutes per address. |
| N15 | Medium | Someone invited could skip their temporary password with “Forgot password”. | Fixed: until they first sign in, only the temporary password works. A number that already has an AlterNote account still joins without one. |
| N16 | Medium | A short server error signed the Admin out of the dashboard. | Fixed: only a refused session ends it. |
| N17 | Medium | Every finished order’s chat was loaded each 30 seconds. | Fixed: only chats of orders still being made. |
| N18 | Medium | Nothing limited how many files one account could upload. | Fixed: 200 a day per person. |
| N11 | Low | The worker kept a database transaction open while it called Expo. | Fixed. |
| N12 | Low | Reminders by hand skipped the once-a-day rule, two people could raise the same request, very large amounts caused an error, and old codes, alerts and sessions were kept for ever. | Fixed. Amounts stop at ₹1 crore; old records go after 90 days. |
| S4 | Low | Sign-in answered faster for unregistered numbers. | Fixed. |
| S5 | Low | Password hashing ran at Node’s default cost. | Fixed: scrypt at an OWASP setting (N=2^15, p=3). |
| S6 | Low | The dashboard passed `..` in paths on, and sent no page policy or framing headers. | Fixed. The policy still allows inline scripts, which Next.js needs. |
| S7 | Low | The API allowed browsers on any site. | Fixed: none in production. |
| S8 | Low | Client message text was written to the server log. | Fixed: only which message it was. |
| S9 | Low | The offline PIN is a SHA-256 hash in the phone’s secure store. | Kept as it is. |
| N19 | Low | Erasing a client could wipe an order booked at the same moment. | Fixed: the erase waits for the booking, then is refused. |
| N20 | Low | Checking a password, PIN or SMS code held a database connection while it hashed. | Fixed. |
| N21 | Low | A team manager who isn’t an Admin could remove, pause or weaken someone with a stronger role. | Fixed: only an Admin, or someone with at least the same rights, can. |
| N22 | Low | Two people merging the same two bills into each other could get a server error. | Fixed. |
| N23 | Low | The tables for people and sign-in codes had no lock of their own, which matters if Supabase’s own data API is on. | Fixed: a migration takes that API’s access away, and the setup steps turn it off. |

**Dependencies** (npm audit, runtime packages):
- Backend: 1 moderate issue, in `serveStatic`, which the API doesn't use.
- App: 36 (24 moderate, 12 high). The ones traced are in build tools, or in a part of the icon library the app doesn't use.
- Dashboard: none.

## Code

- **Backend (very good).**
  - The layers hold everywhere: no model calls a service, and no controller touches a model.
  - No `any` and no suppressed type errors. The API contract generates both apps' types.
  - 226 tests run against real Postgres.
  - The main foreign keys now have indexes, and the bills and orders lists stay small as a boutique grows.
- **App (good, one risk).**
  - Its own components, translation keys everywhere, and pseudo-language tests.
  - *Risk:* `src/api/demo.ts` (1,507 lines) re-implements the backend for the preview. The 93 Jest tests run against it, so they can pass while the real backend differs; only 3 end-to-end journeys use the real server. *Fix:* run the scenarios against the real backend in CI, or cut the stand-in down to sample data. It no longer ships inside the real app.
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

- **15 December: read-only, at the latest local commits.** Nothing since Milestone 10 is pushed.
- **What was covered:**
  - the source;
  - the 17 migrations and their security policies;
  - the sign-in and token code;
  - the dashboard's proxy;
  - file storage;
  - an `npm audit` of each repo;
  - a scan for committed secrets;
  - the end-to-end screenshots.
- **22 December: audited again, line by line.** Each server finding got a test, or a simulation, that showed the problem before it was fixed. All tests, and the 5 end-to-end journeys on the real backend, ran after the fixes.
- **Not run:** a load test or a penetration test. Nothing has met the real SMS, push or WhatsApp services.
