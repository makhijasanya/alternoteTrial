# Business rules

All Settled. The prototype (`concepts/the-rail-src/`) implements each one; `core.js` `calc()` is the reference for bill maths.

## Numbering
- `ORD-YYYY-NNNN-S`: NNNN = booking group (yearly counter per boutique, resets 1 Jan), S = sibling suffix -1, -2. `INV-YYYY-NNNN` and `ALT-YYYY-NNNN` have their own counters. All immutable.
- Sibling orders share one invoice and link to each other.

## Orders and stages
- Invoice → orders → parts. Each part has one measurement sheet, values, a done tick and its tailors. One stage per order (Q36 open).
- Stages: 0 Received, 1 In progress, 2 For fitting, 3 Fitting approved, 4 Completed, 5 Delivered.
- Client WhatsApp only on entering In progress, For fitting, Delivered (staff can skip on the confirm sheet). Fitting approved and Completed are internal.
- At For fitting: **Fitting approved** (moves on, no message) or **Needs changes** (optional note → back to In progress; part tailors alerted).
- Direct mode moves forward after a confirm sheet; request mode raises an approval to the order's approver. Moving to fitting with parts not done shows a warning.
- Back one stage, or reopen Delivered → Completed: Admin + approvers only, reason required, alerts sent.
- Only `orders.create` roles book orders. Overdue = due before today and not Delivered/Cancelled; swept daily 00:01 IST; 48 h delivery alert; fitting reminder the day before.

## Cancel and refund
- Orders are cancelled, never deleted. Reason required (default "Prefer not to say"); optional cancellation charge; cancel mode per role.
- The cancelled order's lines drop off the bill; its charge is added as an extra. Siblings stay.
- Charge > money received → the difference is owed. Money received > new total → **Refund due**. Mark refunded takes an amount (partial allowed) and a method.
- Alerts to the order's tailors, approver and Admin.

## Bills
```
total = Σ live lines − discounts + extras + GST(if gst_on)        balance = total − (payments − refunds)
```
- Status: paid (balance 0), partially paid, pending, refund due (credit > 0), void (all lines cancelled, nothing held), merged.
- GST switch per invoice: on → "Tax invoice" with GSTIN; off → "Bill". Turning on without GSTIN prompts for it.
- GST per line (Q14): each line at its own rate, the bill's unless changed; extras at the bill's rate; rounded once, to the paisa (B14).
- Discounts come off the garments only: an order's off its own lines, then whole-bill ones off what is left, shared by amount. Neither can be more than the lines it comes off. A cancellation charge stays as it is (B14).
- Payments: advance / payment / full / refund / reversal, with method, who, when. Append-only.
- Mark fully paid records the balance with a method. Only `billing.record_payment` roles.
- Add an earlier order (`billing.merge`): same client; its orders, lines, discounts and extras move; its payments stay where they were recorded and count here; the old invoice becomes "merged into" and shows ₹0; Admin notified when non-admins do it (with alerts, M6).
- Alteration invoices are created by hand.

## Payment collection and reminders
- UPI "Pay now" deep link + QR in payment requests and reminders; staff mark received.
- Reminders while a balance is due: at For fitting; N days before delivery; N and M days after; each configurable (on/off, days); stop after the last.

## Measurements
- Body measurements on the client (zones upper / lower / full). Sheet values on each order part, prefilled from body fields.
- On saving an order whose body fields differ: popup "Update {name}'s saved measurements too?" — Update (primary) / Only this order.
- Alteration measurements (current → target) live on the alteration only.
- Removing a field from a sheet never deletes stored values.

## Removing a member
Removing someone from a boutique archives their link (instant; see `architecture.md`). Their open work:

| They had | What happens |
|---|---|
| Parts not yet done | Part shows **"Needs a tailor"**; the order keeps its stage; the order's approver (or Admin when there is none) is alerted and reassigns with one tap. |
| Parts already done | Nothing changes. |
| Orders they approve | Requests go to Admin; the order shows "Approver removed. Requests come to you." until a new approver is picked. |
| Requests they raised, still waiting | Stay open, marked "Raised by a removed member"; approved or rejected as usual. |
| Messages, history, payments they recorded | Kept; their name shows as "Name (removed)". |

## Register
- Opens A to Z: plain list, name + grey mono phone, rose dot if orders in work, side A–Z index (tap/drag; dimmed letters disabled; hidden while searching). Second view: By upcoming work cards.

## Alerts and reminders
- **Who hears:** an order's alerts reach its tailors, whoever decides its requests (its approver, or the Admins when there is none) and the Admins, never the person who acted. Each shows in the app and goes to their phones.
- **Team alerts:** new order, cancelled, approval request (the Admins again after 6 hours if no one acts), request decided, delivery in 48 hours, fitting tomorrow, overdue (swept daily at 00:01 IST), needs changes, moved back, reopened, needs a tailor after a removal, a bill merged by a non-Admin, a session ended by 5 wrong PINs. The boutique switches delivery, overdue, new orders and approvals alerts on or off.
- **Client WhatsApp:** on booking, In progress, For fitting, Delivered and a cancel (staff can switch it off on the sheet), in the client's language (or the boutique's). Payment reminders while a balance is due: at For fitting, N days before delivery, N and M days after; one a day per bill; they move when the delivery date changes.
- **Times:** reminders go at 10:00 IST on their day.

## Messages
- Everyone is in the boutique's **Workroom**. Direct chats (one per pair) and named groups take only people on the team.
- An **order's chat** is for its tailors, its approver and roles that see all orders. It turns read only once the order is Completed (or Delivered) or cancelled, and then leaves the Messages list; it stays readable from the order.
- **Unread**: messages from others since the person last read the chat (up to the newest message shown on screen), or since they joined the team.
- **Files**: photos (JPEG, PNG, WebP), PDFs and voice notes up to 59 s, each up to 5 MB.
- **Order cards**: number, title and stage for everyone in the chat; the client only for people who may open the order. Not offered inside an order's own chat.

## Plans and trial
- Plans (B18): Solo ₹499 (50 clients, 1 person, 2 sheets), Studio ₹799 (150, 3, 5; WhatsApp, reminders), Growth ₹1,499 (no client or sheet limit, 5 people; team chat, analytics, web), Pro ₹2,499 (10 people; custom roles, hide names), Couture ₹3,999 (everything). Yearly: 12 months less 20%, whole rupees.
- Locked features visible with a lock naming the plan that brings them; limits (the team counts the owner) block new adds only.
- Without WhatsApp on the plan, client messages and reminders go by hand (wa.me); without team chat, every chat is locked.
- Only an Admin chooses the plan; it applies at once. Payments are off (B16): choosing records it and charges nothing.
- Trial 14 days: banner + push day 11 (10:00 India time), full-screen reminder day 14, read-only from day 15 (choosing a plan still works); data never deleted.
