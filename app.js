(function () {
  'use strict';
  var l = window.CageLint, $ = function (id) { return document.getElementById(id); };
  function td(tr, text, cls) { var c = document.createElement('td'); c.textContent = text; if (cls) c.className = cls; tr.appendChild(c); }
  function one() {
    var r = l.check($('one').value, $('type').value || null);
    $('one-res').textContent = r.valid ? r.type + ': valid format' : r.type + ': invalid';
    $('one-res').className = 'big ' + (r.valid ? 'good' : 'bad');
    $('one-msg').textContent = (r.valid ? r.info : r.errors).join('. ');
  }
  function list() {
    var out = l.lintText($('list').value), body = document.querySelector('#tbl tbody');
    body.textContent = '';
    out.rows.forEach(function (r) {
      var tr = document.createElement('tr');
      td(tr, String(r.line)); td(tr, String(r.column)); td(tr, r.type); td(tr, r.value);
      td(tr, r.valid ? (r.duplicateOf ? 'duplicate of line ' + r.duplicateOf : 'ok' + (r.info.length ? ', ' + r.info[0] : '')) : r.errors.join('; '), r.valid ? (r.duplicateOf ? 'warn' : 'good') : 'bad');
      body.appendChild(tr);
    });
    var s = out.summary;
    $('sum').textContent = 'Checked ' + s.checked + ', valid ' + s.valid + ', invalid ' + s.invalid + ', duplicates ' + s.duplicates + '.';
  }
  $('one').addEventListener('input', one); $('type').addEventListener('change', one); $('list').addEventListener('input', list);
  one(); list();
})();
