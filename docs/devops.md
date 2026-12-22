# Running AlterNote

Milestone 10's DevOps doc: where each part runs, what it needs, how to deploy it, and what to do when something breaks. Nothing here is switched on yet. Under decision B16, no paid service starts until the owner chooses to start it. What each costs is in `costing.md`. The accounts are set up with `alternote_backend/scripts/setup-accounts.sh`, which walks through each step and keeps the values in a git-ignored `.env.production`.

## Where each part runs

| Part | Local (now) | Production |
|---|---|---|
| API (`alternote_backend`) | `npm run dev` on port 8787 | One Vercel function in Mumbai (`bom1`): `api/index.ts` serves every `/api/v1` request |
| Database | Postgres 16 on this machine | Supabase Pro, Mumbai (`ap-south-1`), through its poolers |
| Files (photos, logo, chat files) | the local S3 stand-in (`npm run s3:local`) | a private AWS S3 bucket in Mumbai |
| Scheduled sends (the worker) | the dev server, every minute | Supabase Cron calls `POST /api/v1/internal/outbox/run` every minute (`ops/supabase-cron.sql`) |
| SMS codes | written to the server log | MSG91, once `MSG91_AUTH_KEY` and `MSG91_FLOW_ID` are set |
| Push alerts | none (no Expo project yet) | Expo push, once the app has an Expo project; Android also needs a free Firebase key, iPhones the paid Apple account |
| WhatsApp to clients | written to the log, or opened on the phone | a provider, once one is chosen |
| Error reports | none | Sentry (free Developer plan), once each part has its DSN |
| Web dashboard (`alternote_web`) | `npm run dev` | a second Vercel project in Mumbai |
| Phone app (`alternote_beta`) | Expo, and the web preview | EAS builds: `preview` (installed directly on pilot phones) and `production` (the stores) |

A staging copy, meaning a second Supabase project and Vercel preview deployments, can wait until after the pilot. It doubles the Supabase bill.

## Settings

| Where | Name | What |
|---|---|---|
| API (Vercel) | `DATABASE_URL` | Supabase's transaction pooler (port 6543) as `alternote_app.<project ref>`, the role the boutique lock applies to |
| | `MIGRATE_DATABASE_URL` | Supabase's session pooler (port 5432) as the owner `postgres.<project ref>`; only for migrations, never given to the running API |
| | `JWT_SECRET`, `WORKER_SECRET`, `WEB_SECRET` | long random strings; the setup script makes them |
| | `SIGNUP_CODES_A_DAY` | the most signup SMS codes in a day, for all numbers together; 500 if not set |
| | `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | the Mumbai bucket and an IAM user that may only use it. No `S3_ENDPOINT` in production |
| | `MSG91_AUTH_KEY`, `MSG91_FLOW_ID` | MSG91's key and the Flow that uses the DLT-approved template (the code is its `OTP` variable) |
| | `SENTRY_DSN` | the alternote-api Sentry project |
| | `OTP_MODE` | not set in production (`log` is refused there) |
| Dashboard (Vercel) | `BACKEND_URL`, `NEXT_PUBLIC_SENTRY_DSN`, `WEB_SECRET` | the API's address; the alternote-web Sentry project; the same secret as the API's. Without it, the API's limits count all dashboard visitors as one |
| App (EAS) | `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SENTRY_DSN` | the API's address and the alternote-app Sentry project, in the `preview` and `production` environments on expo.dev |

The code reads `S3_*`, not `AWS_*`, names, because hosts keep those for themselves. The setup script keeps every value in `alternote_backend/.env.production`, which is git-ignored. Keep a copy in the owner's password manager.

## Still to build before real users

- **WhatsApp:** the provider's adapter, once one is chosen.
- **Razorpay:** subscriptions and payment links, once its account exists.

The SMS sender, push alerts and error reports are built (decision B23) but have never met the real services. At go-live:
- **MSG91:** sign up with your own number and see the code arrive. The sender follows MSG91's API as their npm package calls it, so check it against their current documentation too.
- **Push:** book an order on one pilot phone and see the tailor's alert arrive; tap it and the order opens.
- **Sentry:** each project shows its first error once something fails. Reports carry the kind of error, its stack and the route, never names, phones or measurements.

## Deploying

1. **Database first:**
   - run `npm run db:migrate` with `MIGRATE_DATABASE_URL` set, from a trusted machine;
   - the first time, also give `alternote_app` its login password (the setup script does both).
2. **API:**
   - a Vercel project from `alternote_backend`, with framework "Other" and no build command;
   - `vercel.json` sets the region and sends `/api/v1/*` to the function.
3. **Check the first deploy:**
   - `GET <API>/api/v1/health` answers 200;
   - `POST <API>/api/v1/auth/sign-in` with a wrong password answers 401 with a JSON body, which shows request bodies reach the API;
   - then sign in from the preview app pointed at it.
4. **Worker:** run `ops/supabase-cron.sql` in Supabase's SQL editor, with the API address and the worker secret.
5. **Dashboard:** a Vercel project from `alternote_web` (framework Next.js), with `BACKEND_URL` set.
6. **App:**
   - `npx eas-cli build --profile preview --platform android` gives an installable file for pilot phones;
   - store builds use `--profile production`, and `npx eas-cli submit` sends them.

The order matters: migrations go out before the code that needs them.

## Changing the database

1. Change `src/models/schema.ts`, run `npm run db:generate`, and read the SQL it wrote.
2. A new boutique table gets its own security migration: row-level security forced, the boutique policy, and grants to `alternote_app`. The tenancy meta-test fails until every new route has an other-boutique case.
3. Migrations only add. A column or table to remove goes one release later, so the previous code still runs against the new database if a deploy is rolled back.
4. Apply migrations as the owner, never as `alternote_app`.

## Backups

- **Database:** Supabase Pro keeps daily backups for 7 days. Point-in-time recovery is a paid add-on; decide at launch, from the pilot's size.
- **Restore drill, once a month:** restore the latest backup into a new project, point a local API at it, sign in and open a bill. Then delete the project.
- **Files:** turn on versioning for the bucket, with a lifecycle rule that removes old versions after 30 days. A deleted or replaced photo can then be brought back for a month.
- **Secrets:** in Vercel's settings, on expo.dev, and in the owner's password manager. `.env.production` lives on one trusted machine only.

## Watching it

- **Uptime:** any uptime checker on `GET /api/v1/health`, every 5 minutes, alerting the owner.
- **Logs:** Vercel's function logs for errors, and Supabase's logs and usage page (database size, connections).
- **The worker:** a weekly look at what failed to send, as the owner in the SQL editor: `select kind, count(*) from outbox where status = 'failed' group by kind;`.
- **Errors:** Sentry on the API, dashboard and phones, once each has its DSN (B23).

## When something breaks

1. **Everyone, or one boutique?** Check `/api/v1/health`, then Vercel's and Supabase's status pages.
2. **A bad deploy:** in Vercel, go to Deployments and promote the last good one; this is instant. Because migrations only add, the old code still runs.
3. **Wrong data:**
   - the audit log holds every money, permission, stage and cancel event, with who made it and when;
   - payments are never edited: correct them with a reversing entry.
4. **A leaked secret:**
   - rotate it, then redeploy;
   - `JWT_SECRET` signs everyone out;
   - the worker secret also changes in Supabase Vault;
   - S3 keys change in IAM, and database passwords in Supabase.
5. **A lost or stolen phone:** the boutique's Admin pauses or removes the person, which ends their sessions at once.
6. **Afterwards:** tell the boutiques affected what happened and what, if anything, they should do. Note what to change so it doesn't happen again.
