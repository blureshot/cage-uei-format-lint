'use strict';
const test = require('node:test');
const assert = require('node:assert');
const l = require('../src/lint.js');

test('CAGE', () => {
  assert.ok(l.checkCage('1ab23').valid);
  assert.strictEqual(l.checkCage('1ab23').value, '1AB23');
  assert.match(l.checkCage('1AB23').info[0], /US entities/);
  assert.match(l.checkCage('K1234').info[0], /NCAGE/);
  assert.ok(!l.checkCage('1OB23').valid);
  assert.ok(!l.checkCage('1AB2').valid);
  assert.ok(!l.checkCage('1A-23').valid);
});

test('UEI', () => {
  assert.ok(l.checkUei(' zqgghjh74dw7 ').valid);
  assert.ok(!l.checkUei('ZQGGHJH74DW').valid);
  const r = l.checkUei('QWERTY1234IO');
  assert.ok(!r.valid);
  assert.match(r.errors[0], /I or O/);
  assert.ok(l.checkUei('123456789012').info.length);
});

test('DUNS', () => {
  assert.ok(l.checkDuns('12-345-6789').valid);
  assert.strictEqual(l.checkDuns('12-345-6789').value, '123456789');
  assert.ok(!l.checkDuns('12345678').valid);
  assert.match(l.checkDuns('1234567890123').errors[0], /DUNS\+4/);
  assert.ok(!l.checkDuns('12345678A').valid);
});

test('NAICS', () => {
  const r = l.checkNaics('236220');
  assert.ok(r.valid);
  assert.match(r.info[0], /Construction/);
  assert.ok(!l.checkNaics('995000').valid);
  assert.ok(!l.checkNaics('2362').valid);
  assert.ok(l.checkNaics('541511').valid);
});

test('detect', () => {
  assert.strictEqual(l.detect('1AB23'), 'cage');
  assert.strictEqual(l.detect('236220'), 'naics');
  assert.strictEqual(l.detect('12-345-6789'), 'duns');
  assert.strictEqual(l.detect('ZQGGHJH74DW7'), 'uei');
  assert.strictEqual(l.detect('abc'), null);
  assert.ok(!l.check('abc').valid);
  assert.throws(() => l.check('1AB23', 'ein'));
});

test('csv split with quotes', () => {
  assert.deepStrictEqual(l.splitCsvLine('"A, Inc",1AB23,"x""y"', ','), ['A, Inc', '1AB23', 'x"y']);
});

test('lint CSV with headers and duplicates', () => {
  const fs = require('node:fs');
  const out = l.lintText(fs.readFileSync(require('node:path').join(__dirname, '..', 'examples', 'vendors.csv'), 'utf8'));
  assert.deepStrictEqual(out.columns, { cage_code: 'cage', uei: 'uei', duns: 'duns', naics: 'naics' });
  assert.strictEqual(out.summary.checked, 16);
  assert.strictEqual(out.summary.invalid, 5);
  assert.strictEqual(out.summary.duplicates, 2);
  const bad = out.rows.filter((r) => !r.valid).map((r) => r.line + ':' + r.type);
  assert.deepStrictEqual(bad, ['3:CAGE', '3:UEI', '3:DUNS', '4:DUNS', '5:NAICS']);
});

test('lint plain list auto-detects', () => {
  const out = l.lintText('1AB23\nZQGGHJH74DW7\n541511\nfoo\n');
  assert.strictEqual(out.summary.checked, 4);
  assert.strictEqual(out.summary.invalid, 1);
  assert.deepStrictEqual(out.rows.map((r) => r.type), ['CAGE', 'UEI', 'NAICS', 'unknown']);
});
