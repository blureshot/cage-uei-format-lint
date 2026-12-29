/* Format checks for US federal contractor identifiers: CAGE, SAM.gov UEI, DUNS, NAICS.
   Format only: a valid format does not mean the code is assigned or active. No dependencies. */
(function (root) {
  'use strict';
  var NAICS_SECTORS = {
    '11': 'Agriculture, Forestry, Fishing and Hunting', '21': 'Mining, Quarrying, and Oil and Gas Extraction', '22': 'Utilities',
    '23': 'Construction', '31': 'Manufacturing', '32': 'Manufacturing', '33': 'Manufacturing', '42': 'Wholesale Trade',
    '44': 'Retail Trade', '45': 'Retail Trade', '48': 'Transportation and Warehousing', '49': 'Transportation and Warehousing',
    '51': 'Information', '52': 'Finance and Insurance', '53': 'Real Estate and Rental and Leasing',
    '54': 'Professional, Scientific, and Technical Services', '55': 'Management of Companies and Enterprises',
    '56': 'Administrative and Support and Waste Management and Remediation Services', '61': 'Educational Services',
    '62': 'Health Care and Social Assistance', '71': 'Arts, Entertainment, and Recreation', '72': 'Accommodation and Food Services',
    '81': 'Other Services (except Public Administration)', '92': 'Public Administration'
  };

  function clean(v) { return String(v === undefined || v === null ? '' : v).trim().replace(/^["']|["']$/g, '').trim(); }
  function res(type, input, value, errors, info) { return { type: type, input: input, value: value, valid: errors.length === 0, errors: errors, info: info || [] }; }
  function charIssues(v, allowed) {
    var e = [];
    if (/[IO]/.test(v)) e.push('contains the letter I or O (not used, to avoid confusion with 1 and 0)');
    var bad = v.replace(allowed, '');
    if (bad) e.push('contains characters other than A-Z and 0-9: ' + JSON.stringify(bad.split('').filter(function (c, i, a) { return a.indexOf(c) === i; }).join('')));
    return e;
  }

  function checkCage(input) {
    var v = clean(input).toUpperCase(), e = [], info = [];
    if (v.length !== 5) e.push('must be 5 characters, got ' + v.length);
    e = e.concat(charIssues(v, /[A-Z0-9]/g));
    if (!e.length) {
      if (/^[0-9].{3}[0-9]$/.test(v)) info.push('digit in positions 1 and 5: the usual pattern of codes assigned to US entities');
      else info.push('letter in position 1 or 5: pattern used for NCAGE codes of entities outside the US');
    }
    return res('CAGE', input, v, e, info);
  }

  function checkUei(input) {
    var v = clean(input).toUpperCase(), e = [];
    if (v.length !== 12) e.push('must be 12 characters, got ' + v.length);
    e = e.concat(charIssues(v, /[A-Z0-9]/g));
    var info = [];
    if (!e.length && /^[0-9]+$/.test(v)) info.push('all digits: check that this is not a DUNS or another number pasted into the UEI field');
    return res('UEI', input, v, e, info);
  }

  function checkDuns(input) {
    var raw = clean(input), v = raw.replace(/[-\s]/g, ''), e = [];
    if (!/^[0-9]*$/.test(v)) e.push('must contain digits only');
    if (v.length !== 9) e.push('must be 9 digits, got ' + v.length + (v.length === 13 ? ' (looks like DUNS+4, keep the first 9)' : ''));
    return res('DUNS', input, v, e, ['DUNS was replaced by the SAM.gov UEI on April 4, 2022 for federal awards']);
  }

  function checkNaics(input) {
    var v = clean(input), e = [], info = [];
    if (!/^[0-9]*$/.test(v)) e.push('must contain digits only');
    if (v.length !== 6) e.push('must be 6 digits for a national industry code, got ' + v.length);
    var sec = NAICS_SECTORS[v.slice(0, 2)];
    if (v.length >= 2 && /^[0-9]{2}/.test(v)) {
      if (!sec) e.push('first two digits ' + v.slice(0, 2) + ' are not a NAICS sector');
      else info.push('sector ' + v.slice(0, 2) + ': ' + sec);
    }
    return res('NAICS', input, v, e, info);
  }

  var CHECKS = { cage: checkCage, uei: checkUei, duns: checkDuns, naics: checkNaics };

  /* Guess the type from the shape of the value. */
  function detect(input) {
    var v = clean(input), d = v.replace(/[-\s]/g, '');
    if (/^[0-9]{6}$/.test(v)) return 'naics';
    if (/^[0-9]{9}$/.test(d) || /^[0-9]{13}$/.test(d)) return 'duns';
    if (v.length === 5) return 'cage';
    if (v.length === 12) return 'uei';
    return null;
  }

  function check(input, type) {
    var t = type || detect(input);
    if (!t) return res('unknown', input, clean(input), ['length ' + clean(input).length + ' does not match CAGE (5), NAICS (6), DUNS (9) or UEI (12)']);
    var fn = CHECKS[String(t).toLowerCase()];
    if (!fn) throw new Error('Unknown type ' + t + '. Use cage, uei, duns or naics.');
    return fn(input);
  }

  function splitCsvLine(line, sep) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === sep) { out.push(cur); cur = ''; }
      else cur += c;
    }
    out.push(cur);
    return out;
  }

  var HEADER = { cage: /^(cage|cage[ _-]?code|ncage)$/i, uei: /^(uei|sam[ _-]?uei|uei[ _-]?sam|unique[ _-]?entity[ _-]?id)$/i, duns: /^(duns|duns[ _-]?number)$/i, naics: /^(naics|naics[ _-]?code|primary[ _-]?naics)$/i };

  /* Lint CSV or a plain list (one value per line). Columns with a known header are checked as that type,
     other cells are skipped; without a known header every cell is auto-detected. Duplicates are reported. */
  function lintText(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n').filter(function (l) { return l.trim() !== ''; });
    if (!lines.length) return { rows: [], summary: { checked: 0, valid: 0, invalid: 0, duplicates: 0 }, columns: {} };
    var sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : lines[0].indexOf('\t') >= 0 ? '\t' : ',';
    var head = splitCsvLine(lines[0], sep).map(clean), cols = {}, start = 0;
    head.forEach(function (h, i) { Object.keys(HEADER).forEach(function (t) { if (HEADER[t].test(h)) cols[i] = t; }); });
    if (Object.keys(cols).length) start = 1;
    var rows = [], seen = {}, s = { checked: 0, valid: 0, invalid: 0, duplicates: 0 };
    for (var n = start; n < lines.length; n++) {
      var cells = splitCsvLine(lines[n], sep);
      cells.forEach(function (cell, ci) {
        if (start && !cols[ci]) return;
        if (clean(cell) === '') return;
        var r = check(cell, start ? cols[ci] : null);
        r.line = n + 1; r.column = start ? head[ci] : ci + 1;
        var key = r.type + ':' + r.value;
        if (r.valid && seen[key]) { r.duplicateOf = seen[key]; s.duplicates++; } else if (r.valid) seen[key] = r.line;
        s.checked++; if (r.valid) s.valid++; else s.invalid++;
        rows.push(r);
      });
    }
    var named = {}; Object.keys(cols).forEach(function (k) { named[head[k]] = cols[k]; });
    return { rows: rows, summary: s, columns: named };
  }

  var api = { checkCage: checkCage, checkUei: checkUei, checkDuns: checkDuns, checkNaics: checkNaics, detect: detect, check: check, lintText: lintText, splitCsvLine: splitCsvLine, NAICS_SECTORS: NAICS_SECTORS };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.CageLint = api;
})(this);
