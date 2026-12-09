# AlterNote UI/UX

How the phone app looks and moves, from Milestone 3 on. The clickable prototype (`concepts/the-rail-src`, built into `concepts/the-rail.html`) is the reference for every screen this doc doesn't change; colours, type and the Hindi style are in the architecture skill's `design.md`. Settled: keep the prototype's look and polish it, no redesign (design.md). The measurement settings are the one area redesigned here (Q16).

## Navigation

**Root screens** (the ones a dock tab opens) carry a **top bar**:
- the stitch-star and AlterNote on the left;
- on the right: Alerts (bell, with a count; Milestone 6), Chats (with the unread count; Milestone 5), and the person's photo or initials.

The avatar opens the **account sheet**: my profile (name, PIN), app language, switch boutique (when the person has more than one), sign out. This replaces Milestone 1's Profile tab. Inner screens have a Back link instead of the top bar.

**Dock** (bottom bar): what a role can do decides its tabs, from the allowed actions the server sends (never from role names).

| Role can | Tabs, left to right |
|---|---|
| Admin | Orders · Clients · **+** · Bills · Studio |
| book orders, see clients | Orders · Clients · **+** · Workshop · Messages (if needed) |
| see clients, not book | Orders · Clients · Workshop |
| neither (tailors) | My orders · Bench · Messages |

Rules:
- The **+** is dead centre. It shows only with `orders.book` or `clients.add`, and opens the **create sheet**: new order, new alteration, new client (each only if allowed).
- A role without + whose tab count leaves the bar unbalanced gets a Messages tab.
- Bills appears only with `bills.view`. Studio appears only with a `settings` action; it also holds Workshop, Analytics (Admin, M4) and Messages tiles.
- The Home tab goes: **Orders is the landing screen**, with the day's numbers at its top.
- Until Bills (M4) and Messages (M5) exist, their tabs and tiles are left out, not shown empty.

## Screens

Milestone tags say when each arrives. ✓ means built.

**Orders** ✓ (M3), the landing screen:
- a dateline and the role's numbers: in work, due this week, overdue, and "to collect" with `bills.view`;
- search (client, order number, garment) and filter chips with counts: All, Rush, Overdue, Waiting approval, Alterations, Cancelled;
- arranged **by delivery date** (day groups on a thread, late ones in the late colour, near ones in zari) or **by stage** (one group per stage);
- delivered orders fold into "Delivered recently";
- tailors see only their assigned orders, titled My orders.

**Order ticket** ✓ (M3): the tag card at full size.
- client (first name only for tailors), order number in mono, delivery countdown, fitting date line;
- the 6-stop stage bar;
- parts with their tailors and done ticks, reference photos, brief, tags;
- the stage action for this role: the next step, ask for approval, or nothing;
- sibling orders of a booking set;
- the order chat entry (M5) and the bill link (M4, `bills.view`).

**Booking** ✓ (M3), from + → New order: client → parts → details → review.
- **Client:** search, or add one inline.
- **Parts:** pick a sheet per part; body values prefill from the client, garment values are typed; a tailor per part.
- **Details:** delivery date, fitting date, tags, brief, up to 5 reference photos, the approver when there are two or more.
- **Review:** order numbers and the money checks.
- After saving, the **measurement sync sheet** asks to update the client's saved measurements: **Update** is primary, "Only this order" secondary (Q18).
- A booking set (several garments for one client) makes sibling orders sharing one bill.

**Alteration** ✓ (M3), from + → New alteration: client, garment description, made by us or not, instructions, up to 3 photos, target measurements (current → target), tailors, delivery date.

**Approvals** ✓ (M3): the Waiting approval filter on Orders. Each request shows who asked, what, and the reason, with Approve / Decline. Alerts (M6) also open them.

**Clients** ✓ (M2a), with these additions:
- an "In work" dot and a "By upcoming work" arrangement (M3);
- the client card gains an Orders section (M3) and an Account section (M4).

**Workshop / Bench** ✓ (M3): who is making what, by delivery date. For tailors it is their own bench.

**Studio** ✓ (M2a):
- tiles for Team, Roles, Measurement sheets, Measurements library and Boutique profile;
- M3 adds Workshop. Analytics (M4), Messages (M5), WhatsApp and reminders (M6) and Plan (M7) follow.

**Sheets** (bottom sheets) handle every confirmation:
- stage move;
- fitting approved / needs changes;
- move back or reopen, with a reason;
- cancel or ask to cancel, with reason and charge;
- delete and erase;
- measurement sync;
- GSTIN (M4).
Each has one primary button and a quiet Cancel.

## Measurement settings (Q16)

As built in Milestone 2a, and kept:
- **Measurement sheets:** the boutique's sheets in order. Add one from AlterNote's library (one tap) or blank. A sheet editor shows the measurements as switches grouped by part of the body (upper, lower, full length). Deleting a sheet asks first.
- **Measurements library:** every measurement, with its part of the body and kind.
  - Body measurements are lengths kept on the client.
  - Garment measurements are a length or a choice (Flare: Kali, A-line…) kept on an order part.
  - Renaming keeps saved values; deleting takes the measurement off every sheet and keeps values already taken.
- **On a client:** the dress form with four key points, then the zone lists. Every value opens the tape sheet: type it, or nudge by a quarter inch (half a centimetre). Shown in the boutique's unit.
- **On an order part (M3):** the part's sheet in zone order. Body values prefill from the client and can be changed for this order; garment values start empty. A Tailor sees only their own parts' measurements, read-only.

## Components

Built:
- Screen, Heading, Field, Choices (one or many), Toggle, Row, Button (primary, ghost, danger), Banner, Sheet, GroupLabel;
- Photo, PhotoPicker, DressForm, MeasureSheet, ClientForm.

Added in M3:
- **TopBar** and **AccountSheet**;
- **Dock**: our own tab bar with the centre +;
- **CreateSheet**;
- **OrderCard**: the tag card in lists, with stamps for Rush, Bridal and Alteration;
- **StageBar**: 6 stops, the current one filled;
- **DayGroup**: a date heading with "in N days", "today" or "N days late";
- **Sums**: the numbers strip;
- **FilterChips**, chips with counts;
- **Segmented**: By delivery date / By stage.

## States and wording

- **Loading:** nothing flashes. A screen shows when its data arrives; lists keep the last data while refreshing.
- **Empty:** one plain line saying what to do, such as "No orders due. Tap + to book one." A search with no match names what was searched.
- **Refusals:** the server's code in the person's language in a late Banner, next to the action. A stale save restarts the form with the note (B12).
- **Offline (M8):** a banner, and read-only.
- **Dates:** "Today", "Tomorrow", "In 3 days", "2 days late"; full dates like 14 Feb, or Thu 14 Feb on order tickets.
- **Numbers:** Indian grouping (₹1,25,000) in mono for money and order numbers.

## Accessibility

As design.md:
- touch targets ≥ 44 points; text contrast ≥ 4.5:1;
- every icon button and photo labelled;
- reduced motion respected; no sideways scroll at 360–430 points wide.

Two additions: the dock's + reads "Add an order, alteration or client", and the stage bar reads "Stage 3 of 6: Ready for fitting".
