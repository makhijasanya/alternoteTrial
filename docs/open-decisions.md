# Open decisions

Every decision AlterNote is still waiting on, in one place: 139 items by area. Settled decisions live in `.claude/skills/alternote-architecture/decisions.md`; an answered item moves there and leaves this file.

**How to answer:**
- By ID: "SEC-1 yes", "OR-7: no, make it 60 days".
- By section: "accept all of OR".
- Or "accept every Built item".

**Each item is one of three kinds:**
- **Yours:** only you can decide (money, accounts, scope, policy). My recommendation is in italics.
- **Built:** a call I made while building. It works today, and my recommendation is to keep it unless the item says otherwise. Say so if you want it changed.
- **Later:** a feature left for after the pilot. You choose when.

The health check behind the SEC, DB, QA, A and DS items is `docs/analysis-2026-12.md` (report: https://claude.ai/artifact/MVUBskG3oskkQknx4EdTGa).

## Start here: the ten that matter most
1. **SEC-1:** set MSG91's daily limit and choose a bot check for signup before SMS goes live.
2. **W1–W3:** WhatsApp opt-in, the auto-answer, Tech Provider timing. These unblock the last code.
3. **RP-1:** push the work that exists only in this container.
4. **SI-1:** build Google sign-in for owners.
5. **A4:** Supabase Storage instead of AWS S3.
6. **A7:** one repo instead of three.
7. **QA-1:** test the app against the real backend.
8. **BI-1, BI-15:** a CA checks the GST slabs, and the rate on merged bills.
9. **PL-1:** final prices.
10. **AC-1:** which accounts to open, and when.

## Decided on 11 Dec (B24), for reference
- Razorpay stays out for now.
- WhatsApp goes through Meta's Cloud API, from AlterNote's own number first. New boutiques start on it, and "own number" shows as coming soon.
- Automatic messages use Meta-approved wording; a boutique's rewording is used when staff send by hand.
- Staff see failed sends.
- The web dashboard keeps its split with the app for the pilot.

## SEC: security (from the health check)
SEC-2 to SEC-8 are fixed (B25).

- **SEC-1** · Yours · SMS codes now have limits: 30 an hour per address, 10 a day per number, 500 a day for new numbers in all (`SIGNUP_CODES_A_DAY`). What is left needs you. *Before MSG91 goes live: set MSG91's own daily limit, and add a free bot check (such as Cloudflare Turnstile) on signup.*
- **SEC-9** · Built · The offline PIN is a SHA-256 hash in the phone's secure store. *Keep.*

## W: WhatsApp (blocks the last code)
- **W1** · Yours · Client opt-in.
  - *Each client gets a "WhatsApp updates" switch, asked when the client is added.*
  - *Automatic messages go only to clients with it on; sending by hand always works.*
  - *It's recorded with who set it and when.*
- **W2** · Yours · Clients replying to AlterNote's number. *One automatic answer: "This number only sends updates from {boutique}. Please call them on {phone}."*
- **W3** · Yours · When to apply to be a Meta Tech Provider (needed for boutiques' own numbers). *After the pilot.*
- **W4** · Built-to-be · A failed message shows on the order (app and dashboard drawer) as "WhatsApp not delivered", with "Send by hand".
- **W5** · Built-to-be · Each client message is kept (client, order, which message, its text, Meta's message id, its state) in its own table.
- **W6** · Built-to-be · The 12 templates (6 messages × English, Hindi; "utility" category) are sent to Meta by a script, at no cost.
- **W7** · Built-to-be · The webhook accepts only requests signed with AlterNote's Meta app secret.
- **W8** · Built-to-be · It's built against a stand-in, and checked at go-live with Meta's free test number.
- **W9** · Yours · Meta's docs are blocked in this session. *Allow `developers.facebook.com` (free, docs only) rather than building from Meta's archived Node package.*

## SI: sign-in and team
- **SI-1** · Yours · Google sign-in for owners (A15) is decided but not built. It needs a free Google OAuth client, and it replaces "contact support" when a boutique's only Admin forgets their password. *Build it before the pilot.*
- **SI-2** · Built · The server connects as `alternote_app`, which owns nothing; migrations run as the owner.
- **SI-3** · Built · One SMS-code pair for signup, first setup and reset. Only the newest code works, and a verified code is spent by the one step it unlocks.
- **SI-4** · Built · Wrong codes carry over to the next code: 5 in total give a 30-minute block.
- **SI-5** · Built · A link can be locked and unlocked, as well as removed.
- **SI-6** · Built · The owner sets a 4-digit PIN at signup.
- **SI-7** · Built · Only an Admin can make someone Admin or change an Admin.
- **SI-8** · Built · Someone away 15 or more days who resets their password waits for an Admin of each of their boutiques to confirm.
- **SI-9** · Built · The account sheet holds language, switching boutique and signing out.
- **SI-10** · Later · Changing your own name or PIN in the app.
- **SI-11** · Built · Onboarding after signup sits behind its own guard, remembered on the phone until the app closes.
- **SI-12** · Built · The app asks for the PIN again after 5 minutes in the background. A half-filled form is lost then. *Keep 5 minutes; keep the form if staff complain.*
- **SI-13** · Built · Wrong passwords: every 5 make that number wait at that address, 10 minutes at first and twice as long each time. 200 in a day, from anywhere, pause the number until the day ends. *Keep.*

## CL: clients, measurements, roles
- **CL-1** · Built · Erasing a client's data is Admin-only (`clients.erase`), and works even after the client was deleted.
- **CL-2** · Built · A deleted role stays for removed members' history and frees its name; only a role nobody holds can be deleted.
- **CL-3** · Built · Roles, measurements, clients, sheets and the profile save with a version check.
- **CL-4** · Built · A role can't be given stage or cancel moves stronger than the giver's own.
- **CL-5** · Built · Body measurements are lengths only (no choice lists).
- **CL-6** · Built · A save that lost a race reloads the winner's version, with a note that doesn't name who saved (orders do name them).
- **CL-7** · Built · Register rows show the nearest delivery of the client's orders in work.
- **CL-8** · Built · Erasing is refused while the client has orders in work. It clears their orders and messages too; team chats, and reasons kept in the audit log, stay as people typed them. *Keep.*

## OR: orders
- **OR-1** · Yours · Q36: stage on the whole order (as built) or on each part. *Keep it per order for the pilot.*
- **OR-2** · Built · "Delivered recently" means the last 30 days; searching finds all.
- **OR-3** · Built · A booking's garments come from the boutique's sheets only; there's no garment without a sheet yet.
- **OR-4** · Built · Order rows carry their tailors' names; parts say whether they're yours.
- **OR-5** · Built · The orders list looks again every 30 seconds.
- **OR-6** · Built · Dates and numbers use the Indian locale in both languages.
- **OR-7** · Built · Tags are a list on the order (no tags table).
- **OR-8** · Built · Order numbers appear once an order is placed, not on the review screen.
- **OR-9** · Built · The landing screen greets by name; a tailor's tab is titled "My orders".
- **OR-10** · Built · A role in request mode asks for Fitting approved instead of moving it.
- **OR-11** · Built · Roles without money book without prices.
- **OR-12** · Built · Orders record who changed them last, so a late save can name them.
- **OR-13** · Built · Alterations share the orders table, with their own ALT numbers.
- **OR-14** · Built · The orders list holds what is in work and what changed in the last 30 days; older orders come through search or the client's card. *Keep.*

## BI: bills and money
- **BI-1** · Yours · Q14: a CA confirms the GST slabs for garments before launch. *Book one before the pilot.*
- **BI-2** · Built · GST is worked out per line at the line's own rate and rounded once, to the paisa. Extras are taxed at the bill's rate.
- **BI-3** · Built · Discounts come off garments only: an order's own first, then whole-bill ones shared by amount. A discount never eats a cancellation charge or another extra.
- **BI-4** · Built · A cancellation charge can't be removed or changed by hand.
- **BI-5** · Built · A booking's advance can be up to the bill's total, GST included.
- **BI-6** · Built · Merging moves the earlier bill's orders, lines, discounts and extras. Its payments stay where they were recorded and count on the new bill, and the earlier bill drops to ₹0.
- **BI-7** · Built · Payments aren't linked to an order.
- **BI-8** · Later · A screen for reversing a payment (the rule exists: payments are corrected by a reversing entry).
- **BI-9** · Built · Analytics are worked out on each request.
- **BI-10** · Built · The discount, extra, line-rate and remove sheets show the new total before saving.
- **BI-11** · Built · `bills.create` gates hand-made alteration bills.
- **BI-12** · Built · Bill PDFs and UPI QR codes are made on the phone. Server-side PDFs were the proposal; see AR-6.
- **BI-13** · Yours · Razorpay: when it comes back. *After the pilot, before plans start charging.*
- **BI-14** · Later · A "payment received" message to the client (needs Razorpay).
- **BI-15** · Yours · Merging two bills with different GST rates: the earlier bill's garments take the new bill's rate. *Ask the CA before the pilot.*
- **BI-16** · Built · One amount is ₹1 crore at most; a bigger balance is paid in parts. *Keep.*

## PL: plans and trial
- **PL-1** · Yours · Q44: final prices (Solo ₹499, Studio ₹799, Growth ₹1,499, Pro ₹2,499, Couture ₹3,999). *Confirm before launch.*
- **PL-2** · Built · Plan limits:
  - Solo: 50 clients, 1 person, 2 sheets;
  - Studio: 150, 3, 5;
  - Growth: 5 people;
  - Pro: 10 people;
  - Couture: no limits.
- **PL-3** · Built · Yearly is 12 months less 20%, in whole rupees.
- **PL-4** · Built · The team limit counts everyone, the owner included.
- **PL-5** · Built · Limits refuse only new adds; nothing already there is removed or hidden.
- **PL-6** · Built · Choosing a plan is Admin-only and takes effect at once. It's recorded without charging, and a read-only boutique can still choose.
- **PL-7** · Built · Read-only after the trial refuses every change except: signing out, language, push address, marking alerts and chats read, and choosing a plan.
- **PL-8** · Built · Without team chat, every chat is locked, order chats included.
- **PL-9** · Built · Without WhatsApp, client messages and reminders go by hand.
- **PL-10** · Built · Trial reminders: an alert to Admins at 10:00 three days before the end, a banner for the last three days, and a full-screen reminder on the last day (once per sign-in).

## AL: alerts and reminders
- **AL-1** · Built · The worker tries each send 3 times, 5 and 10 minutes apart.
- **AL-2** · Built · Times are India's:
  - the delivery alert at 10:00 two days before;
  - the fitting reminder at 10:00 the day before;
  - payment reminders at 10:00 (N days before, then N and M days after);
  - the overdue sweep at 00:01, one alert per order per day (the prototype's 6-hourly repeat is left out);
  - the unused-upload sweep at 03:00.
- **AL-3** · Built · Alerts never go to the person who acted. An order's alerts reach its tailors, whoever decides its requests, and the Admins.
- **AL-4** · Built · There are switches for delivery, overdue, new orders, cancellations and approvals.
- **AL-5** · Built · Staff can switch a client message off on the sheet; an approved request tells the client.
- **AL-6** · Built · In prefilled-link mode, only roles that see clients get the message switch.
- **AL-7** · Built · Push alerts go only to signed-in phones, in each person's language; tapping one opens the order.
- **AL-8** · Later · A weekly summary, team alerts on WhatsApp, and the final-invoice message (it needs attachments).

## CH: messages
- **CH-1** · Built · The Workroom is made the first time anyone opens it. There's one direct chat per pair, and groups are named, with two or more people.
- **CH-2** · Built · Chat files: JPEG, PNG or WebP photos, PDFs, and voice notes up to 59 s, all up to 5 MB. Links are signed per quarter hour.
- **CH-3** · Built · An order's chat is for its tailors, its approver and roles that see all orders. It turns read-only after Completed or a cancel.
- **CH-4** · Built · A chat counts as read up to the newest message on screen; a new member's unread count starts when they joined.
- **CH-5** · Built · Order cards show the client only to people who may open the order.
- **CH-6** · Built · The dock gets a Messages tab when the count would leave the bar unbalanced.
- **CH-7** · Later · In-app voice calls (Q25: video too).

## HO: Hindi and offline
- **HO-1** · Built · Hindi uses Noto Sans Devanagari for text and Noto Serif Devanagari for headings. Digits are Latin with Indian grouping in both languages, and dates follow the language.
- **HO-2** · Built · Offline, what screens loaded is kept 7 days on the phone and cleared when the session ends. A banner shows offline, and saves are refused at once.
- **HO-3** · Built · Offline, the app opens with the PIN, checked against the hash from the last online unlock. Five wrong PINs offline forget it.
- **HO-4** · Yours · The Hindi review: 2–3 boutique staff go through `docs/hindi-review.csv`. *Before the pilot.*
- **HO-5** · Yours · In a test view of the preview, the Hindi fonts didn't load. *I check it in the real viewer.*

## WD: web dashboard
- **WD-1** · Yours · Which app-only actions come to the web after the pilot. *Decide from what pilot Admins ask for.*
- **WD-2** · Built · The dashboard is Next.js 16 in its own repo. Tokens stay in httpOnly SameSite=Strict cookies, and changes need a CSRF header.
- **WD-3** · Built · The phone's own steps are refused on the web: signup, SMS codes, reset, PIN, and the worker.
- **WD-4** · Built · Only Admins on a plan with the web dashboard get a session, checked again at every refresh.
- **WD-5** · Built · The pages follow the prototype: an orders board in stage columns (Delivered off the board), and a drawer kept in the address.

## DS: design (from the health check)
- **DS-1** · Yours · The bill's action sheet stacks five full-width buttons. *Keep Record payment as the main button and put the rest under More.*
- **DS-2** · Yours · The dashboard's board is sparse at 1280 px. *Show more per card, or add a list view.*

## DB and QA: database and tests (from the health check)
- **QA-1** · Yours · The app's 92 tests run against a 1,500-line stand-in server, not the real backend. *Run the same scenarios against the real backend in CI.*
- **QA-2** · Yours · The dashboard has no CI until its repo exists. *Add it with the repo.*

## A and AR: architecture
- **A1** · Yours · Postgres on Supabase, Mumbai. *Keep. When live updates come, broadcast from the server on locked channels: with our own sign-in, Realtime's database feed won't apply the boutique lock.*
- **A2** · Yours · Our own sign-in instead of Supabase Auth. *Keep, with SEC-1 to SEC-3.*
- **A3** · Yours · Vercel functions in Mumbai, with Hono. *Keep for the pilot; Hono can move to a plain Node server cheaply.*
- **A4** · Yours · AWS S3 for files. *Revisit: Supabase Storage is S3-compatible and in Mumbai, and drops a vendor. The code already reads `S3_ENDPOINT`.*
- **A5** · Yours · The outbox and worker, started by Supabase Cron. *Keep.*
- **A6** · Yours · Polling instead of live updates. *Keep for the pilot; move to Realtime broadcast before about 100 active boutiques.*
- **A7** · Yours · Three repos. *Revisit: one repo with npm workspaces shares types, wording and tokens, and removes four copy scripts.*
- **A8** · Yours · A separate Next.js dashboard. *Keep. Reconsider Expo's web build if full web parity is wanted.*
- **AR-1** · Built · R4: offline is view-only.
- **AR-2** · Built · R5: live updates poll until Supabase exists. *See A1 and A6.*
- **AR-3** · Built · R6: Supabase Cron calls the worker every minute.
- **AR-4** · Built · R10: an append-only audit log, plus Sentry (B23).
- **AR-5** · Built · One direct call per outside service, with no wrapper until a second provider arrives.
- **AR-6** · Yours · Invoice PDFs: on the phone (built) or on the server (proposed). *Keep them on the phone for the pilot.*
- **AR-7** · Built · The renamed columns and the `order_part_tailors` table.
- **AR-8** · Yours · Q54: confirm ADR v1.1 (login and repo sections). *After your architecture review.*
- **AR-9** · Built · The API is one Vercel function in Mumbai, and the dashboard a second Vercel project. The worker's secret is kept in Supabase Vault. EAS has preview and production profiles.

## OP: hosting, monitoring, operations
- **OP-1** · Yours · A staging copy (a second Supabase project, which doubles that bill). *After the pilot.*
- **OP-2** · Yours · Point-in-time recovery for the database (a paid add-on). *Decide at launch.*
- **OP-3** · Yours · Keep GitHub Actions on the private repos (free monthly minutes; B16). *Yes, with `[skip ci]` on small pushes.*
- **OP-4** · Built · Bucket versioning keeps old files for 30 days.
- **OP-5** · Built · MSG91 sends through a Flow (`MSG91_FLOW_ID`). A failed send answers "try again in a minute" and stores no code.
- **OP-6** · Built · Push goes through Expo, 100 alerts a request; an address Expo no longer reaches is forgotten.
- **OP-7** · Built · Sentry is off without a DSN and sends no personal data.
- **OP-8** · Yours · Sentry source maps (they need a Sentry token). *Add them once Sentry is set up.*
- **OP-9** · Yours · A format check on the push addresses phones send. *Small; add it with the next backend change.*

## PS: product scope
- **PS-1** · Yours · Q38: what to record per part for tailor payouts (Q22: payouts are next phase). *After the pilot.*
- **PS-2** · Yours · Q28: success targets (PRD v3 and the brief differ). *Set them from the pilot.*
- **PS-3** · Yours · The order of next-phase features: auto-reply to leads (Q23), video calls (Q25), CSV export (Q27), Shiprocket. *CSV export first.*
- **PS-4** · Yours · Figma. *Not needed now; the prototype and `design.md` are enough.*

## AC: accounts and money (costs in `docs/costing.md`)
- **AC-1** · Yours · Accounts to open at go-live:
  - Supabase Pro;
  - AWS (or none, if A4);
  - MSG91 with DLT registration (start early: it takes days);
  - Vercel;
  - Expo;
  - Sentry (free);
  - Firebase (free);
  - Meta Business with a WhatsApp number.

  *The wizard (`alternote_backend/scripts/setup-accounts.sh`) walks through each.*
- **AC-2** · Yours · App stores: Google Play costs $25 once; Apple costs $99 a year and also brings alerts on iPhones. *Android first for the pilot.*

## RP: repos and process
- **RP-1** · Yours · Push the work since B22. It exists only in this temporary container (all four repos) and is lost if the session ends. *Push now with `[skip ci]`.*
- **RP-2** · Yours · Sanaya creates `makhijasanya/alternote_web`; the dashboard moves there after your go-ahead, and the parked `claude/web-dashboard` branch is deleted.
- **RP-3** · Built · End-to-end tests run locally until the app's CI can fetch the backend. *See QA-1.*
