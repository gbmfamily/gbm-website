/* ============================================================
 * GBM calendar core: shared by the website (calendar page,
 * assembly pages, home page) and by tools/build-calendar.js,
 * which writes the subscribable .ics feeds when the site builds.
 * One place decides where a programme holds for each assembly.
 *
 * Programme fields (front matter of _programmes/*.md):
 *   title, theme, scripture, category, audience, status
 *   when:      [{ start: "2027-02-10", end: "2027-02-14", start_time: "17:00", end_time: "09:00", note }]
 *              (old files: "dates" text such as "August 12–16, 2026" is read as a fallback)
 *   scope:     national (default) | open | assemblies
 *   assemblies: [slugs]            with scope: assemblies
 *   held_at:   one_place (default) | by_group | each_assembly
 *   location:  "assembly:oke-oniti" | "place:camp-young" | any text   (+ venue_address)
 *   groups:    [{ name, group: "<saved group id>", assemblies: [slugs], location }]
 * ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GBMCalendar = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TZ = 'Africa/Lagos';
  var MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  var CATEGORIES = {
    prayer: { label: 'Prayer & fasting', color: '#7ab317' },
    conference: { label: 'Conference & convention', color: '#e84118' },
    retreat: { label: 'Retreat & training', color: '#003580' },
    service: { label: 'Special service', color: '#0b6e99' },
    celebration: { label: 'Celebration', color: '#c9881b' },
    camp: { label: 'Camp & week', color: '#7b3fa0' },
    outreach: { label: 'Missions & outreach', color: '#1f8a70' },
    other: { label: 'Other', color: '#5a6a7a' }
  };
  var SCOPES = {
    national: 'National programme',
    open: 'Open to all',
    assemblies: 'Assembly programme'
  };

  // ── Dates ──────────────────────────────────────────────────
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toISO(v) {
    if (v == null || v === '') return '';
    if (v instanceof Date) return v.getUTCFullYear() + '-' + pad(v.getUTCMonth() + 1) + '-' + pad(v.getUTCDate());
    var s = String(v).trim();
    var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    return m ? m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]) : '';
  }
  function parts(iso) { var p = iso.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
  function utc(iso) { var p = parts(iso); return Date.UTC(p.y, p.m - 1, p.d); }
  function addDays(iso, n) { var d = new Date(utc(iso) + n * 86400000); return toISO(d); }
  function daysBetween(a, b) { return Math.round((utc(b) - utc(a)) / 86400000); }
  function weekday(iso) { return new Date(utc(iso)).getUTCDay(); }
  function toTime(v) {
    if (v == null || v === '') return '';
    if (typeof v === 'number') { var hh = Math.floor(v / 3600) % 24, mm = Math.floor(v / 60) % 60; return pad(hh) + ':' + pad(mm); } // YAML sexagesimal 17:00 → 61200
    var m = String(v).trim().match(/^(\d{1,2})[:.](\d{2})\s*([ap]\.?m\.?)?$/i);
    if (!m) return '';
    var h = +m[1];
    if (m[3]) { var pm = /p/i.test(m[3]); if (h === 12) h = pm ? 12 : 0; else if (pm) h += 12; }
    return h < 24 && +m[2] < 60 ? pad(h) + ':' + m[2] : '';
  }
  function time12(t) {
    if (!t) return '';
    var h = +t.slice(0, 2), m = t.slice(3);
    return ((h % 12) || 12) + (m === '00' ? '' : ':' + m) + (h < 12 ? ' AM' : ' PM');
  }
  // "Sat 23 Jan 2027", "10–14 Feb 2027", "29 Jul – 1 Aug 2027"
  function rangeLabel(start, end, opts) {
    opts = opts || {};
    var a = parts(start), b = parts(end || start);
    var wd = opts.weekday ? DAY[weekday(start)] + ' ' : '';
    var y = opts.noYear ? '' : ' ' + b.y;
    if (!end || end === start) return wd + a.d + ' ' + MON[a.m - 1] + y;
    if (a.y !== b.y) return a.d + ' ' + MON[a.m - 1] + ' ' + a.y + ' – ' + b.d + ' ' + MON[b.m - 1] + ' ' + b.y;
    if (a.m === b.m) return a.d + (b.d - a.d === 1 ? ' & ' : '–') + b.d + ' ' + MON[a.m - 1] + y;
    return a.d + ' ' + MON[a.m - 1] + ' – ' + b.d + ' ' + MON[b.m - 1] + y;
  }
  // Old free-text dates: "August 12–16, 2026", "Wednesday, February 11 — Sunday, February 15, 2026"
  function parseDateText(text, fallbackYear) {
    if (!text) return null;
    var s = String(text).toLowerCase().replace(/(sun|mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?)(day)?\.?,?/g, ' ')
      .replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/[–—]/g, '-');
    var ym = s.match(/\b(19|20)\d{2}\b/); var year = ym ? +ym[0] : fallbackYear;
    if (!year) return null;
    var re = /\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:\s*(?:-|&|and|to)\s*(\d{1,2})\b(?!\s*:))?/g, m, found = [];
    while ((m = re.exec(s))) {
      var mi = MONTHS.findIndex(function (x) { return x.indexOf(m[1].slice(0, 3)) === 0; });
      found.push({ m: mi + 1, d: +m[2] });
      if (m[3]) found.push({ m: mi + 1, d: +m[3] });
    }
    if (!found.length) return null;
    var first = found[0], last = found[found.length - 1];
    var ey = year, sy = (last.m < first.m) ? year - 1 : year;
    return { start: sy + '-' + pad(first.m) + '-' + pad(first.d), end: ey + '-' + pad(last.m) + '-' + pad(last.d) };
  }

  // ── Context: assemblies, saved locations, saved groups ─────
  // assemblies: [{ slug, name, address, url, map_link, headquarters }]
  // settings (_data/calendar.json): { locations: [{ id, name, address, map_link }], assembly_groups: [{ id, name, assemblies }] }
  function slugify(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }
  function context(assemblies, settings, siteUrl) {
    settings = settings || {};
    var ctx = { siteUrl: (siteUrl || '').replace(/\/$/, ''), assemblies: {}, order: [], places: {}, groups: {}, settings: settings };
    (assemblies || []).slice().sort(function (a, b) {
      if (!!a.headquarters !== !!b.headquarters) return a.headquarters ? -1 : 1;
      return String(a.name).localeCompare(String(b.name));
    }).forEach(function (a) { ctx.assemblies[a.slug] = a; ctx.order.push(a.slug); });
    (settings.locations || []).forEach(function (l) { if (l && l.name) ctx.places[l.id || slugify(l.name)] = l; });
    (settings.assembly_groups || []).forEach(function (g) { if (g && g.name) ctx.groups[g.id || slugify(g.name)] = g; });
    return ctx;
  }
  function shortName(name) { return String(name || '').replace(/^GBM\s+/i, ''); }

  // A location reference → { name, address, map_link, url, kind, slug }
  function place(ref, ctx, address) {
    if (ref == null || ref === '') return null;
    var s = String(ref).trim(), m;
    if ((m = s.match(/^assembly:(.+)$/))) {
      var a = ctx.assemblies[m[1]];
      return a ? { kind: 'assembly', slug: m[1], name: a.name, address: a.address || '', url: a.url || '', map_link: a.map_link || '' }
        : { kind: 'text', name: m[1], address: '' };
    }
    if ((m = s.match(/^place:(.+)$/))) {
      var p = ctx.places[m[1]];
      return p ? { kind: 'place', slug: m[1], name: p.name, address: p.address || '', map_link: p.map_link || '' }
        : { kind: 'text', name: m[1].replace(/-/g, ' '), address: '' };
    }
    return { kind: 'text', name: s, address: address || '' };
  }
  function placeText(p) { return p ? p.name + (p.address ? ', ' + p.address : '') : ''; }

  // ── Programmes ─────────────────────────────────────────────
  function list(v) { return Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]); }
  function normalize(front, slug, url) {
    front = front || {};
    var when = list(front.when).map(function (w) {
      if (!w) return null;
      var st = toISO(w.start), en = toISO(w.end) || st;
      if (!st) return null;
      if (en < st) en = st;
      return { start: st, end: en, start_time: toTime(w.start_time), end_time: toTime(w.end_time), note: w.note ? String(w.note) : '' };
    }).filter(Boolean);
    if (!when.length && front.dates) {
      var p = parseDateText(front.dates);
      if (p) when.push({ start: p.start, end: p.end < p.start ? p.start : p.end, start_time: '', end_time: '', note: '' });
    }
    when.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
    var scope = SCOPES[front.scope] ? front.scope : 'national';
    var held = { one_place: 1, by_group: 1, each_assembly: 1 }[front.held_at] ? front.held_at : 'one_place';
    if (scope === 'open') held = 'one_place';
    return {
      slug: slug, url: url || ('/programmes/' + slug + '/'),
      title: String(front.title || slug),
      theme: front.theme ? String(front.theme) : '',
      scripture: front.scripture ? String(front.scripture) : '',
      category: CATEGORIES[front.category] ? front.category : 'other',
      audience: front.audience ? String(front.audience) : '',
      status: { tentative: 1, postponed: 1, cancelled: 1 }[front.status] ? front.status : 'confirmed',
      time_text: front.time ? String(front.time) : '',
      scope: scope,
      assemblies: list(front.assemblies).map(String),
      held_at: held,
      location: front.location || front.venue || '',
      venue_address: front.venue_address ? String(front.venue_address) : '',
      groups: list(front.groups).filter(function (g) { return g && typeof g === 'object'; }).map(function (g) {
        return { name: g.name ? String(g.name) : '', group: g.group ? String(g.group) : '', assemblies: list(g.assemblies).map(String), location: g.location || '' };
      }),
      banner: front.banner || '',
      featured: front.featured === true,
      major: front.major === true,
      when: when
    };
  }

  // Which assemblies take part
  function participants(prog, ctx) {
    if (prog.scope === 'assemblies') return prog.assemblies.filter(function (s) { return ctx.assemblies[s]; });
    return ctx.order.slice();
  }
  function groupMembers(g, ctx) {
    var out = [];
    if (g.group && ctx.groups[g.group]) list(ctx.groups[g.group].assemblies).forEach(function (s) { if (out.indexOf(s) < 0) out.push(String(s)); });
    g.assemblies.forEach(function (s) { if (out.indexOf(s) < 0) out.push(s); });
    return out;
  }
  function groupName(g, ctx) { return g.name || (g.group && ctx.groups[g.group] ? ctx.groups[g.group].name : '') || 'Group'; }
  function defaultPlace(prog, ctx) { return place(prog.location, ctx, prog.venue_address); }

  // Where an assembly attends this programme → { place, group, own, tba }
  function whereFor(prog, slug, ctx) {
    if (prog.held_at === 'each_assembly') {
      var a = ctx.assemblies[slug];
      return { own: true, place: a ? { kind: 'assembly', slug: slug, name: a.name, address: a.address || '', url: a.url || '', map_link: a.map_link || '' } : null };
    }
    if (prog.held_at === 'by_group') {
      for (var i = 0; i < prog.groups.length; i++) {
        var g = prog.groups[i];
        if (groupMembers(g, ctx).indexOf(slug) >= 0) {
          var gp = place(g.location, ctx);
          return { group: groupName(g, ctx), place: gp, tba: !gp };
        }
      }
    }
    var p = defaultPlace(prog, ctx);
    return { place: p, tba: !p };
  }
  // The national picture → { kind: one|groups|each, place, groups: [{ name, assemblies:[slug], place }] }
  function overview(prog, ctx) {
    if (prog.held_at === 'each_assembly') return { kind: 'each', assemblies: participants(prog, ctx) };
    if (prog.held_at === 'by_group') {
      var seen = [];
      var groups = prog.groups.map(function (g) {
        var m = groupMembers(g, ctx).filter(function (s) { return ctx.assemblies[s] && seen.indexOf(s) < 0; });
        seen = seen.concat(m);
        return { name: groupName(g, ctx), assemblies: m, place: place(g.location, ctx) };
      });
      var rest = participants(prog, ctx).filter(function (s) { return seen.indexOf(s) < 0; });
      return { kind: 'groups', groups: groups, rest: rest, place: defaultPlace(prog, ctx) };
    }
    return { kind: 'one', place: defaultPlace(prog, ctx) };
  }
  function overviewText(ov, ctx) {
    if (ov.kind === 'each') return 'At each assembly';
    if (ov.kind === 'groups') return 'Assemblies meet in groups: ' + ov.groups.map(function (g) { return g.name + (g.place ? ' at ' + g.place.name : ''); }).join('; ');
    return ov.place ? placeText(ov.place) : 'Venue to be announced';
  }

  // ── Events ─────────────────────────────────────────────────
  // view: '' (national) or an assembly slug. Returns events sorted by date.
  // includeAll: with no view, also list assembly programmes (calendar page "everything").
  function events(programmes, ctx, view, includeAll) {
    var out = [];
    programmes.forEach(function (prog) {
      var inView = view ? !!ctx.assemblies[view] && participants(prog, ctx).indexOf(view) >= 0 : (includeAll || prog.scope !== 'assemblies');
      if (!inView) return;
      var where = view ? whereFor(prog, view, ctx) : null;
      var ov = overview(prog, ctx);
      prog.when.forEach(function (w, i) {
        out.push({
          id: prog.slug + '-' + w.start + (prog.when.length > 1 && prog.when.filter(function (x) { return x.start === w.start; }).length > 1 ? '-' + i : ''),
          prog: prog, start: w.start, end: w.end, start_time: w.start_time, end_time: w.end_time, note: w.note,
          allDay: !w.start_time, where: where, overview: ov,
          locationText: where ? (where.place ? placeText(where.place) : 'Venue to be announced') : overviewText(ov, ctx)
        });
      });
    });
    out.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : (a.start_time || '') < (b.start_time || '') ? -1 : 1; });
    return out;
  }
  // The first date range of a programme that has not ended by `today` (YYYY-MM-DD), or null when it is past.
  function nextDate(prog, today) {
    for (var i = 0; i < prog.when.length; i++) if (prog.when[i].end >= today) return prog.when[i];
    return null;
  }
  // Programmes still to come, soonest first: major ones, featured ones, then the rest.
  function upcomingProgrammes(programmes, today) {
    return programmes.map(function (p) { return { prog: p, next: nextDate(p, today) }; })
      .filter(function (x) { return x.next && x.prog.status !== 'cancelled'; })
      .sort(function (a, b) { return a.next.start < b.next.start ? -1 : a.next.start > b.next.start ? 1 : 0; });
  }
  function timeLabel(ev) {
    if (!ev.start_time) return ev.prog.time_text || '';
    return time12(ev.start_time) + (ev.end_time ? ' – ' + time12(ev.end_time) : '');
  }

  // ── iCalendar (RFC 5545) ───────────────────────────────────
  function esc(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function fold(line) {
    // Fold at 75 octets without splitting a UTF-8 character
    var out = [], cur = '', bytes = 0, limit = 75;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i], cp = line.codePointAt(i);
      if (cp > 0xffff) { ch = line.slice(i, i + 2); i++; }
      var n = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
      if (bytes + n > limit) { out.push(cur); cur = ' '; bytes = 1; limit = 75; }
      cur += ch; bytes += n;
    }
    out.push(cur);
    return out.join('\r\n');
  }
  function stamp(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  function dt(iso, t) { return iso.replace(/-/g, '') + 'T' + t.replace(':', '') + '00'; }
  function eventDescription(ev, ctx) {
    var p = ev.prog, lines = [];
    if (p.theme) lines.push('Theme: ' + p.theme + (p.scripture ? ' (' + p.scripture + ')' : ''));
    if (p.audience) lines.push('Open to: ' + p.audience);
    if (p.scope === 'open') lines.push('Open to all, everyone is welcome.');
    if (ev.where) {
      if (ev.where.own) lines.push('Held at each assembly.');
      if (ev.where.group) lines.push('Your group: ' + ev.where.group);
    } else if (ev.overview.kind === 'groups') {
      ev.overview.groups.forEach(function (g) {
        lines.push(g.name + ': ' + (g.place ? placeText(g.place) : 'venue to be announced') + (g.assemblies.length ? ' (' + g.assemblies.map(function (s) { return shortName(ctx.assemblies[s].name); }).join(', ') + ')' : ''));
      });
    }
    if (ev.note) lines.push(ev.note);
    if (p.status !== 'confirmed') lines.push('Status: ' + p.status.charAt(0).toUpperCase() + p.status.slice(1));
    lines.push('Details: ' + ctx.siteUrl + p.url);
    return lines.join('\n');
  }
  function vevent(ev, ctx, uidSuffix, now) {
    var p = ev.prog, L = [];
    L.push('BEGIN:VEVENT');
    L.push('UID:' + ev.id + (uidSuffix ? '-' + uidSuffix : '') + '@gbmfamily.org');
    L.push('DTSTAMP:' + stamp(now));
    if (ev.allDay) {
      L.push('DTSTART;VALUE=DATE:' + ev.start.replace(/-/g, ''));
      L.push('DTEND;VALUE=DATE:' + addDays(ev.end, 1).replace(/-/g, ''));
      L.push('TRANSP:TRANSPARENT');
    } else {
      var endT = ev.end_time;
      var endD = ev.end;
      if (!endT) {
        var h = +ev.start_time.slice(0, 2) + 2;
        endT = h >= 24 ? '23:59' : pad(h) + ev.start_time.slice(2);
      } else if (ev.end === ev.start && endT <= ev.start_time) endD = addDays(ev.start, 1);
      L.push('DTSTART;TZID=' + TZ + ':' + dt(ev.start, ev.start_time));
      L.push('DTEND;TZID=' + TZ + ':' + dt(endD, endT));
    }
    L.push('SUMMARY:' + esc(p.title + (p.status === 'cancelled' ? ' (cancelled)' : p.status === 'postponed' ? ' (postponed)' : '')));
    if (ev.locationText) L.push('LOCATION:' + esc(ev.locationText));
    L.push('DESCRIPTION:' + esc(eventDescription(ev, ctx)));
    L.push('URL:' + ctx.siteUrl + p.url);
    L.push('CATEGORIES:' + esc(CATEGORIES[p.category].label));
    L.push('STATUS:' + ({ tentative: 'TENTATIVE', cancelled: 'CANCELLED' }[p.status] || 'CONFIRMED'));
    L.push('END:VEVENT');
    return L;
  }
  function ics(name, description, evs, ctx, opts) {
    opts = opts || {};
    var now = opts.now || new Date();
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Grace Bible Mission//gbmfamily.org calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:' + esc(name), 'X-WR-CALDESC:' + esc(description || ''), 'X-WR-TIMEZONE:' + TZ,
      'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
      'BEGIN:VTIMEZONE', 'TZID:' + TZ, 'X-LIC-LOCATION:' + TZ, 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0100', 'TZNAME:WAT', 'END:STANDARD', 'END:VTIMEZONE'];
    evs.forEach(function (ev) { L = L.concat(vevent(ev, ctx, opts.uidSuffix, now)); });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }

  // ── Subscribe links ────────────────────────────────────────
  function feedPath(view) { return '/calendar/' + (view || 'gbm') + '.ics'; }
  function subscribeLinks(siteUrl, view) {
    var https = siteUrl.replace(/\/$/, '') + feedPath(view);
    var webcal = https.replace(/^https?:/, 'webcal:');
    return {
      https: https, webcal: webcal,
      google: 'https://calendar.google.com/calendar/render?cid=' + encodeURIComponent(webcal),
      outlook: 'https://outlook.live.com/calendar/0/addfromweb?url=' + encodeURIComponent(https) + '&name=' + encodeURIComponent('GBM calendar')
    };
  }
  // A Google "add this one event" link
  function googleEventLink(ev, ctx) {
    var d = ev.allDay ? ev.start.replace(/-/g, '') + '/' + addDays(ev.end, 1).replace(/-/g, '')
      : dt(ev.start, ev.start_time) + '/' + dt(ev.end, ev.end_time || ev.start_time);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.prog.title) + '&dates=' + d +
      (ev.allDay ? '' : '&ctz=' + encodeURIComponent(TZ)) + '&location=' + encodeURIComponent(ev.locationText || '') +
      '&details=' + encodeURIComponent(eventDescription(ev, ctx));
  }

  return {
    TZ: TZ, CATEGORIES: CATEGORIES, SCOPES: SCOPES, MON: MON, DAY: DAY,
    toISO: toISO, toTime: toTime, time12: time12, addDays: addDays, daysBetween: daysBetween, weekday: weekday,
    rangeLabel: rangeLabel, parseDateText: parseDateText, slugify: slugify, shortName: shortName,
    context: context, place: place, placeText: placeText, normalize: normalize, participants: participants,
    groupMembers: groupMembers, whereFor: whereFor, overview: overview, overviewText: overviewText,
    events: events, timeLabel: timeLabel, nextDate: nextDate, upcomingProgrammes: upcomingProgrammes, ics: ics, feedPath: feedPath, subscribeLinks: subscribeLinks,
    googleEventLink: googleEventLink, eventDescription: eventDescription
  };
});
