# CAGE code, SAM.gov UEI, DUNS and NAICS format checker

[![test](https://github.com/blureshot/cage-uei-format-lint/actions/workflows/test.yml/badge.svg)](https://github.com/blureshot/cage-uei-format-lint/actions/workflows/test.yml)
[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/blureshot/cage-uei-format-lint)

**Open the page:** https://blureshot.github.io/cage-uei-format-lint/

Catch typos in vendor and subcontractor lists before they reach a proposal, a CRM import or a SAM.gov search. Checks the format of the four identifiers that show up in US federal contracting data, one value at a time or as a CSV batch. Browser page plus a Node CLI (`cage-lint`), no dependencies, MIT licensed.

| Code | Format checked | Notes |
|---|---|---|
| CAGE | 5 characters, A-Z and 0-9, no letters I or O | Codes of US entities usually have a digit in positions 1 and 5; a letter there is the NCAGE pattern used outside the US (reported as info) |
| UEI (SAM.gov) | 12 characters, A-Z and 0-9, no letters I or O | Replaced DUNS for federal awards on April 4, 2022 |
| DUNS | 9 digits | Dashes and spaces ignored; 13 digits is flagged as DUNS+4 |
| NAICS | 6 digits | First two digits must be a NAICS sector (11, 21, 22, 23, 31-33, 42, 44-45, 48-49, 51-56, 61, 62, 71, 72, 81, 92) |

Format only: a value that passes is well formed, not necessarily assigned or active. Nothing is looked up online.

## Command line

Node.js 18 or newer, nothing to install:

```
git clone https://github.com/blureshot/cage-uei-format-lint
cd cage-uei-format-lint

$ node bin/cage-lint.js --value 1AB23
ok  CAGE "1AB23" [digit in positions 1 and 5: the usual pattern of codes assigned to US entities]

$ node bin/cage-lint.js examples/vendors.csv --quiet
BAD line 3, cage_code: CAGE "5O9K1": contains the letter I or O (not used, to avoid confusion with 1 and 0)
BAD line 3, uei: UEI "QWERTY1234IO": contains the letter I or O (not used, to avoid confusion with 1 and 0)
BAD line 3, duns: DUNS "12345678": must be 9 digits, got 8
BAD line 4, duns: DUNS "1234567890123": must be 9 digits, got 13 (looks like DUNS+4, keep the first 9)
ok  line 5, cage_code: CAGE "1AB23" (duplicate of line 2) [digit in positions 1 and 5: the usual pattern of codes assigned to US entities]
ok  line 5, uei: UEI "ZQGGHJH74DW7" (duplicate of line 2)
BAD line 5, naics: NAICS "995000": first two digits 99 are not a NAICS sector
checked 16, valid 11, invalid 5, duplicates 2

$ cat codes.txt | node bin/cage-lint.js - --json
```

CSV: comma, semicolon or tab separated, quoted fields supported. Columns are recognized by header (`cage`, `cage_code`, `ncage`, `uei`, `sam_uei`, `unique_entity_id`, `duns`, `duns_number`, `naics`, `naics_code`, `primary_naics`); other columns are skipped. Without such headers every cell is checked and its type is detected from its length. Exit code 1 if any value is invalid.

The example values in `examples/vendors.csv` are made up for the tests.

## Homebrew

```sh
brew install blureshot/tap/cage-uei-format-lint
cage-lint --help
```

## Docker

Public image (`node:20-alpine`, runs as a non-root user):

```sh
docker run --rm ghcr.io/blureshot/cage-uei-format-lint --value 1AB23
docker run --rm ghcr.io/blureshot/cage-uei-format-lint --value ZQGGHJH74DW7 --type uei
docker run --rm -i ghcr.io/blureshot/cage-uei-format-lint - < vendors.csv
```

## Library

```js
const l = require('./src/lint.js');
l.checkUei('ZQGGHJH74DW7').valid;   // true
l.checkCage('5O9K1').errors;        // [ 'contains the letter I or O ...' ]
l.lintText(csvText).summary;        // { checked, valid, invalid, duplicates }
```

## Tests

```
node --test test/*.test.js
```

## Related

To find the company, address and status behind a CAGE code, search [CAGELookup](https://cagelookup.com/?utm_source=github&utm_medium=readme&utm_campaign=cage-uei-format-lint).

## License

MIT
