# AlterNote in Hindi

Milestone 8's Hindi guide: how the app's Hindi reads, which trade words stay in English, and what the tests check. The wording lives in `alternote_beta/src/i18n/hi.json`, beside `en.json`. Boutique staff check it before launch (the review list is at the end).

## Style

- Everyday spoken Hindi, the way staff talk in the shop, not textbook Hindi.
- Trade words the shop already says in English stay in English script: "Fitting के लिए तैयार", "Order cancel करें", "Bill में जोड़ें".
- Client names, notes, briefs, garment names and anything a person typed are never translated.
- Short buttons: a verb at the end ("Client जोड़ें", "Save करें", "मंज़ूर करें").
- Numbers use Latin digits in both languages, with Indian grouping: ₹1,25,000. Phone numbers, order and bill numbers stay as they are.
- Dates and weekdays follow the language: "गुरुवार, 10 दिसंबर".

## Words kept in English

| English | In Hindi lines | Not |
|---|---|---|
| Order, Orders | Order, Orders | ऑर्डर, आदेश |
| Bill, Invoice | Bill, Invoice | बिल, इनवॉइस |
| Fitting | Fitting | फिटिंग |
| Client | Client | क्लाइंट, ग्राहक |
| Advance | Advance | एडवांस |
| PIN | PIN | पिन |
| Stage | Stage | स्टेज, चरण |
| Plan | Plan | प्लान, योजना |
| Team | Team | टीम |
| Tailor | Tailor | दर्जी, टेलर |
| Delivery | Delivery | डिलीवरी |
| Payment | Payment | पेमेंट, भुगतान |
| Also kept | Approval, Approver, Alteration, Rush, Bridal, UPI, GST, WhatsApp, Workshop, Studio, Sheet, Tags, Notes, Mobile, Email, Password, Role, Trial, Refund, Discount, Alerts, Chat | |

## Words said in Hindi

| English | Hindi |
|---|---|
| Measurements | नाप (never "measurement") |
| Measurement sheets | नाप की sheets |
| Parts (of an order) | हिस्से |
| Received | मिला |
| In progress | काम चालू |
| For fitting | Fitting के लिए |
| Fitting approved | Fitting ठीक |
| Completed | तैयार |
| Delivered | दे दिया |
| Balance due, money owed | पैसे बाकी |
| Approve / Decline | मंज़ूर करें / मना करें |
| Edit | बदलें |
| Add | जोड़ें |
| All | सब |
| Overdue | देर हो गई |

The prototype's `HI` list in `concepts/the-rail-src/core.js` was the starting point.

## Fonts

Hindi text uses Noto Sans Devanagari (400, 700) and headings Noto Serif Devanagari (600). Both carry Latin letters too, so a line mixing scripts reads as one face. The wordmark and the numbers face stay as they are.

## What the tests check (alternote_beta)

- `tests/i18n.test.ts`:
  - English and Hindi have the same keys, and each message fills in the same values;
  - no Hindi line uses a rendering from the "Not" column above, or "measurement".
- `tests/pseudo.test.tsx`: the app runs in a test language that wraps every wording in ⟪ ⟫. The Admin's and a tailor's main screens fail on any text, label or placeholder that is neither wording nor data from the server, so nothing is left in English by accident.

## For the boutique staff who review it

Ask 2 or 3 people (an owner, a manager, a tailor) to use the app in Hindi for a day and note:
- anything they would say differently in the shop;
- any English word they would rather see in Hindi, or the other way round;
- anything cut off or crowded on their phone.

They can also go through `docs/hindi-review.csv` (made by `python3 scripts/hindi-review.py`; run it again after the wording changes): every line of the app and the web dashboard in English and Hindi, by screen, with a column for their comments. Text in `{ }` is filled in by the app (a name, a number); only the words around it need checking.

Changes go into `hi.json` (the dashboard's own lines: `web.hi.json`); a rule that changes goes into this file and the test's list.
