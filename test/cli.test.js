'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const bin = path.join(__dirname, '..', 'bin', 'cage-lint.js');
const csv = path.join(__dirname, '..', 'examples', 'vendors.csv');

test('cli lints csv', () => {
  const r = spawnSync(process.execPath, [bin, csv]);
  assert.strictEqual(r.status, 1);
  const out = r.stdout.toString();
  assert.match(out, /BAD line 3, cage_code: CAGE "5O9K1": contains the letter I or O/);
  assert.match(out, /duplicate of line 2/);
  assert.match(out, /checked 16, valid 11, invalid 5, duplicates 2/);
});

test('cli single value and stdin', () => {
  const r = spawnSync(process.execPath, [bin, '--value', '1AB23']);
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout.toString(), /^ok +CAGE "1AB23"/);
  const s = spawnSync(process.execPath, [bin, '-', '--json'], { input: '541511\n' });
  assert.strictEqual(s.status, 0);
  assert.strictEqual(JSON.parse(s.stdout.toString()).summary.valid, 1);
});
