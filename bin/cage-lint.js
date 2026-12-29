#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const l = require('../src/lint.js');
const HELP = `cage-lint: format check for CAGE (5), SAM.gov UEI (12), DUNS (9) and NAICS (6) codes

Usage:
  cage-lint FILE.csv [--json] [--quiet]     lint a CSV (columns named cage, uei, duns, naics) or a list
  cat list.txt | cage-lint - [--json]        read stdin
  cage-lint --value 1ABC2 [--type cage]      check one value (type auto-detected if omitted)

Format only: a valid format does not mean the code is assigned or active in SAM.gov.
Exit code 1 if any value is invalid.`;

function parse(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--')) {
      const key = k.slice(2), nx = argv[i + 1];
      if (nx === undefined || nx.startsWith('--')) a[key] = true; else { a[key] = nx; i++; }
    } else a._.push(k);
  }
  return a;
}
function line(r) {
  const where = r.line ? `line ${r.line}, ${r.column}: ` : '';
  const tail = r.valid ? (r.duplicateOf ? ` (duplicate of line ${r.duplicateOf})` : '') + (r.info.length ? ` [${r.info[0]}]` : '') : ': ' + r.errors.join('; ');
  return `${r.valid ? 'ok ' : 'BAD'} ${where}${r.type} ${JSON.stringify(r.value)}${tail}`;
}

function main(argv) {
  const a = parse(argv);
  if (a.help || (argv.length === 0)) { console.log(HELP); return 0; }
  if (a.value !== undefined) {
    let r;
    try { r = l.check(String(a.value), a.type); } catch (e) { console.error(e.message); return 2; }
    console.log(a.json ? JSON.stringify(r, null, 2) : line(r));
    return r.valid ? 0 : 1;
  }
  const f = a._[0];
  let text;
  try { text = f === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(f, 'utf8'); } catch (e) { console.error('cannot read ' + f + ': ' + e.message); return 2; }
  const out = l.lintText(text);
  if (a.json) { console.log(JSON.stringify(out, null, 2)); return out.summary.invalid ? 1 : 0; }
  for (const r of out.rows) if (!a.quiet || !r.valid || r.duplicateOf) console.log(line(r));
  const s = out.summary;
  console.log(`checked ${s.checked}, valid ${s.valid}, invalid ${s.invalid}, duplicates ${s.duplicates}`);
  return s.invalid ? 1 : 0;
}
if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { main, parse };
