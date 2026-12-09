// ============================================================
// Hymns of Grace widget (home page)
// Reads the public JSON API of hymns.gbmfamily.org:
//   {api}/index.json        list of hymns (number, titles, section)
//   {api}/hymns/{n}.json    one hymn with its stanzas
// Hymn of the day is the same for everyone on a given day
// (Lagos time). If the API is unreachable, the plain link stays.
// ============================================================
(function () {
  var root = document.querySelector('[data-hymns-api]');
  if (!root || !window.fetch) return;
  var api = (root.getAttribute('data-hymns-api') || '').replace(/\/$/, '');
  var hymnPage = root.getAttribute('data-hymn-page') || '';
  var searchPage = root.getAttribute('data-search-page') || '';
  var dayEl = root.querySelector('[data-hymn-day]');
  var form = root.querySelector('[data-hymn-search]');
  var input = form && form.querySelector('input');
  var results = root.querySelector('[data-hymn-results]');
  var index = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fold(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, '').toLowerCase(); }
  function pageFor(n, h) { return (h && h.url) || hymnPage.replace('{n}', n); }
  function get(path) {
    var ctl = window.AbortController ? new AbortController() : null;
    if (ctl) setTimeout(function () { ctl.abort(); }, 8000);
    return fetch(api + path, ctl ? { signal: ctl.signal } : {}).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function loadIndex() { return index ? Promise.resolve(index) : get('/index.json').then(function (d) { index = d; return d; }); }

  // Day number in Africa/Lagos, so the hymn changes at local midnight
  function lagosDay() {
    var parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    return Math.floor(Date.parse(parts + 'T00:00:00Z') / 86400000);
  }

  function renderDay(h) {
    var verse = (h.stanzas || []).filter(function (s) { return s.type === 'verse'; })[0] || (h.stanzas || [])[0];
    var en = verse && verse.en ? verse.en.slice(0, 4) : [];
    var yo = verse && verse.yo ? verse.yo.slice(0, 4) : [];
    var title = (h.title && (h.title.en || h.title.yo)) || '';
    var sub = h.title && h.title.en && h.title.yo ? h.title.yo : '';
    dayEl.innerHTML =
      '<div class="hymn-day-head"><span class="hymn-num">' + esc(h.number) + '</span><div>' +
      '<h3>' + esc(title) + '</h3>' + (sub ? '<p class="hymn-yo-title">' + esc(sub) + '</p>' : '') +
      (h.section && h.section.en ? '<span class="hymn-section">' + esc(h.section.en.toLowerCase()) + '</span>' : '') + '</div></div>' +
      '<div class="hymn-verse">' +
      (en.length ? '<p lang="en">' + en.map(esc).join('<br>') + '</p>' : '') +
      (yo.length ? '<p lang="yo">' + yo.map(esc).join('<br>') + '</p>' : '') +
      '</div>' +
      '<a class="btn btn-primary" href="' + esc(pageFor(h.number, h)) + '" target="_blank" rel="noopener">Sing hymn ' + esc(h.number) + ' ↗</a>';
    root.classList.add('hymns-live');
  }

  loadIndex().then(function (idx) {
    var list = idx.hymns || [];
    if (!list.length) return;
    var pick = list[lagosDay() % list.length];
    return get('/' + (pick.file || ('hymns/' + pick.number + '.json'))).then(renderDay);
  }).catch(function () { /* keep the plain link */ });

  function search(q) {
    var f = fold(q).trim();
    if (!f || !index) return [];
    var list = index.hymns || [];
    if (/^\d+$/.test(f)) {
      return list.filter(function (h) { return String(h.number).indexOf(f) === 0; }).slice(0, 6);
    }
    var words = f.split(/\s+/);
    return list.filter(function (h) {
      var hay = fold((h.title && h.title.en) + ' ' + (h.title && h.title.yo) + ' ' + h.section);
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    }).slice(0, 6);
  }

  function show(q) {
    var found = search(q);
    if (!q.trim()) { results.innerHTML = ''; return; }
    results.innerHTML = found.map(function (h) {
      return '<li><a href="' + esc(pageFor(h.number, h)) + '" target="_blank" rel="noopener"><span class="hymn-num small">' + esc(h.number) + '</span><span><strong>' +
        esc(h.title && (h.title.en || h.title.yo)) + '</strong>' + (h.title && h.title.yo && h.title.en ? '<em>' + esc(h.title.yo) + '</em>' : '') + '</span></a></li>';
    }).join('') || '<li class="hymn-none">No match in the titles. Press Search to look through every verse.</li>';
  }

  if (input) {
    var t;
    input.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { loadIndex().then(function () { show(input.value); }).catch(function () {}); }, 120);
    });
    form.addEventListener('submit', function (e) {
      var q = input.value.trim();
      if (!q) { e.preventDefault(); return; }
      e.preventDefault();
      var url = /^\d+$/.test(q) ? pageFor(q) : searchPage.replace('{q}', encodeURIComponent(q));
      window.open(url, '_blank', 'noopener');
    });
  }
})();
