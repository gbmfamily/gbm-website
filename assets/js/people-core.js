/* ============================================================
 * GBM people core: shared by tools/build-people.js (which writes
 * _data/people_build.json for the website when it builds) and by
 * the console at /admin/ (previews, pickers and warnings).
 * One place decides who serves where, past and present.
 *
 * The rule:
 *   - Who leads a place now is set ON THE PLACE:
 *       assembly    _assemblies/<slug>.md   pastor: { person: <slug>, since: 2019 }
 *       fellowship  _fellowships/<slug>.md  leadership: [{ person, role, since }]
 *       national    _data/leadership.json   [{ person, title, since, bio }]
 *   - Everything else is set ON THE PERSON (_people/<slug>.md):
 *       name, honorific (Pastor, Deacon, Bro. …), pastor (true/false), photo,
 *       summary (short profile; the page body is the full profile),
 *       assembly (where they worship now), status (active | retired | late),
 *       ordained / retired / born / died (years), phone, email,
 *       links: [{ label, url }],
 *       roles: [{ title, at, from, to, current, note }]   other duties now (current: true)
 *                                                         and every past position
 *              at: "assembly:<slug>" | "fellowship:<slug>" | "national" | any text
 *       milestones: [{ year, text }]                      other moments in their timeline
 *   Older files that typed a name instead of choosing a person
 *   (pastor.name, leadership[].name) still work: the name is matched
 *   to a person when it can be, and shown as typed when it cannot.
 *   The data leaves room for more later (for example a spouse link).
 * ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GBMPeople = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var HONORIFICS = ['pastor', 'pst', 'rev', 'reverend', 'dr', 'dcn', 'dcns', 'deacon', 'deaconess', 'bro', 'brother', 'sis', 'sister',
    'elder', 'evang', 'evangelist', 'mr', 'mrs', 'miss', 'ms', 'prof', 'apostle', 'bishop', 'mummy', 'daddy', 'late'];
  var TITLES = ['Pastor', 'Rev.', 'Deacon', 'Deaconess', 'Elder', 'Evangelist', 'Dr.', 'Prof.', 'Bro.', 'Sis.', 'Mr.', 'Mrs.', 'Miss'];
  var STATUSES = [['active', 'Active'], ['retired', 'Retired from active duty'], ['late', 'Late (of blessed memory)']];
  var GROUPS = [
    { key: 'national', title: 'National Leadership', intro: 'The leaders of Grace Bible Mission nationally.' },
    { key: 'assembly_pastors', title: 'Assembly Pastors', intro: 'The pastor in charge of each assembly.' },
    { key: 'pastors', title: 'Pastors', intro: 'Other pastors serving in our assemblies and across the mission.' },
    { key: 'leaders', title: 'Leaders & Officers', intro: 'Fellowship presidents, coordinators and other officers.' },
    { key: 'retired', title: 'Retired', intro: 'Retired from active duty, and still part of the family.' },
    { key: 'late', title: 'Of Blessed Memory', intro: 'Those who served faithfully and have gone to be with the Lord.' }
  ];

  function str(v) { return v == null ? '' : String(v).trim(); }
  function year(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return v > 0 ? Math.floor(v) : null;
    if (v instanceof Date && !isNaN(v)) return v.getUTCFullYear();
    var m = String(v).match(/(1[89]\d\d|20\d\d|21\d\d)/);
    return m ? Number(m[1]) : null;
  }
  function norm(name) {
    return str(name).toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/[\s-]+/).filter(function (w) { return w && HONORIFICS.indexOf(w) < 0; }).join(' ');
  }
  function initials(name) {
    var w = norm(name).split(' ').filter(Boolean);
    if (!w.length) return '?';
    return (w[0].charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : '')).toUpperCase();
  }
  function shortName(n) { return str(n).replace(/^GBM\s+/i, ''); }
  function display(f) {
    var name = str(f.name), t = str(f.title);
    if (!t || name.toLowerCase().indexOf(t.toLowerCase() + ' ') === 0) return name;
    return t + ' ' + name;
  }
  function slugify(s) {
    return str(s).toLowerCase().replace(/&/g, ' and ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'person';
  }
  function plain(md) {
    return str(md).replace(/\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();
  }
  function cut(s, n) { s = plain(s); if (s.length <= n) return s; s = s.slice(0, n); var i = s.lastIndexOf(' '); return (i > n * 0.6 ? s.slice(0, i) : s).replace(/[,;:.\s]+$/, '') + '…'; }
  function isPlaceholder(n) { var x = str(n).toLowerCase(); return !x || x === 'to be updated' || x === 'tbu' || x === 'tba' || x === 'to be announced'; }

  // A link a visitor can follow: http(s), mailto or tel only
  function safeUrl(u) { u = str(u); if (/^(https?:|mailto:|tel:)/i.test(u)) return u; if (/^www\./i.test(u)) return 'https://' + u; return ''; }
  function linkLabel(l) {
    var lab = str(l.label); if (lab) return lab;
    var u = str(l.url).toLowerCase();
    var known = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['youtu.be', 'YouTube'], ['linkedin', 'LinkedIn'], ['twitter', 'X'], ['x.com', 'X'], ['tiktok', 'TikTok'], ['wa.me', 'WhatsApp'], ['whatsapp', 'WhatsApp'], ['spotify', 'Spotify'], ['mailto:', 'Email']];
    for (var i = 0; i < known.length; i++) if (u.indexOf(known[i][0]) >= 0) return known[i][1];
    return u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] || 'Website';
  }

  /*
   * input: {
   *   people:      [{ slug, front, body }],
   *   assemblies:  [{ slug, front }],
   *   fellowships: [{ slug, front }],
   *   leadership:  [ ...entries of _data/leadership.json ]
   * }
   */
  function build(input) {
    var warnings = [];
    var P = {}, order = [];
    var byNorm = {}, bySurname = {};
    (input.people || []).forEach(function (it) {
      if (!it || !it.slug) return;
      var f = it.front || {};
      var status = str(f.status).toLowerCase();
      if (status !== 'retired' && status !== 'late') status = 'active';
      var p = {
        slug: it.slug, url: '/people/' + it.slug + '/',
        name: str(f.name) || it.slug, title: str(f.honorific), pastor: !!f.pastor,
        status: status, photo: str(f.photo), phone: str(f.phone), email: str(f.email),
        summary: str(f.summary) || cut(it.body, 220),
        ordained: year(f.ordained), retired: year(f.retired), born: year(f.born), died: year(f.died),
        links: (Array.isArray(f.links) ? f.links : []).filter(function (l) { return l && safeUrl(l.url); }).map(function (l) { return { label: linkLabel(l), url: safeUrl(l.url) }; }),
        _roles: Array.isArray(f.roles) ? f.roles.filter(function (r) { return r && (str(r.title) || str(r.at)); }) : [],
        _milestones: Array.isArray(f.milestones) ? f.milestones.filter(function (m) { return m && str(m.text); }) : [],
        _assembly: str(f.assembly),
        current: [], past: []
      };
      p.display = display(p);
      p.initials = initials(p.name);
      p.status_label = status === 'late' ? 'Of blessed memory' : status === 'retired' ? (p.pastor ? 'Retired from active duty' : 'Retired') : '';
      p.life = status === 'late' && (p.born || p.died) ? (p.born || '') + ' – ' + (p.died || '') : '';
      P[it.slug] = p; order.push(it.slug);
      var n = norm(p.name);
      if (n) { (byNorm[n] = byNorm[n] || []).push(it.slug); var w = n.split(' '); var s = w[w.length - 1]; (bySurname[s] = bySurname[s] || []).push(it.slug); }
    });

    function match(name) {
      var n = norm(name); if (!n) return null;
      if (byNorm[n] && byNorm[n].length === 1) return byNorm[n][0];
      var w = n.split(' ');
      if (w.length === 1 && bySurname[n] && bySurname[n].length === 1) return bySurname[n][0];
      // first and last name the same, middle initials differ ("Adebayo O. Obasa" / "Adebayo Obasa")
      if (w.length > 1) {
        var hits = order.filter(function (s) { var x = norm(P[s].name).split(' '); return x.length > 1 && x[0] === w[0] && x[x.length - 1] === w[w.length - 1]; });
        if (hits.length === 1) return hits[0];
      }
      return null;
    }
    // Who an entry on a place points to: a person, or a typed name
    function resolve(entry, where) {
      entry = entry || {};
      var slug = str(entry.person);
      if (slug) {
        if (P[slug]) return ref(P[slug]);
        warnings.push(where + ' points to a person that no longer exists (' + slug + ').');
        return null;
      }
      var name = str(entry.name);
      if (isPlaceholder(name)) return null;
      var m = match(name);
      if (m) return ref(P[m], entry);
      return { slug: null, url: null, legacy: true, display: name, name: name, title: '', photo: str(entry.photo), phone: str(entry.phone), initials: initials(name), status: 'active', pastor: /^(pastor|pst|rev)\b/i.test(name) };
    }
    function ref(p, entry) {
      entry = entry || {};
      return { slug: p.slug, url: p.url, display: p.display, name: p.name, title: p.title, photo: p.photo || str(entry.photo), phone: p.phone || str(entry.phone), initials: p.initials, status: p.status, pastor: p.pastor, status_label: p.status_label };
    }

    // ── Places ────────────────────────────────────────────────
    var A = {}, aOrder = [], F = {}, fOrder = [];
    (input.assemblies || []).forEach(function (a) {
      var f = a.front || {};
      A[a.slug] = { slug: a.slug, name: str(f.name) || a.slug, short: shortName(f.name || a.slug), url: '/assemblies/' + a.slug + '/', headquarters: !!f.headquarters, _front: f };
      aOrder.push(a.slug);
    });
    aOrder.sort(function (x, y) { var a = A[x], b = A[y]; if (a.headquarters !== b.headquarters) return a.headquarters ? -1 : 1; return a.name.localeCompare(b.name); });
    (input.fellowships || []).forEach(function (fl) {
      var f = fl.front || {};
      F[fl.slug] = { slug: fl.slug, name: str(f.name) || fl.slug, short: str(f.name) || fl.slug, url: '/fellowships/' + fl.slug + '/', _front: f };
      fOrder.push(fl.slug);
    });
    fOrder.sort(function (x, y) { return F[x].name.localeCompare(F[y].name); });
    var NATIONAL = { kind: 'national', slug: '', name: 'Grace Bible Mission (national)', short: 'National', url: '/about/#leadership' };
    function place(at) {
      at = str(at);
      var m = at.match(/^(assembly|fellowship):(.+)$/);
      if (m) {
        var o = (m[1] === 'assembly' ? A : F)[m[2]];
        if (o) return { kind: m[1], slug: o.slug, name: o.name, short: o.short, url: o.url };
        return { kind: 'text', slug: '', name: m[2], short: m[2], url: null };
      }
      if (at.toLowerCase() === 'national') return NATIONAL;
      return at ? { kind: 'text', slug: '', name: at, short: at, url: null } : null;
    }

    // National leadership (in the order of the list)
    var national = [];
    (Array.isArray(input.leadership) ? input.leadership : []).forEach(function (e, i) {
      if (!e) return;
      var r = resolve(e, 'National leadership, line ' + (i + 1));
      if (!r) return;
      if (r.status === 'late') { warnings.push(r.display + ' is marked late but is still in National leadership.'); return; }
      var t = str(e.title);
      national.push({ person: r, title: t, since: year(e.since), bio: str(e.bio) || (i === 0 && r.slug ? P[r.slug].summary : '') });
      if (r.slug) P[r.slug].current.push({ title: t || 'National leadership', place: NATIONAL, from: year(e.since), source: 'national', rank: 0 });
    });

    // Assemblies: the assembly pastor
    var assemblies = {};
    aOrder.forEach(function (s) {
      var a = A[s], f = a._front, pe = f.pastor && typeof f.pastor === 'object' ? f.pastor : (typeof f.pastor === 'string' ? { name: f.pastor } : {});
      var r = resolve(pe, a.name + ' (assembly pastor)');
      if (r && r.status === 'late') { warnings.push(r.display + ' is marked late but is still the pastor of ' + a.name + '.'); r = null; }
      assemblies[s] = { slug: s, name: a.name, url: a.url, pastor: r, pastor_since: year(pe.since), pastor_duties: [], pastors: [], leaders: [], past: [] };
      if (r && r.slug) P[r.slug].current.push({ title: 'Assembly Pastor', place: place('assembly:' + s), from: year(pe.since), source: 'assembly', rank: 1, main: true });
    });

    // Fellowships: their leaders
    var fellowships = {};
    fOrder.forEach(function (s) {
      var fl = F[s], f = fl._front, list = [];
      (Array.isArray(f.leadership) ? f.leadership : []).forEach(function (e, i) {
        if (!e) return;
        var r = resolve(e, fl.name + ', leader ' + (i + 1));
        if (!r) return;
        if (r.status === 'late') { warnings.push(r.display + ' is marked late but is still a leader of ' + fl.name + '.'); return; }
        var role = str(e.role);
        list.push({ person: r, role: role, since: year(e.since), phone: str(e.phone) || r.phone });
        if (r.slug) P[r.slug].current.push({ title: role || 'Leader', place: place('fellowship:' + s), from: year(e.since), source: 'fellowship', rank: 2 });
      });
      fellowships[s] = { slug: s, name: fl.name, url: fl.url, leaders: list, past: [] };
    });

    // People: their own roles (other current duties, and the past)
    order.forEach(function (s) {
      var p = P[s];
      p._roles.forEach(function (r) {
        var pl = place(r.at), t = str(r.title) || 'Served';
        var pos = { title: t, place: pl, from: year(r.from), to: year(r.to), note: str(r.note), source: 'person', rank: pl && pl.kind === 'national' ? 0 : 3 };
        var current = r.current === true || r.current === 'true';
        if (current && p.status !== 'late') {
          var dup = p.current.some(function (c) { return c.title.toLowerCase() === t.toLowerCase() && (c.place && pl ? c.place.kind === pl.kind && c.place.slug === pl.slug : !c.place === !pl); });
          if (!dup) p.current.push(pos);
        } else {
          p.past.push(pos);
          if (pl && pl.kind === 'assembly' && assemblies[pl.slug]) assemblies[pl.slug].past.push({ person: ref(p), title: t, from: pos.from, to: pos.to });
          if (pl && pl.kind === 'fellowship' && fellowships[pl.slug]) fellowships[pl.slug].past.push({ person: ref(p), title: t, from: pos.from, to: pos.to });
        }
      });
      p.current.sort(function (a, b) { return a.rank - b.rank; });
      // Where they worship: as set, or the assembly they pastor
      var w = p._assembly && A[p._assembly] ? p._assembly : '';
      if (!w && p._assembly) warnings.push(p.display + ' worships at an assembly that no longer exists (' + p._assembly + ').');
      var derived = false;
      if (!w) { var mp = p.current.filter(function (c) { return c.main; })[0]; if (mp) { w = mp.place.slug; derived = true; } }
      p.assembly = w ? { slug: w, name: A[w].name, short: A[w].short, url: A[w].url, derived: derived } : null;
      var c0 = p.current[0];
      p.primary = c0 ? c0.title + (c0.place && c0.place.kind !== 'national' ? ', ' + c0.place.short : '') : (p.status === 'active' && p.pastor ? 'Pastor' : '');
    });

    // Assemblies: everyone else who worships or serves there now
    order.forEach(function (s) {
      var p = P[s];
      if (p.status === 'late') return;
      p.current.forEach(function (c) {
        if (!c.main) return;
        assemblies[c.place.slug].pastor_duties = p.current.filter(function (x) { return x !== c; }).map(function (x) { return { title: x.title, place: x.place }; });
      });
      var here = {};
      if (p.assembly) here[p.assembly.slug] = true;
      p.current.forEach(function (c) { if (c.place && c.place.kind === 'assembly' && !c.main) here[c.place.slug] = true; });
      Object.keys(here).forEach(function (as) {
        var a = assemblies[as]; if (!a) return;
        if (a.pastor && a.pastor.slug === s) return;
        var duties = p.current.filter(function (c) { return !(c.place && c.place.kind === 'assembly' && c.place.slug === as && c.main); }).map(function (c) {
          return { title: c.title, place: c.place && c.place.kind === 'assembly' && c.place.slug === as ? null : c.place };
        });
        var row = { person: ref(p), duties: duties, worships: !!(p.assembly && p.assembly.slug === as) };
        if (p.pastor) a.pastors.push(row); else if (duties.length) a.leaders.push(row);
      });
    });
    function byName(a, b) { return norm(a.person.name).localeCompare(norm(b.person.name)); }
    function byRecent(a, b) { var x = a.to || a.from || 0, y = b.to || b.from || 0; if (!x !== !y) return x ? -1 : 1; return y - x; }
    Object.keys(assemblies).forEach(function (s) { var a = assemblies[s]; a.pastors.sort(function (x, y) { if ((x.person.status === 'retired') !== (y.person.status === 'retired')) return x.person.status === 'retired' ? 1 : -1; return byName(x, y); }); a.leaders.sort(byName); a.past.sort(byRecent); });
    Object.keys(fellowships).forEach(function (s) { fellowships[s].past.sort(byRecent); });

    // Timelines
    order.forEach(function (s) {
      var p = P[s], items = [];
      p.current.forEach(function (c) { if (c.from) items.push({ kind: 'current', year: c.from, to: null, present: true, title: c.title, place: c.place }); });
      p.past.forEach(function (c) { items.push({ kind: 'role', year: c.from, to: c.to, present: false, title: c.title, place: c.place, note: c.note }); });
      p._milestones.forEach(function (m) { items.push({ kind: 'milestone', year: year(m.year), title: str(m.text) }); });
      if (p.born) items.push({ kind: 'born', year: p.born, title: 'Born' });
      if (p.ordained) items.push({ kind: 'ordained', year: p.ordained, title: p.pastor ? 'Ordained as a pastor' : 'Ordained' });
      if (p.retired) items.push({ kind: 'retired', year: p.retired, title: 'Retired from active duty' });
      if (p.died) items.push({ kind: 'died', year: p.died, title: 'Went to be with the Lord' });
      var dated = items.filter(function (x) { return x.year; }), undated = items.filter(function (x) { return !x.year; });
      var weight = { born: 0, milestone: 1, ordained: 2, role: 3, current: 4, retired: 5, died: 6 };
      dated.sort(function (a, b) { return a.year - b.year || weight[a.kind] - weight[b.kind]; });
      undated.sort(function (a, b) { return (a.kind === 'current' ? 0 : 1) - (b.kind === 'current' ? 0 : 1); });
      p.timeline = dated.concat(undated).map(function (x) {
        x.when = x.year ? (x.present ? x.year + ' – present' : x.to && x.to !== x.year ? x.year + ' – ' + x.to : String(x.year)) : (x.present ? 'Now' : x.to ? 'Until ' + x.to : '');
        return x;
      });
    });

    // Directory groups: everyone once, in the first group that fits
    var groups = {}; GROUPS.forEach(function (g) { groups[g.key] = []; });
    var placed = {};
    national.forEach(function (n) { if (n.person.slug && !placed[n.person.slug]) { groups.national.push(n.person.slug); placed[n.person.slug] = 1; } });
    aOrder.forEach(function (as) { var r = assemblies[as].pastor; if (r && r.slug && !placed[r.slug]) { groups.assembly_pastors.push(r.slug); placed[r.slug] = 1; } });
    order.slice().sort(function (a, b) { return norm(P[a].name).localeCompare(norm(P[b].name)); }).forEach(function (s) {
      if (placed[s]) return;
      var p = P[s];
      var g = p.status === 'late' ? 'late' : p.status === 'retired' ? 'retired' : p.pastor ? 'pastors' : 'leaders';
      groups[g].push(s); placed[s] = 1;
    });
    order.forEach(function (s) {
      var p = P[s];
      p.group = GROUPS.filter(function (g) { return groups[g.key].indexOf(s) >= 0; })[0].key;
      p.search = [p.display, p.primary, p.assembly ? p.assembly.short : '', p.current.map(function (c) { return c.title + ' ' + (c.place ? c.place.short : ''); }).join(' '), p.status_label].join(' ').toLowerCase().replace(/\s+/g, ' ').trim();
      delete p._roles; delete p._milestones; delete p._assembly;
    });
    // The public Pastors page (/pastors/): senior leadership in the order of
    // National leadership, every other pastor A–Z (retired included), then the late.
    // Leaders who are not pastors keep their own pages but are not listed there.
    var senior = [], seen = {};
    national.forEach(function (n) { if (n.person.slug && !seen[n.person.slug]) { senior.push(n.person.slug); seen[n.person.slug] = 1; } });
    var az = function (a, b) { return norm(P[a].name).localeCompare(norm(P[b].name)); };
    var rest = order.filter(function (s) { return P[s].pastor && !seen[s] && P[s].status !== 'late'; }).sort(az);
    var late = order.filter(function (s) { return P[s].pastor && !seen[s] && P[s].status === 'late'; }).sort(az);
    var directory = [
      { key: 'senior', title: 'Senior Leadership', intro: 'The national leadership of Grace Bible Mission.', people: senior },
      { key: 'pastors', title: 'Pastors', intro: 'Every other pastor of Grace Bible Mission, A to Z.', people: rest },
      { key: 'late', title: 'Of Blessed Memory', intro: 'Pastors who served faithfully and have gone to be with the Lord.', people: late }
    ].filter(function (g) { return g.people.length; });

    return { people: P, order: order, assemblies: assemblies, fellowships: fellowships, national: national, directory: directory, warnings: warnings, match: match, count: order.length };
  }

  // Who refers to a person (for the console before a delete)
  function references(slug, input) {
    var out = [];
    (input.assemblies || []).forEach(function (a) { var f = a.front || {}; if (f.pastor && f.pastor.person === slug) out.push((f.name || a.slug) + ' (assembly pastor)'); });
    (input.fellowships || []).forEach(function (fl) { var f = fl.front || {}; (f.leadership || []).forEach(function (e) { if (e && e.person === slug) out.push((f.name || fl.slug) + ' (' + (e.role || 'leader') + ')'); }); });
    (input.leadership || []).forEach(function (e) { if (e && e.person === slug) out.push('National leadership (' + (e.title || '') + ')'); });
    return out;
  }

  return {
    build: build, references: references, norm: norm, initials: initials, display: display, slugify: slugify, year: year,
    isPlaceholder: isPlaceholder, safeUrl: safeUrl, TITLES: TITLES, STATUSES: STATUSES, GROUPS: GROUPS
  };
});
