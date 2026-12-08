# Decisions

Newest first within each group. "Settled" = the user decided. Add new rows here in the same change that acts on them.

## Build and stack

| ID | Decision | When |
|---|---|---|
| B2 | One repo per app: **backend**, **mobile** (`makhijasanya/alternote_beta`), **web dashboard**. Not a monorepo. | Nov 2026 |
| B1 | Hosting/deploy target is the user's separate call. Docs stay host-neutral; options go in the costing doc. | Nov 2026 |
| A15 | Google sign-in for **owners only**; staff use number + password. | Nov 2026 |
| A8 | Automatic WhatsApp to clients is **configurable per boutique**; default = the boutique's own number (via a WhatsApp provider, Studio plan+). Other settings: one AlterNote number, or prefilled-only (opens WhatsApp with text ready). | Nov 2026 |
| Q30 | **React Native + Expo, TypeScript** for the app (Android + iPhone). Next.js for the admin web dashboard. Flutter and the CRED NeoPOP library were considered and dropped; NeoPOP's pressed-button feel may be borrowed for primary actions. | Nov 2026 |
| Q31 | Docs before code, then build. No code without an approved plan. Doc set: architecture design, flows, build plan, DevOps, security, costing, UI/UX design system. | Nov 2026 |
| Q32 | Concurrency: version check on save, row lock before write, stage moves check the current stage, payments append-only, DB counters for numbers, the loser's screen refreshes to the winning version with a note. | Nov 2026 |
| Q3 | Real backend from day one. | Oct 2026 |
| Q1 | Mobile app first; admin web dashboard after. | Oct 2026 |
| Q4 | Offline is view-only in v1. | Oct 2026 |

## Identity and login

| ID | Decision |
|---|---|
| Tenancy | Tenants (boutiques) are separate; **users live inside one tenant**. The same phone number in two boutiques = two separate users with separate passwords, roles and data. |
| Q46/Q55 | Login finds the boutique from the mobile number: one → password; several → list of only that number's boutiques; none → "No boutique has added this number" (ask your boutique, or start one). |
| Q47 | Login = mobile + password. Admin sets a temporary password when adding staff; first sign-in confirms by OTP and the person sets their own password. Forgot password → OTP. 5 wrong → 10-minute lock. |
| Q48 | No profile picker. Daily open by PIN or fingerprint/face; full password after logout, 30 days, or a new phone. |
| Q50 | The boutique username becomes a unique **boutique code / handle** (invite links, future public page), not a login field. |
| Q51 | Staff and future customers are **separate** login systems. |
| Q52 | Removing a person deactivates their user in that boutique only. |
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
| R1–R11 | Technical recommendations in `architecture.md` marked Proposed — the user wants to review the whole architecture first. |
| Hosting | Deploy target (user's call; costing doc). |
| Figma | Whether design moves to Figma (Dev Mode / MCP). Not decided; prototype + design doc remain the design source. |
