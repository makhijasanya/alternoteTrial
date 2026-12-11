# Open decisions

Every decision AlterNote is still waiting on, in one place. Answer by ID. Each point carries Claude's recommendation (in italics), so "yes" accepts it. Settled decisions live in `.claude/skills/alternote-architecture/decisions.md`; an answered point moves there and leaves this file.

## A. Decided on 11 Dec (decision B24)
- Razorpay stays out for now.
- WhatsApp goes through Meta's Cloud API.
- The web dashboard keeps the split with the app for the pilot (B20).
- Automatic WhatsApp messages go from AlterNote's own number first. A boutique's own number comes after Meta's Tech Provider review.
- Automatic messages use AlterNote's wording as approved by Meta. A boutique's rewording is used when staff send by hand.
- Staff see when a WhatsApp message wasn't delivered, through a webhook from Meta.
- New boutiques start on AlterNote's number. "Own number" shows as coming soon.

## B. WhatsApp: yours to decide before it is built
- **W1 Client opt-in.**
  - Each client gets a "WhatsApp updates" switch.
  - Adding a client asks "Send this client updates on WhatsApp?", and staff ask the client.
  - Automatic messages go only to clients with it on; sending by hand always works.
  - Recorded with who set it and when.
  - *Why:* WhatsApp's rules and India's data law need the client's agreement, and a number that clients report gets blocked.
- **W2 Clients replying to AlterNote's number.**
  - *One automatic answer: "This number only sends updates from {boutique}. Please call them on {phone}."*
  - Nobody reads that inbox, so without this, replies go unanswered.
- **W3 When to apply to be a Meta Tech Provider** (needed for boutiques' own numbers). *After the pilot, once AlterNote's number has worked for a while.*

## C. WhatsApp: Claude's calls, open to veto
- **W4** A failed message shows on the order (in the app, and in the dashboard's order drawer) as "WhatsApp not delivered", with "Send by hand".
- **W5** Each message to a client is kept: client, order, which message, its text, Meta's message id, and its state (sent, delivered, failed). Kept in its own table, separate from the outbox queue.
- **W6** The 12 templates go to Meta through a script (`npm run wa:templates`, no cost): 6 messages × English and Hindi, in Meta's "utility" category.
- **W7** The webhook accepts only requests signed with AlterNote's Meta app secret.
- **W8** It's built against a stand-in, because Meta's servers can't be reached from the build machine. It's checked at go-live with Meta's free test number before any real client gets a message.

## D. Product and scope: yours
- **Q36** Stage on the whole order (as built) or on each part. *Keep it per order for the pilot.*
- **Q38** What to record per part for future tailor payouts. *Decide after the pilot shows how boutiques pay tailors.*
- **Q44** Final prices (Solo ₹499 to Couture ₹3,999). *Confirm before launch.*
- **Q28** Success targets: PRD v3 and the brief differ. *Set them from the pilot.*
- **Razorpay:** when to bring it back. *After the pilot, before plans start charging.*
- **Web parity:** which app-only actions come to the dashboard. *Decide from what pilot Admins ask for.*
- **Next-phase order:** auto-reply to leads (Q23), video calls (Q25), CSV export (Q27), Shiprocket, voice calls. *CSV export first: it's small, and boutiques ask for their data.*
- **Figma:** whether design moves there. *Not needed now; the prototype and `design.md` are enough.*

## E. Accounts and money: yours (costs in `docs/costing.md`)
- **To open at go-live** (`alternote_backend/scripts/setup-accounts.sh` walks through each):
  - Supabase Pro;
  - AWS (S3);
  - MSG91, with its DLT registration (it takes days, so start early);
  - Vercel;
  - Expo;
  - Sentry (free);
  - Firebase (free);
  - a Meta Business account with a WhatsApp number.
- **App stores:** Google Play is a one-time $25. iPhones need Apple's Developer account, $99 a year, which also brings alerts on iPhones. *Android first for the pilot.*
- **Database point-in-time recovery** (a paid Supabase add-on). *Decide at launch, from the pilot's size.*
- **A staging copy:** a second Supabase project, which doubles that bill. *After the pilot.*

## F. Repos and process: yours
- **Pushing (B22).**
  - Every commit since decision B22 is only in Claude's temporary container, in all four repos.
  - It's lost if the session ends before a push.
  - *Push now, with `[skip ci]`, so GitHub runs nothing.*
- **`makhijasanya/alternote_web`:** Sanaya creates it. Then the dashboard moves there, after your go-ahead to push.
- **Hindi review:** 2–3 boutique staff go through `docs/hindi-review.csv`, sent to you on 11 Dec. `docs/hindi.md` says what to look for.
- **Q54:** confirm ADR v1.1 (login and repo sections) after your architecture review.
- **Still "Proposed" in the architecture** (built as Claude's calls; accept or change):
  - versioned REST under `/api/v1` (R1);
  - read-only offline viewing (R4);
  - live updates by polling until Supabase Realtime (R5);
  - Supabase Cron every minute for the worker (R6);
  - the environments and test setup (R8, R9);
  - one direct call per outside service, with no wrapper until a second provider;
  - bill PDFs made on the phone.

## G. Small technical items: no decision needed unless you object
- A format check on the push addresses phones send (low risk today).
- Sentry source-map upload, once there is a Sentry token (stack traces then show AlterNote's own code lines).
