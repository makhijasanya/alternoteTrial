# What AlterNote costs to run, per boutique

Milestone 7's costing doc. It works out what each boutique costs AlterNote each month, and what each plan leaves over. Nothing here is switched on yet: under decision B16 no paid service runs until you choose to start one. Prices were checked in December 2026. Where an official rate card couldn't be read, the figure comes from a third-party summary and is marked *(est.)*. Confirm those before signing up.

Exchange rate used: **₹88 = $1**.

## Fixed costs (the whole service, whatever the number of boutiques)

| Service | Plan | Per month | Notes |
|---|---|---|---|
| Vercel (API + web dashboard) | Pro | $20 ≈ ₹1,760 | One deploying seat, with $20 of usage credit included. Pilot traffic fits inside the credit. |
| Supabase (Postgres, Realtime, Cron) | Pro | $25 ≈ ₹2,200 | One Micro database is covered by the $10 compute credit. 8 GB disk and 250 GB egress included. |
| Expo (builds and updates) | Free while building | ₹0 | Push notifications cost nothing. Paid build plans only matter for frequent store builds *(est.)*. |
| Sentry (error reports) | Developer (free) | ₹0 | Enough for a pilot. |
| **Total** | | **≈ ₹3,960** | Plus 18% GST on the invoices if AlterNote is GST-registered and can't claim it back. |

At scale, the first extra is a larger Supabase compute size, from about 1,000 active boutiques *(est. $15 a month more)*.

## Variable costs (per boutique, per month)

A typical boutique is assumed to have:
- 40 orders a month;
- 5.5 client WhatsApp messages per order: placed, in progress, for fitting, delivered, plus about 1.5 payment reminders;
- 300 shrunk photos a month, at 300 KB each;
- 5 SMS codes for signups, setups and password resets. Daily sign-in uses the PIN, so it needs no SMS.

| Item | Unit price | Per typical boutique |
|---|---|---|
| WhatsApp utility messages (Meta, India) | ₹0.145 each since 1 Oct 2026 *(est.)* | 220 × ₹0.145 ≈ **₹32** |
| WhatsApp provider fee | Varies by provider; some charge a monthly platform fee | Not counted. The AlterNote-number mode shares one account, so the fee is spread. |
| SMS codes (MSG91) | ₹0.18–0.25 each *(est.)* | 5 × ₹0.25 ≈ **₹1.25** |
| Photo storage (S3 Mumbai) | about $0.025 per GB-month | about 1 GB a year → **₹2–5** |
| Photo downloads (S3 egress) | free up to 100 GB a month per AWS account, then about $0.11 per GB | **₹0** at pilot scale |
| Push alerts (Expo) | free | ₹0 |

**Per boutique: about ₹5 without WhatsApp (Solo), and ₹40–90 with it.** A Growth boutique with about 100 orders sends about 550 messages, which is about ₹80.

## What each plan leaves over

The prices are taken as GST-inclusive, so AlterNote keeps the price ÷ 1.18. Razorpay subscriptions take about 2% plus GST *(est.)* once payments are on.

| Plan | Price | Kept after GST | Gateway | Variable cost | Left over | Yearly (20% off), per month |
|---|---|---|---|---|---|---|
| Solo | ₹499 | ₹423 | ₹10 | ₹5 | **₹408** | ₹325 |
| Studio | ₹799 | ₹677 | ₹16 | ₹40 | **₹621** | ₹489 |
| Growth | ₹1,499 | ₹1,270 | ₹30 | ₹90 | **₹1,150** | ₹902 |
| Pro | ₹2,499 | ₹2,118 | ₹50 | ₹110 | **₹1,958** | ₹1,544 |
| Couture | ₹3,999 | ₹3,389 | ₹80 | ₹150 | **₹3,159** | ₹2,497 |

## Break-even and what moves it

- **Break-even:** about **7 Studio boutiques** cover the ≈ ₹3,960 fixed cost, or 9 on yearly Studio.
- **Trial boutiques** cost about the variable cost each for 14 days, and nothing after: from day 15 they are read-only, and read-only boutiques send no WhatsApp messages.
- **WhatsApp is the only cost that grows with use.** A boutique sending 3× the assumed messages still leaves Studio over ₹550 a month. Marketing messages cost about 6× utility, so AlterNote sends none.
- **Watch:** Meta's rate changes (the October 2026 change made utility messages inside the 24-hour window billable), and the provider's monthly fee once one is chosen.

## Sources

- [Supabase pricing](https://supabase.com/pricing) and [compute usage](https://supabase.com/docs/guides/platform/manage-your-usage/compute)
- [Vercel Pro plan](https://vercel.com/docs/plans/pro-plan) and [Vercel pricing](https://vercel.com/pricing)
- [WhatsApp Business Platform pricing (Meta)](https://developers.facebook.com/docs/whatsapp/pricing); India rate from [AiSensy's October 2026 update](https://m.aisensy.com/blog/whatsapp-pricing-update-october-2026/) *(est.)*
- MSG91 range from [productgrowth.in's MSG91 comparison](https://productgrowth.in/tools/compare/msg91-vs-twilio-vs-kaleyra/) and [Message Central's India OTP pricing](https://www.messagecentral.com/en-in/blog/sms-otp-pricing-india) *(est.)*
