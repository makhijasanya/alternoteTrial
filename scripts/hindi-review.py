"""Writes docs/hindi-review.csv: every line of the app and the web dashboard in English and Hindi, grouped by screen,
with an empty column for the boutique staff's comments (docs/hindi.md has the style they review against).

Run from this repo, with alternote_beta and alternote_web checked out beside it:  python3 scripts/hindi-review.py
Run it again after the wording changes. The Key column is how a comment finds its way back to the wording files."""
import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCES = [
    ('App', ROOT.parent / 'alternote_beta/src/i18n', 'en.json', 'hi.json'),
    ('Dashboard', ROOT.parent / 'alternote_web/src/i18n', 'web.en.json', 'web.hi.json'),
]


def lines(words, prefix=''):
    for key, value in words.items():
        if isinstance(value, dict):
            yield from lines(value, f'{prefix}{key}.')
        else:
            yield f'{prefix}{key}', value


def area(product, key):
    group = key.split('.')[0]
    return f"{product}: {re.sub(r'(?<!^)([A-Z])', r' \1', group).capitalize()}"


rows = []
for product, folder, english, hindi in SOURCES:
    hi = dict(lines(json.loads((folder / hindi).read_text())))
    rows += [(area(product, key), text, hi.get(key, ''), '', f'{product.lower()}:{key}')
             for key, text in lines(json.loads((folder / english).read_text()))]

# With a byte-order mark, so Excel shows the Hindi too.
with open(ROOT / 'docs/hindi-review.csv', 'w', newline='', encoding='utf-8-sig') as out:
    writer = csv.writer(out)
    writer.writerow(['Screen area', 'English', 'Hindi', "Staff's comment", 'Key'])
    writer.writerows(rows)
print(f'{len(rows)} lines in docs/hindi-review.csv')
