# AlterNote security

How AlterNote keeps each boutique's data to itself, and what it does when something goes wrong. Written before Milestone 2 (clients and measurements). Decisions referenced by ID live in `.claude/skills/alternote-architecture/decisions.md`.

## What we hold, and where

| Data | Examples | Where |
|---|---|---|
| People | name, phone, password and PIN (scrypt hashes only), app language | Postgres (Supabase, Mumbai) |
| Boutiques | name, code, city, email, GSTIN, UPI ID, address | Postgres |
| Clients | name, phone, email, birthday, anniversary, notes, tags, body measurements | Postgres |
| Work and money | orders, parts, bills, payments, approvals | Postgres |
| Files | boutique logo, client photos, order reference images, chat attachments | S3 private bucket, Mumbai (B5) |
| Messages | team and order chats | Postgres |
| Sign-in | sessions (refresh token hashes, device ids), SMS codes (hashes, 5-minute life) | Postgres |
| On the phone | the refresh token, and a salted hash of the PIN for opening offline (secure store: Keychain / Keystore); what the screens last loaded, for 7 days (the app's private storage, which the phone encrypts) | the phone, cleared when the session ends |

Everything is stored in India (R7). Two things leave the country, and carry as little as possible:
- **Push notifications** go through Expo, then Google or Apple. A push names the order number and the client's first name, never measurements, money or phone numbers.
- **WhatsApp messages** to clients go through the boutique's chosen provider (A8), only with the text the boutique sends.

## Who can see what

- **One boutique, one lock.** Every request passes the door check (valid token, live session, active link, current role). Every boutique table also has Postgres row-level security, forced even for the table owner. The server connects as `alternote_app`, which owns nothing and cannot bypass it (B10). A record from another boutique answers 404. Every route has a test that another boutique's login fails, and a test fails if a route lacks that case.
- **Roles decide the rest.** The server sends allowed actions, never permission keys (D3), and re-checks every action.
  - Without `clients.view` there is no client data at all (tailor-type roles).
  - Tailors see only their assigned orders, clients' first names (or none, by boutique setting), and measurements only for their own parts.
  - Without `billing.view` there is no money: the API answers 403 and the app leaves money out of the screen entirely.
  - Analytics are Admin only. Finance can never be granted to another role.
  - A role can't grant a permission its own holder doesn't have, and nobody removes, pauses or weakens someone whose role has more than theirs. Only an Admin can make someone Admin or change an Admin.
- **Removing someone is instant.** Their link is archived and their sessions at that boutique end in the same transaction. Their next request is refused.

## Signing in

- Passwords, PINs and SMS codes are stored as salted scrypt hashes. Refresh tokens are stored as SHA-256 hashes.
- Every 5 wrong passwords make that number wait at that address: 10 minutes at first, twice as long each time. 200 in a day pause the number until the day ends. SMS codes are capped per address, per number and per day. 5 wrong SMS codes (counted across resends) block codes for 30 minutes. Only the newest code works, and a verified code unlocks one step only. The checks hold under parallel requests (row locks).
- Access tokens last 15 minutes. Refresh tokens last 30 days, rotate on every use, and are tied to one phone. The token before the newest works for 30 more seconds, for requests that refresh together; after that a reused token ends the session. The app asks for the PIN again after 5 minutes in the background. 5 wrong PINs end the phone's session.
- Someone who never signed in uses the temporary password from their Admin; "Forgot password" doesn't replace it.
- Someone away 15+ days who resets their password waits for the Admins of each boutique they have opened to confirm, in case the number now belongs to someone else.
- On the phone, the refresh token lives in the iOS Keychain / Android Keystore (SecureStore). On the web dashboard, the session lives in an httpOnly, SameSite cookie, never in page storage.

## Files

- One private bucket; each boutique's files sit under its own folder (`<boutique id>/<use>/<random id>`, where the use is `logo`, `client_photo` and later order and chat files). The server signs an upload form for one new file in the caller's own folder, valid 5 minutes, up to 5 MB, images only; a save attaches a file only after the server has checked it is in that folder, uploaded, an image and under 5 MB.
- The phone asks the server for an upload link. The server checks the person's role, then signs a 5-minute link for one file, in that boutique's folder, with a size limit and an image or document type.
- Files are shown through read links the server signs for 15 minutes, after the same role check. There are no public links. One person can upload 200 files a day.
- Photos are shrunk on the phone before upload, and a client's photo is uploaded only when the client is saved. Files no record points to (a save that failed after its upload) are deleted by a daily sweep (Milestone 6).

## Secrets and logs

- Keys (database, JWT, AWS, MSG91, WhatsApp, Razorpay, Expo) live only in the hosting provider's environment settings. They are entered through the secure credential form, never in chat or in the repository.
- Logs never contain passwords, PINs, SMS codes, tokens, measurements or the text of messages to clients. The one exception is `OTP_MODE=log`, which writes codes to the log for local development; in production the server refuses to send codes that way.
- An append-only audit log records who did what for money, permission, stage and cancel events (R10).

## Backups and recovery

- Supabase daily backups, with point-in-time recovery on the paid plan before the pilot.
- A restore drill runs before the pilot (DevOps doc). Files in S3 are versioned, so a deleted file can be brought back for 30 days.

## Erasing a client

India's Digital Personal Data Protection Act lets a person ask a boutique to erase their data.
- **Delete** (roles with `clients.delete`) hides the client from the register and keeps their history.
- **Erase** (Admin only) removes the phone, email, birthday, anniversary, notes, measurements and photos for good, on their orders too, along with the orders' briefs and the messages written to them, and marks the client "Erased". It is refused while an order is in work. Team chats, and reasons kept in the audit log, stay as people typed them. The name stays on past bills, because GST law requires tax invoices to be kept for at least 6 years. The photo file is deleted before the record is wiped (so a failure can be retried); the bucket's 30-day version history then ages it out, as backups do for the database.

## What we guard against

| Threat | Guard |
|---|---|
| A boutique reading another's data | door check + forced row-level security + a test on every route |
| A stolen phone | PIN or fingerprint each day, device-bound refresh, the Admin can remove or pause the person at once. Offline, the phone shows only what it last loaded, behind the PIN; five wrong PINs offline forget the saved check, and a removed person's phone signs out as soon as it is online |
| A recycled phone number | the 15-day rule on password reset |
| Guessing passwords, PINs or codes | locks and blocks that hold under parallel requests |
| A copied refresh token | rotation; a reused token ends the session |
| A staff member overreaching | roles checked on the server, no self-promotion, audit log |
| Leaked file links | private bucket, short-lived signed links |
| Web attacks (XSS, CSRF) | httpOnly SameSite cookies, React escaping, a content security policy |
| SQL injection | parameterised queries only (Drizzle) |
| A bad dependency | lockfiles, CI on every push |
