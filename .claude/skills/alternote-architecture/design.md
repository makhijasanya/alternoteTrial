# Design

Settled: keep the prototype's look and polish it (no redesign). Source of truth for values: `concepts/the-rail-src/styles-base.css` (`:root` + dark block) and `styles-round3.css`. Navigation, the screen list, the measurement settings (Q16), components and wording are in `docs/ui-ux.md` (Milestone 3 on); this file holds the tokens, type and Hindi style.

## Brand
- Name **AlterNote**. Mark: the eight-arm stitch-star + wordmark in Hanken Grotesk 800.
- The word "rail" never appears in the UI.

## Tokens (Wine & Ivory)

| Token | Light | Dark | Use |
|---|---|---|---|
| ivory | #faf6ef | #161013 | page background |
| paper | #fffdf8 | #221a1e | cards, sheets, inputs |
| sunken | #f2ebdf | #100b0d | pressed rows, wells |
| wine | #2b1620 | #f5ebe4 | text, headings |
| mauve | #6e6168 | #bcaab2 | secondary text |
| faint | #a1949b | #84747c | hints, phone numbers in lists |
| linen | #e6dccf | #3a2d33 | borders, dividers |
| rose | #d9385e | #ee5d80 | primary actions, active |
| rose-ink | #b8264b | #f27a97 | rose text on light |
| zari | #a8741f | #d8a750 | occasions, fitting date, highlights |
| ok | #2f7d5b | #5cc18f | paid, done |
| late | #b4233c | #f0708a | overdue, errors |

Tokens live in one JSON source that generates the RN theme and the web CSS variables, so the apps can't drift.

## Type
- **Gloock**: display headings, key numbers.
- **Hanken Grotesk** (400–800): all UI.
- **IBM Plex Mono**: phone numbers, order/invoice numbers, amounts.
- Devanagari (B19): in Hindi, text uses Noto Sans Devanagari (400, 700) and headings Noto Serif Devanagari (600); both carry Latin letters, so mixed lines read as one face.

## Key components and rules
- **Dock**: the + is always dead centre; a role whose tab count leaves the bar unbalanced gets a Messages tab (an even number of tabs beside the +, an odd number without one).
- **Register A–Z**: plain list rows (≥56 px), sticky side index, letter bubble on drag.
- **Order ticket**: tag card with stamps, countdown, fitting date line, 6-stop stage bar, parts with tailor names and done ticks.
- Sheets for confirmations (stage, cancel with reason, GSTIN, measurement sync, move back/reopen).
- Touch targets ≥ 44 px; text contrast ≥ 4.5:1; every icon button labelled; reduced-motion respected; no sideways scroll at 360–430 px.
- Web dashboard: admin-only, ≥1280×800, orders board with 5 stage columns, side drawer for details.

## Hindi
Everyday Hindi with common English words kept in English script: Order, Bill, Fitting, Advance, UPI, PIN, Client, Stage. Examples: "काम चालू", "Fitting के लिए तैयार", "पैसे बाकी", "A से Z". Client names, notes and briefs are never translated. Latin digits with Indian grouping (₹1,25,000) in both languages; dates follow the language. The glossary (words kept in English, words said in Hindi, renderings ruled out) is `docs/hindi.md`; the app's tests enforce it.
