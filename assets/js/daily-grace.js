// ============================================================
// Today's devotion (home page), read from dailygrace.gbmfamily.org:
//   {api}/days/{YYYY-MM-DD}.json  one day, English and Yoruba
//   {api}/index.json              every day; only read when today has no
//                                 devotion, to find the next one
// Days follow Nigerian time. If the site is unreachable, the plain
// link written in the page stays.
// ============================================================
(function () {
  var root = document.querySelector('[data-dg-api]');
  if (!root || !window.fetch) return;
  var api = (root.getAttribute('data-dg-api') || '').replace(/\/$/, '');
  var home = (root.getAttribute('data-dg-site') || '').replace(/\/$/, '');
  var card = root.querySelector('[data-dg-card]');
  var shown = '';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plain(s) { return esc(String(s || '').replace(/_/g, '')); }
  function get(path) {
    var ctl = window.AbortController ? new AbortController() : null;
    if (ctl) setTimeout(function () { ctl.abort(); }, 10000);
    return fetch(api + path, ctl ? { signal: ctl.signal } : {}).then(function (r) {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  function today() {
    try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function longDate(ymd) {
    var p = ymd.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2])).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  }
  function dayUrl(ymd) { return home + '/' + ymd.split('-').join('/') + '/'; }
  function button(url, label) { return '<a class="btn btn-primary" href="' + esc(url) + '" target="_blank" rel="noopener">' + label + ' ↗</a>'; }
  function titles(en, yo) {
    return '<h3>' + esc(en || yo) + '</h3>' + (en && yo ? '<p class="dg-yo" lang="yo">' + esc(yo) + '</p>' : '');
  }

  function renderDay(d) {
    var t = d.en || d.yo || {}, yo = d.yo || {}, les = d.sunday_school;
    card.innerHTML =
      '<div class="dg-main">' +
        '<p class="dg-date">' + esc(longDate(d.date)) + '</p>' + titles(d.en && d.en.title, yo.title) +
        (t.scripture ? '<p class="dg-ref"><span>Read</span> ' + esc(t.scripture) + '</p>' : '') +
        button(d.url || dayUrl(d.date), "Read today's devotion") +
      '</div>' +
      '<div class="dg-side">' +
        (t.key_verse ? '<blockquote>' + plain(t.key_verse) + (t.key_verse_ref ? '<cite>' + esc((/^\s*v/i.test(t.key_verse_ref) && t.scripture ? t.scripture + ' · ' : '') + t.key_verse_ref) + '</cite>' : '') + '</blockquote>' : '') +
        (les ? '<a class="dg-lesson" href="' + esc(les.url) + '" target="_blank" rel="noopener"><small>Sunday School, ' + esc(longDate(les.date).replace(/^\w+,? /, '').replace(/ \d{4}$/, '')) + '</small><strong>' + esc(les.en || les.yo) + '</strong><span aria-hidden="true">↗</span></a>' : '') +
      '</div>';
  }
  function renderNext(d) {
    card.innerHTML = '<div class="dg-main"><p class="dg-date">Begins ' + esc(longDate(d.date)) + '</p>' + titles(d.en, d.yo) +
      (d.ref_en || d.ref_yo ? '<p class="dg-ref"><span>Read</span> ' + esc(d.ref_en || d.ref_yo) + '</p>' : '') +
      button(home + '/', 'Open Daily Grace') + '</div>';
  }

  function load() {
    var ymd = today();
    if (ymd === shown) return;
    get('/days/' + ymd + '.json').then(function (d) {
      if (d) { renderDay(d); shown = ymd; return; }
      return get('/index.json').then(function (ix) {
        var next = ((ix && ix.days) || []).filter(function (x) { return x.date > ymd; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0];
        if (next) { renderNext(next); shown = ymd; }
      });
    }).catch(function () { /* keep the plain link */ });
  }
  load();
  // A page left open overnight moves on to the new day.
  document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
})();
