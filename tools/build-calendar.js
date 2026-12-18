#!/usr/bin/env node
/*
 * Builds the church calendar files before Jekyll runs (see
 * .github/workflows/pages.yml). GitHub Pages has no server, so the
 * subscribable feeds are written here as plain files:
 *
 *   calendar/gbm.ics                 national calendar (every national and open programme)
 *   calendar/<assembly>.ics          one per assembly: national programmes with that
 *                                    assembly's own location, plus its own programmes
 *   calendar/programmes/<slug>.ics   every date of one programme ("add to my calendar")
 *   calendar/events.json             data for the calendar page, home and assembly pages
 *   _data/calendar_build.json        dates and places for the Liquid templates
 *
 * These are build output: .gitignore keeps them out of the repository.
 * Run it locally with:  node tools/build-calendar.js   (then jekyll serve)
 * It never stops the site from building: problems are printed as warnings.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const jsyaml = require(path.join(root, 'admin/lib/js-yaml.min.js'));
const Cal = require(path.join(root, 'assets/js/calendar-core.js'));

const warn = (m) => console.log('::warning::' + m);
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

function parseMd(text) {
  const m = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { front: {}, body: text };
  return { front: jsyaml.load(m[1]) || {}, body: m[2] };
}
function collection(dir) {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full).filter((f) => /\.md$/.test(f)).sort().map((f) => {
    try { return Object.assign({ slug: f.replace(/\.md$/, '') }, parseMd(read(dir + '/' + f))); }
    catch (e) { warn(dir + '/' + f + ' could not be read: ' + e.message); return null; }
  }).filter(Boolean);
}
function summary(md) {
  return String(md || '').replace(/\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 280);
}
const mapSearch = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);

// ── Site address ────────────────────────────────────────────
let siteUrl = 'https://gbmfamily.org';
try { const m = read('_config.yml').match(/^url:\s*["']?([^"'\s#]+)/m); if (m) siteUrl = m[1].replace(/\/$/, ''); } catch (e) { }
let baseurl = '';
try { const m = read('_config.yml').match(/^baseurl:\s*["']?([^"'\s#]*)/m); if (m) baseurl = m[1].replace(/\/$/, ''); } catch (e) { }
const fullUrl = siteUrl + baseurl;

// ── Inputs ──────────────────────────────────────────────────
let settings = {};
try { settings = JSON.parse(read('_data/calendar.json')); } catch (e) { if (fs.existsSync(path.join(root, '_data/calendar.json'))) warn('_data/calendar.json could not be read: ' + e.message); }
const assemblies = collection('_assemblies').map((a) => ({
  slug: a.slug, name: String(a.front.name || a.slug), address: String(a.front.address || ''),
  headquarters: !!a.front.headquarters, url: '/assemblies/' + a.slug + '/',
  map_link: mapSearch(String(a.front.name || '') + ', ' + String(a.front.address || ''))
}));
const ctx = Cal.context(assemblies, settings, fullUrl);
Object.keys(ctx.places).forEach((k) => { const p = ctx.places[k]; if (!p.map_link) p.map_link = mapSearch(p.name + (p.address ? ', ' + p.address : '')); });

const programmes = [];
collection('_programmes').forEach((d) => {
  try {
    if (d.front.published === false) return;
    const p = Cal.normalize(d.front, d.slug);
    p.summary = summary(d.body);
    if (!p.when.length) warn('Programme "' + p.title + '" has no dates, so it is not on the calendar.');
    p.assemblies.forEach((s) => { if (!ctx.assemblies[s]) warn('Programme "' + p.title + '" names an assembly that does not exist: ' + s); });
    p.groups.forEach((g) => g.assemblies.forEach((s) => { if (!ctx.assemblies[s]) warn('Programme "' + p.title + '" has a group with an unknown assembly: ' + s); }));
    programmes.push(p);
  } catch (e) { warn('_programmes/' + d.slug + '.md: ' + e.message); }
});

// ── Feeds ───────────────────────────────────────────────────
const out = path.join(root, 'calendar');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'programmes'), { recursive: true });
const now = new Date();
const write = (rel, text) => fs.writeFileSync(path.join(out, rel), text);

const national = Cal.events(programmes, ctx, '');
write('gbm.ics', Cal.ics('Grace Bible Mission', 'National programmes of Grace Bible Mission. ' + fullUrl + '/calendar/', national, ctx, { now }));
let count = 1;
ctx.order.forEach((slug) => {
  const a = ctx.assemblies[slug];
  const evs = Cal.events(programmes, ctx, slug);
  write(slug + '.ics', Cal.ics(Cal.shortName(a.name) + ' · GBM', 'Programmes for ' + a.name + ', with national programmes at the place this assembly attends. ' + fullUrl + '/calendar/?a=' + slug, evs, ctx, { now, uidSuffix: slug }));
  count++;
});
programmes.forEach((p) => {
  if (!p.when.length) return;
  const one = Cal.events([p], ctx, '', true);
  write('programmes/' + p.slug + '.ics', Cal.ics(p.title, 'Grace Bible Mission: ' + p.title, one, ctx, { now }));
});

// ── Data for the pages ──────────────────────────────────────
const asmList = ctx.order.map((s) => ctx.assemblies[s]);
write('events.json', JSON.stringify({
  generated: now.toISOString(), site_url: fullUrl,
  intro: settings.intro || '', note: settings.note || '',
  assemblies: asmList,
  locations: Object.keys(ctx.places).map((k) => Object.assign({ id: k }, ctx.places[k])),
  assembly_groups: Object.keys(ctx.groups).map((k) => Object.assign({ id: k }, ctx.groups[k])),
  programmes
}));

const liquid = { generated: now.toISOString(), programmes: {}, order: [] };
const asmRef = (s) => ({ slug: s, name: ctx.assemblies[s].name, short: Cal.shortName(ctx.assemblies[s].name), url: ctx.assemblies[s].url });
const placeRef = (p) => p ? { name: p.name, address: p.address || '', url: p.url || '', map_link: p.map_link || (p.kind === 'text' ? mapSearch(p.name + (p.address ? ', ' + p.address : '')) : ''), kind: p.kind } : null;
programmes.forEach((p) => {
  const ov = Cal.overview(p, ctx);
  const first = p.when[0], last = p.when[p.when.length - 1];
  const w = {
    kind: ov.kind, text: Cal.overviewText(ov, ctx), place: placeRef(ov.place),
    assemblies: (ov.assemblies || []).map(asmRef),
    groups: (ov.groups || []).map((g) => ({ name: g.name, place: placeRef(g.place), assemblies: g.assemblies.map(asmRef) })),
    rest: (ov.rest || []).map(asmRef)
  };
  liquid.programmes[p.slug] = {
    title: p.title, theme: p.theme, scripture: p.scripture, audience: p.audience, status: p.status,
    category: p.category, category_label: Cal.CATEGORIES[p.category].label, color: Cal.CATEGORIES[p.category].color,
    scope: p.scope, scope_label: Cal.SCOPES[p.scope],
    for_assemblies: p.scope === 'assemblies' ? Cal.participants(p, ctx).map(asmRef) : [],
    dates: p.when.map((x) => ({ start: x.start, end: x.end, label: Cal.rangeLabel(x.start, x.end, { weekday: x.start === x.end }),
      time: x.start_time ? Cal.time12(x.start_time) + (x.end_time ? ' – ' + Cal.time12(x.end_time) : '') : '', note: x.note })),
    date_label: first ? (p.when.length === 1 ? Cal.rangeLabel(first.start, first.end) : p.when.length + ' dates · ' + Cal.rangeLabel(first.start, first.start, { noYear: true }) + ' – ' + Cal.rangeLabel(last.end, last.end)) : '',
    first: first ? first.start : '', last: last ? last.end : '', year: first ? +first.start.slice(0, 4) : 0,
    where: w, feed: first ? '/calendar/programmes/' + p.slug + '.ics' : ''
  };
});
liquid.order = programmes.filter((p) => p.when.length).sort((a, b) => a.when[0].start < b.when[0].start ? -1 : 1).map((p) => p.slug);
liquid.undated = programmes.filter((p) => !p.when.length).map((p) => p.slug);
fs.writeFileSync(path.join(root, '_data/calendar_build.json'), JSON.stringify(liquid, null, 1));

console.log('Calendar: ' + programmes.length + ' programmes, ' + national.length + ' national events, ' + count + ' feeds.');
