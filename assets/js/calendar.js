/* ============================================================
 * GBM calendar page, plus the small "next programmes" widgets on
 * the home and assembly pages. Reads /calendar/events.json (made
 * by tools/build-calendar.js when the site builds) and uses
 * calendar-core.js for dates, places and links.
 *
 *   <div data-gbm-calendar data-site="https://gbmfamily.org"></div>          full calendar
 *   <div data-gbm-upcoming data-assembly="oke-oniti" data-limit="4"></div>  next programmes
 * ============================================================ */
(function () {
  'use strict';
  var Cal = window.GBMCalendar;
  if (!Cal) return;
  var STORE = 'gbmfamily.calendar.assembly';

  function h(tag, attrs) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.keys(v).forEach(function (s) { el.style.setProperty(s, v[s]); });
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { return null; } }
  var MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  var dataPromise = null;
  function loadData(base) {
    if (!dataPromise) dataPromise = fetch(base + '/calendar/events.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('No calendar data (' + r.status + ')');
      return r.json();
    }).then(function (d) {
      d.ctx = Cal.context(d.assemblies, { locations: d.locations, assembly_groups: d.assembly_groups }, d.site_url);
      return d;
    });
    return dataPromise;
  }
  function baseOf(el) { return (el.getAttribute('data-base') || '').replace(/\/$/, ''); }
  function siteOf(el, d) { return (el.getAttribute('data-site') || d.site_url || location.origin).replace(/\/$/, ''); }

  // ── Shared bits ────────────────────────────────────────────
  function catDot(cat) { return h('span', { class: 'cal-dot', style: { '--c': Cal.CATEGORIES[cat].color }, 'aria-hidden': 'true' }); }
  function badges(ev) {
    var p = ev.prog;
    return h('span', { class: 'cal-badges' },
      p.scope === 'open' ? h('span', { class: 'cal-badge open', text: 'Open to all' }) : null,
      p.scope === 'assemblies' ? h('span', { class: 'cal-badge asm', text: 'Assembly programme' }) : null,
      ev.where && ev.where.own ? h('span', { class: 'cal-badge own', text: 'At your assembly' }) : null,
      !ev.where && p.held_at === 'each_assembly' ? h('span', { class: 'cal-badge own', text: 'At each assembly' }) : null,
      p.status !== 'confirmed' ? h('span', { class: 'cal-badge st-' + p.status, text: p.status.charAt(0).toUpperCase() + p.status.slice(1) }) : null);
  }
  function whereLine(ev, ctx) {
    if (ev.where) {
      var w = ev.where;
      if (!w.place) return h('span', { class: 'muted', text: 'Venue to be announced' });
      return h('span', {}, w.place.name, w.group ? h('span', { class: 'muted', text: ' · ' + w.group }) : null);
    }
    return h('span', { text: Cal.overviewText(ev.overview, ctx) });
  }
  function dateBlock(ev) {
    var s = ev.start.split('-'), e = ev.end.split('-');
    var days = ev.start.slice(0, 7) === ev.end.slice(0, 7)
      ? [h('span', { class: 'cal-date-mon', text: Cal.MON[+s[1] - 1] }),
        h('span', { class: 'cal-date-day', text: String(+s[2]) + (ev.end !== ev.start ? '–' + (+e[2]) : '') })]
      // Ends in another month: both dates in full, one above the other
      : [h('span', { class: 'cal-date-span', text: +s[2] + ' ' + Cal.MON[+s[1] - 1] + ' –' }),
        h('span', { class: 'cal-date-span', text: +e[2] + ' ' + Cal.MON[+e[1] - 1] })];
    return h('div', { class: 'cal-date', style: { '--c': Cal.CATEGORIES[ev.prog.category].color } },
      days,
      h('span', { class: 'cal-date-wd', text: Cal.DAY[Cal.weekday(ev.start)] + (ev.end !== ev.start ? ' – ' + Cal.DAY[Cal.weekday(ev.end)] : '') }));
  }
  function relative(ev, today) {
    if (ev.end < today) return '';
    if (ev.start <= today) return 'Happening now';
    var n = Cal.daysBetween(today, ev.start);
    if (n === 1) return 'Tomorrow';
    if (n < 14) return 'In ' + n + ' days';
    if (n < 60) return 'In ' + Math.round(n / 7) + ' weeks';
    return '';
  }

  // ── Event details dialog ───────────────────────────────────
  function openDetails(ev, d, base) {
    var ctx = d.ctx, p = ev.prog;
    var dlg = h('div', { class: 'cal-modal-back', role: 'dialog', 'aria-modal': 'true', 'aria-label': p.title });
    function close() { dlg.remove(); document.removeEventListener('keydown', onKey); if (opener) opener.focus(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    var opener = document.activeElement;
    var whereBox;
    if (ev.where) {
      var w = ev.where;
      whereBox = h('div', { class: 'cal-where' },
        w.group ? h('p', { class: 'muted small', text: 'Your assembly is in: ' + w.group }) : null,
        w.own ? h('p', { class: 'muted small', text: 'Each assembly holds this programme in its own church.' }) : null,
        w.place ? placeEl(w.place) : h('p', { text: 'Venue to be announced.' }));
    } else whereBox = overviewEl(ev.overview, ctx, base);
    var more = p.when.length > 1 ? h('div', { class: 'cal-also' }, h('h4', { text: 'All dates' }), h('ul', {}, p.when.map(function (w) {
      return h('li', { class: w.start === ev.start ? 'current' : '' }, Cal.rangeLabel(w.start, w.end, { weekday: w.start === w.end }), w.note ? ' · ' + w.note : '');
    }))) : null;
    var modal = h('div', { class: 'cal-modal' },
      h('button', { class: 'cal-close', 'aria-label': 'Close', onclick: close, text: '×' }),
      h('div', { class: 'cal-modal-head', style: { '--c': Cal.CATEGORIES[p.category].color } },
        h('span', { class: 'cal-kicker' }, catDot(p.category), Cal.CATEGORIES[p.category].label, ' · ', Cal.SCOPES[p.scope]),
        h('h3', { text: p.title }), badges(ev)),
      h('dl', { class: 'cal-facts' },
        h('dt', { text: 'When' }), h('dd', {}, Cal.rangeLabel(ev.start, ev.end, { weekday: true }), Cal.timeLabel(ev) ? h('span', { class: 'muted', text: ' · ' + Cal.timeLabel(ev) }) : null, ev.note ? h('div', { class: 'muted small', text: ev.note }) : null),
        p.theme ? h('dt', { text: 'Theme' }) : null, p.theme ? h('dd', {}, h('strong', { text: p.theme }), p.scripture ? h('span', { class: 'muted', text: ' · ' + p.scripture }) : null) : null,
        p.audience ? h('dt', { text: 'Open to' }) : null, p.audience ? h('dd', { text: p.audience }) : null,
        p.scope === 'assemblies' ? h('dt', { text: 'For' }) : null,
        p.scope === 'assemblies' ? h('dd', { text: Cal.participants(p, ctx).map(function (s) { return Cal.shortName(ctx.assemblies[s].name); }).join(', ') }) : null,
        h('dt', { text: 'Where' }), h('dd', {}, whereBox)),
      p.summary ? h('p', { class: 'cal-summary', text: p.summary }) : null,
      more,
      h('div', { class: 'cal-modal-actions' },
        h('a', { class: 'btn btn-primary', href: base + p.url, text: 'Programme page →' }),
        h('a', { class: 'btn btn-ghost', href: Cal.googleEventLink(ev, ctx), target: '_blank', rel: 'noopener', text: 'Add to Google Calendar' }),
        h('a', { class: 'btn btn-ghost', href: base + '/calendar/programmes/' + p.slug + '.ics', download: p.slug + '.ics', text: p.when.length > 1 ? 'Add all ' + p.when.length + ' dates (.ics)' : 'Download .ics' })));
    dlg.appendChild(modal);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(dlg);
    modal.querySelector('.cal-close').focus();
  }
  function placeEl(pl) {
    var map = pl.map_link || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(Cal.placeText(pl)));
    return h('div', { class: 'cal-place' },
      h('strong', {}, pl.url ? h('a', { href: pl.url, text: pl.name }) : pl.name),
      pl.address ? h('div', { class: 'muted small', text: pl.address }) : null,
      h('a', { class: 'small', href: map, target: '_blank', rel: 'noopener', text: 'Open in Maps ↗' }));
  }
  function overviewEl(ov, ctx, base) {
    if (ov.kind === 'each') return h('div', {}, h('p', { text: 'Each assembly holds this programme in its own church.' }),
      h('p', { class: 'muted small', text: 'Choose your assembly at the top of the calendar to see its address.' }));
    if (ov.kind === 'groups') return h('div', { class: 'cal-groups' }, ov.groups.map(function (g) {
      return h('div', { class: 'cal-group' }, h('h5', { text: g.name }), g.place ? placeEl(g.place) : h('p', { class: 'muted', text: 'Venue to be announced' }),
        h('p', { class: 'small muted', text: g.assemblies.map(function (s) { return Cal.shortName(ctx.assemblies[s].name); }).join(', ') }));
    }), ov.rest && ov.rest.length ? h('div', { class: 'cal-group' }, h('h5', { text: 'Other assemblies' }), ov.place ? placeEl(ov.place) : h('p', { class: 'muted', text: 'Venue to be announced' }),
      h('p', { class: 'small muted', text: ov.rest.map(function (s) { return Cal.shortName(ctx.assemblies[s].name); }).join(', ') })) : null);
    return ov.place ? placeEl(ov.place) : h('p', { text: 'Venue to be announced.' });
  }

  // ── Subscribe box ──────────────────────────────────────────
  function subscribeBox(d, site, view, base) {
    var links = Cal.subscribeLinks(site, view);
    var name = view ? d.ctx.assemblies[view].name : 'Grace Bible Mission (National)';
    var copyBtn = h('button', { type: 'button', class: 'cal-sub-btn', text: 'Copy link' });
    copyBtn.addEventListener('click', function () {
      var done = function () { copyBtn.textContent = 'Copied ✓'; setTimeout(function () { copyBtn.textContent = 'Copy link'; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(links.https).then(done, function () { prompt('Copy this link:', links.https); });
      else prompt('Copy this link:', links.https);
    });
    return h('div', { class: 'cal-subscribe' },
      h('div', { class: 'cal-sub-text' },
        h('span', { class: 'eyebrow', text: 'Subscribe' }),
        h('h3', { text: name }),
        h('p', { text: view ? 'Every national programme, with the place this assembly meets for each, plus programmes of this assembly. Updates by itself.' : 'Every national programme of the church. Choose your assembly above for a calendar with your own venues.' })),
      h('div', { class: 'cal-sub-actions' },
        h('a', { class: 'cal-sub-btn primary', href: links.webcal, text: 'iPhone, iPad & Mac' }),
        h('a', { class: 'cal-sub-btn', href: links.google, target: '_blank', rel: 'noopener', text: 'Google Calendar' }),
        h('a', { class: 'cal-sub-btn', href: links.outlook, target: '_blank', rel: 'noopener', text: 'Outlook' }),
        copyBtn,
        h('a', { class: 'cal-sub-btn', href: base + Cal.feedPath(view), download: (view || 'gbm') + '.ics', text: 'Download .ics' })),
      h('details', { class: 'cal-sub-help' }, h('summary', { text: 'How does subscribing work?' }),
        h('p', { text: 'On an iPhone, tap "iPhone, iPad & Mac" and then Subscribe. On Android, tap "Google Calendar" (signed in to your Google account); the calendar then shows in the Google Calendar app. For other apps, copy the link and add it as a calendar "from the internet" or "by URL".' }),
        h('p', { text: 'A subscribed calendar refreshes by itself, usually within a day, when dates or venues change. Google can take longer.' })));
  }

  // ── The full calendar ──────────────────────────────────────
  function fullCalendar(el) {
    var base = baseOf(el);
    loadData(base).then(function (d) {
      var site = siteOf(el, d);
      var q = new URLSearchParams(location.search);
      var today = todayISO();
      var narrow = window.matchMedia('(max-width: 760px)').matches;
      var state = {
        view: d.ctx.assemblies[q.get('a')] ? q.get('a') : (q.get('a') === 'all' ? '' : (d.ctx.assemblies[store(STORE)] ? store(STORE) : '')),
        mode: q.get('v') === 'month' || q.get('v') === 'list' ? q.get('v') : (narrow ? 'list' : 'month'),
        month: /^\d{4}-\d{2}$/.test(q.get('m') || '') ? q.get('m') : '',
        cats: (q.get('c') || '').split(',').filter(function (c) { return Cal.CATEGORIES[c]; }),
        search: '', past: false
      };
      var all = [];
      function compute() { all = Cal.events(d.programmes, d.ctx, state.view); }
      compute();
      if (!state.month) {
        var cur = today.slice(0, 7);
        var hasCur = all.some(function (e) { return e.start.slice(0, 7) <= cur && e.end.slice(0, 7) >= cur; });
        var next = all.filter(function (e) { return e.end >= today; })[0];
        state.month = hasCur || !next ? cur : next.start.slice(0, 7);
      }
      function filtered() {
        var s = state.search.trim().toLowerCase();
        return all.filter(function (e) {
          if (state.cats.length && state.cats.indexOf(e.prog.category) < 0) return false;
          if (s && (e.prog.title + ' ' + e.prog.theme + ' ' + e.prog.audience + ' ' + e.locationText).toLowerCase().indexOf(s) < 0) return false;
          return true;
        });
      }
      function sync() {
        var p = new URLSearchParams();
        if (state.view) p.set('a', state.view);
        p.set('v', state.mode);
        if (state.mode === 'month') p.set('m', state.month);
        if (state.cats.length) p.set('c', state.cats.join(','));
        history.replaceState(null, '', location.pathname + '?' + p.toString() + location.hash);
      }

      el.innerHTML = '';
      var asmSel = h('select', { id: 'cal-assembly', class: 'cal-select', onchange: function (e) {
        state.view = e.target.value; store(STORE, state.view); compute(); draw();
      } }, h('option', { value: '', text: 'All of GBM (National Calendar)' }),
        d.ctx.order.map(function (s) { return h('option', { value: s, text: d.ctx.assemblies[s].name }); }));
      asmSel.value = state.view;
      var search = h('input', { type: 'search', class: 'cal-search', placeholder: 'Search programmes…', 'aria-label': 'Search programmes', oninput: function (e) { state.search = e.target.value; draw(); } });
      var modeBtns = h('div', { class: 'cal-modes', role: 'tablist' }, ['month', 'list'].map(function (m) {
        return h('button', { type: 'button', role: 'tab', 'data-mode': m, text: m === 'month' ? 'Month' : 'List', onclick: function () { state.mode = m; draw(); } });
      }));
      var present = {}; d.programmes.forEach(function (p) { if (p.when.length) present[p.category] = 1; });
      var chips = h('div', { class: 'cal-chips', 'aria-label': 'Filter by kind' }, Object.keys(Cal.CATEGORIES).filter(function (c) { return present[c]; }).map(function (c) {
        return h('button', { type: 'button', class: 'cal-chip', 'data-cat': c, style: { '--c': Cal.CATEGORIES[c].color }, onclick: function () {
          var i = state.cats.indexOf(c); if (i < 0) state.cats.push(c); else state.cats.splice(i, 1); draw();
        } }, catDot(c), Cal.CATEGORIES[c].label);
      }));
      var toolbar = h('div', { class: 'cal-toolbar' },
        h('label', { class: 'cal-for', for: 'cal-assembly' }, h('span', { text: 'Show the calendar for' }), asmSel),
        h('div', { class: 'cal-tools' }, search, modeBtns));
      var nextBox = h('div', { class: 'cal-next-wrap' });
      var subWrap = h('div', { class: 'cal-sub-wrap' });
      var body = h('div', { class: 'cal-body' });
      el.appendChild(toolbar); el.appendChild(chips); el.appendChild(nextBox); el.appendChild(body); el.appendChild(subWrap);

      function draw() {
        sync();
        modeBtns.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-mode') === state.mode ? 'true' : 'false'); });
        chips.querySelectorAll('.cal-chip').forEach(function (b) { b.classList.toggle('on', state.cats.indexOf(b.getAttribute('data-cat')) >= 0); });
        chips.classList.toggle('filtering', state.cats.length > 0);
        var evs = filtered();
        // Next up
        nextBox.innerHTML = '';
        var nx = all.filter(function (e) { return e.end >= today && e.prog.status !== 'cancelled'; })[0];
        if (nx) nextBox.appendChild(h('button', { type: 'button', class: 'cal-next', style: { '--c': Cal.CATEGORIES[nx.prog.category].color }, onclick: function () { openDetails(nx, d, base); } },
          h('span', { class: 'cal-next-label', text: nx.start <= today ? 'Happening now' : 'Next up' }),
          h('strong', { text: nx.prog.title }),
          h('span', { class: 'cal-next-meta' }, Cal.rangeLabel(nx.start, nx.end, { weekday: true }), ' · ', whereLine(nx, d.ctx)),
          relative(nx, today) && nx.start > today ? h('span', { class: 'cal-next-when', text: relative(nx, today) }) : null));
        body.innerHTML = '';
        if (state.mode === 'month') body.appendChild(monthView(evs)); else body.appendChild(listView(evs));
        subWrap.innerHTML = '';
        subWrap.appendChild(subscribeBox(d, site, state.view, base));
      }

      function monthView(evs) {
        var y = +state.month.slice(0, 4), m = +state.month.slice(5, 7);
        var first = y + '-' + ('0' + m).slice(-2) + '-01';
        var days = new Date(Date.UTC(y, m, 0)).getUTCDate();
        var last = Cal.addDays(first, days - 1);
        var lead = Cal.weekday(first);
        var gridStart = Cal.addDays(first, -lead);
        var cells = Math.ceil((lead + days) / 7) * 7;
        function shift(n) { var mm = m + n, yy = y; if (mm < 1) { mm = 12; yy--; } if (mm > 12) { mm = 1; yy++; } state.month = yy + '-' + ('0' + mm).slice(-2); draw(); }
        var inMonth = evs.filter(function (e) { return e.start <= last && e.end >= first; });
        var wrap = h('div', { class: 'cal-month' },
          h('div', { class: 'cal-month-head' },
            h('button', { type: 'button', class: 'cal-nav', 'aria-label': 'Previous month', onclick: function () { shift(-1); }, text: '‹' }),
            h('h2', { text: MONTH_LONG[m - 1] + ' ' + y }),
            h('button', { type: 'button', class: 'cal-nav', 'aria-label': 'Next month', onclick: function () { shift(1); }, text: '›' }),
            h('button', { type: 'button', class: 'cal-today', onclick: function () { state.month = today.slice(0, 7); draw(); }, text: 'Today' })));
        var grid = h('div', { class: 'cal-grid', role: 'grid' });
        Cal.DAY.forEach(function (dn, i) { grid.appendChild(h('div', { class: 'cal-wd', role: 'columnheader', title: DAY_LONG[i], text: dn })); });
        for (var i = 0; i < cells; i++) {
          var day = Cal.addDays(gridStart, i);
          var todays = evs.filter(function (e) { return e.start <= day && e.end >= day; });
          var cell = h('div', { class: 'cal-cell' + (day.slice(0, 7) !== state.month ? ' out' : '') + (day === today ? ' today' : '') + (todays.length ? ' has' : ''), role: 'gridcell', 'aria-label': Cal.rangeLabel(day, day, { weekday: true }) + (todays.length ? ', ' + todays.length + ' programme' + (todays.length > 1 ? 's' : '') : '') },
            h('span', { class: 'cal-num', text: String(+day.slice(8)) }));
          var shown = 0;
          todays.forEach(function (e) {
            shown++;
            if (shown > 3) return;
            var startsHere = e.start === day, endsHere = e.end === day, weekStart = Cal.weekday(day) === 0;
            cell.appendChild(h('button', { type: 'button', class: 'cal-ev' + (startsHere ? ' s' : '') + (endsHere ? ' e' : '') + (startsHere || weekStart ? '' : ' c') + (e.prog.status === 'cancelled' ? ' x' : ''), style: { '--c': Cal.CATEGORIES[e.prog.category].color }, title: e.prog.title, onclick: function () { openDetails(e, d, base); } },
              h('span', { class: (startsHere || weekStart) ? '' : 'cal-ev-cont', text: e.prog.title })));
          });
          if (todays.length > 3) cell.appendChild(h('span', { class: 'cal-more', text: '+' + (todays.length - 3) + ' more' }));
          if (todays.length) cell.appendChild(h('span', { class: 'cal-dots', 'aria-hidden': 'true' }, todays.slice(0, 4).map(function (e) { return catDot(e.prog.category); })));
          grid.appendChild(cell);
        }
        wrap.appendChild(grid);
        var agenda = h('div', { class: 'cal-month-agenda' }, h('h3', { text: inMonth.length ? 'In ' + MONTH_LONG[m - 1] : 'Nothing on the calendar in ' + MONTH_LONG[m - 1] }), inMonth.map(function (e) { return row(e); }));
        wrap.appendChild(agenda);
        return wrap;
      }

      function row(e) {
        var p = e.prog, rel = relative(e, today);
        return h('article', { class: 'cal-row' + (e.end < today ? ' past' : '') + (p.status === 'cancelled' ? ' cancelled' : '') },
          dateBlock(e),
          h('div', { class: 'cal-row-main' },
            h('h4', {}, h('button', { type: 'button', class: 'cal-row-title', onclick: function () { openDetails(e, d, base); }, text: p.title }), badges(e)),
            p.theme ? h('p', { class: 'cal-row-theme' }, '“' + p.theme + '”', p.scripture ? h('span', { class: 'muted', text: ' · ' + p.scripture }) : null) : null,
            h('p', { class: 'cal-row-meta' },
              h('span', {}, '📍 ', whereLine(e, d.ctx)),
              p.audience ? h('span', { text: '👥 ' + p.audience }) : null,
              Cal.timeLabel(e) ? h('span', { text: '🕐 ' + Cal.timeLabel(e) }) : null)),
          h('div', { class: 'cal-row-side' }, rel ? h('span', { class: 'cal-rel', text: rel }) : null,
            h('button', { type: 'button', class: 'cal-more-btn', onclick: function () { openDetails(e, d, base); }, text: 'Details' })));
      }

      function listView(evs) {
        var wrap = h('div', { class: 'cal-list' });
        var pastCount = evs.filter(function (e) { return e.end < today; }).length;
        var shown = state.past ? evs : evs.filter(function (e) { return e.end >= today; });
        if (pastCount) wrap.appendChild(h('button', { type: 'button', class: 'cal-past-toggle', onclick: function () { state.past = !state.past; draw(); }, text: state.past ? 'Hide past programmes' : 'Show ' + pastCount + ' past programme' + (pastCount > 1 ? 's' : '') }));
        if (!shown.length) wrap.appendChild(h('p', { class: 'cal-empty', text: state.search || state.cats.length ? 'No programmes match. Clear the search or filters.' : 'No upcoming programmes yet.' }));
        var lastKey = '';
        shown.forEach(function (e) {
          var key = e.start.slice(0, 7);
          if (key !== lastKey) { lastKey = key; wrap.appendChild(h('h3', { class: 'cal-list-month', text: MONTH_LONG[+key.slice(5) - 1] + ' ' + key.slice(0, 4) })); }
          wrap.appendChild(row(e));
        });
        return wrap;
      }
      draw();
    }).catch(function () {
      el.classList.add('cal-failed');
      var msg = el.querySelector('.cal-loading'); if (msg) msg.textContent = 'The interactive calendar could not load. The list below still has every programme.';
    });
  }

  // ── "Next programmes" widget ───────────────────────────────
  function upcoming(el) {
    var base = baseOf(el), view = el.getAttribute('data-assembly') || '', limit = +(el.getAttribute('data-limit') || 4);
    loadData(base).then(function (d) {
      var site = siteOf(el, d), today = todayISO();
      if (view && !d.ctx.assemblies[view]) view = '';
      var evs = Cal.events(d.programmes, d.ctx, view).filter(function (e) { return e.end >= today && e.prog.status !== 'cancelled'; }).slice(0, limit);
      el.innerHTML = '';
      if (!evs.length) { el.appendChild(h('p', { class: 'muted', text: 'No upcoming programmes on the calendar yet.' })); }
      var listEl = h('div', { class: 'cal-upcoming-list' }, evs.map(function (e) {
        return h('button', { type: 'button', class: 'cal-up', style: { '--c': Cal.CATEGORIES[e.prog.category].color }, onclick: function () { openDetails(e, d, base); } },
          dateBlock(e),
          h('span', { class: 'cal-up-main' }, h('strong', { text: e.prog.title }),
            h('span', { class: 'cal-up-meta' }, '📍 ', whereLine(e, d.ctx)),
            e.prog.audience ? h('span', { class: 'cal-up-meta', text: '👥 ' + e.prog.audience }) : null),
          relative(e, today) ? h('span', { class: 'cal-rel', text: relative(e, today) }) : null);
      }));
      el.appendChild(listEl);
      var links = Cal.subscribeLinks(site, view);
      el.appendChild(h('div', { class: 'cal-up-actions' },
        h('a', { class: 'btn btn-primary', href: base + '/calendar/' + (view ? '?a=' + view : ''), text: 'Open the calendar →' }),
        h('a', { class: 'btn btn-ghost', href: links.webcal, text: 'Subscribe (iPhone)' }),
        h('a', { class: 'btn btn-ghost', href: links.google, target: '_blank', rel: 'noopener', text: 'Subscribe (Google)' })));
    }).catch(function () { el.classList.add('cal-failed'); });
  }

  // ── Featured programmes that follow the date ───────────────
  // <section data-gbm-featured data-limit="3" data-fill="true">  …  <div data-cards></div></section>
  //   Upcoming featured programmes (ticked "Show on home page"), soonest first. With data-fill,
  //   the next programmes on the calendar fill the remaining places. Past ones never show.
  //   The whole section hides when there is nothing to show.
  // <section data-gbm-major>  …  <div data-cards></div></section>
  //   Upcoming "Major featured" programmes as large spotlight cards; hidden when none.
  function cardWhere(p, ctx) {
    var ov = Cal.overview(p, ctx);
    return ov.kind === 'one' && ov.place ? ov.place.name : Cal.overviewText(ov, ctx);
  }
  function nextLabel(p, nx) {
    var lbl = Cal.rangeLabel(nx.start, nx.end);
    return p.when.length > 1 ? lbl + ' (next of ' + p.when.length + ' dates)' : lbl;
  }
  function progCard(x, d, base, today) {
    var p = x.prog, nx = x.next, rel = relative({ start: nx.start, end: nx.end }, today);
    return h('a', { class: 'programme-card', href: base + p.url },
      h('div', { class: 'programme-card-banner' + (p.banner ? '' : ' no-banner'), style: p.banner ? null : { '--c': Cal.CATEGORIES[p.category].color } },
        p.banner ? h('img', { src: base + p.banner, alt: p.title, loading: 'lazy' }) : h('span', { class: 'card-monogram', text: Cal.CATEGORIES[p.category].label }),
        h('span', { class: 'card-type', text: rel || Cal.SCOPES[p.scope] })),
      h('div', { class: 'programme-card-body' },
        h('h3', { text: p.title }),
        p.theme ? h('p', { class: 'card-theme', text: '“' + p.theme + '”' }) : null,
        h('div', { class: 'programme-meta' },
          h('span', { text: '📅 ' + nextLabel(p, nx) }),
          h('span', { text: '📍 ' + cardWhere(p, d.ctx) }),
          p.audience ? h('span', { text: '👥 ' + p.audience }) : null),
        p.summary ? h('p', { text: p.summary.length > 140 ? p.summary.slice(0, 137) + '…' : p.summary }) : null,
        h('span', { class: 'card-link', text: 'Learn more →' })));
  }
  function majorCard(x, d, base, today) {
    var p = x.prog, nx = x.next, days = Cal.daysBetween(today, nx.start);
    var when = nx.start <= today ? 'Happening now' : days === 1 ? 'Tomorrow' : days + ' days to go';
    return h('a', { class: 'spotlight' + (p.banner ? '' : ' text-only'), href: base + p.url, style: { '--c': Cal.CATEGORIES[p.category].color } },
      p.banner ? h('div', { class: 'spotlight-media' }, h('img', { src: base + p.banner, alt: p.title })) : null,
      h('div', { class: 'spotlight-body' },
        h('span', { class: 'spotlight-kicker', text: 'Major programme · ' + when }),
        h('h3', { text: p.title }),
        p.theme ? h('p', { class: 'spotlight-theme' }, '“' + p.theme + '”', p.scripture ? h('span', { text: ' ' + p.scripture }) : null) : null,
        h('div', { class: 'spotlight-meta' },
          h('span', { text: '📅 ' + nextLabel(p, nx) }),
          h('span', { text: '📍 ' + cardWhere(p, d.ctx) }),
          p.audience ? h('span', { text: '👥 ' + p.audience }) : null),
        h('span', { class: 'spotlight-go', text: 'See details →' })));
  }
  function featured(el) {
    var base = baseOf(el), limit = +(el.getAttribute('data-limit') || 3), fill = el.getAttribute('data-fill') === 'true';
    var major = el.hasAttribute('data-gbm-major');
    loadData(base).then(function (d) {
      var today = todayISO();
      var up = Cal.upcomingProgrammes(d.programmes, today);
      var list;
      if (major) list = up.filter(function (x) { return x.prog.major; }).slice(0, limit);
      else {
        var skip = el.getAttribute('data-skip-major') === 'true';
        var pool = up.filter(function (x) { return !(skip && x.prog.major); });
        list = pool.filter(function (x) { return x.prog.featured; }).slice(0, limit);
        if (fill && list.length < limit) list = list.concat(pool.filter(function (x) { return list.indexOf(x) < 0; }).slice(0, limit - list.length))
          .sort(function (a, b) { return a.next.start < b.next.start ? -1 : 1; });
      }
      var box = el.querySelector('[data-cards]') || el;
      box.innerHTML = '';
      list.forEach(function (x, i) { var c = major ? majorCard(x, d, base, today) : progCard(x, d, base, today); c.style.setProperty('--delay', (i * 90) + 'ms'); box.appendChild(c); });
      box.classList.toggle('programmes-grid-single', !major && list.length === 1);
      el.hidden = !list.length;
      el.classList.add('is-live');
    }).catch(function () { /* keep what the page was built with */ });
  }

  function start() {
    document.querySelectorAll('[data-gbm-calendar]').forEach(fullCalendar);
    document.querySelectorAll('[data-gbm-upcoming]').forEach(upcoming);
    document.querySelectorAll('[data-gbm-featured], [data-gbm-major]').forEach(featured);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
