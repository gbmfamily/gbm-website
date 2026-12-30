#!/usr/bin/env node
/* Writes _data/seo_build.json: the day each page's content last really changed, from the
   git history, for sitemap.xml. Google ignores dates that move on every publish, so these
   only move when the content does. Without the full history it writes no dates at all. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const git = (...a) => execFileSync('git', ['-C', ROOT, '-c', 'core.quotePath=false', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });

const files = {};
if (git('rev-parse', '--is-shallow-repository').trim() === 'false') {
  let day = '';
  git('log', '--format=@%cs', '--name-only').split('\n').forEach((l) => {
    if (l[0] === '@') day = l.slice(1); else if (l && !files[l]) files[l] = day;   // newest first
  });
}
const newest = (...starts) => Object.keys(files).filter((f) => starts.some((s) => f.startsWith(s)) && fs.existsSync(path.join(ROOT, f))).map((f) => files[f]).sort().pop() || '';
const pages = {
  '/': newest('index.md', '_data/home.json', '_data/weekly_schedule.json'),
  '/about/': newest('pages/about.md', '_data/about.json', '_data/leadership.json', '_data/weekly_schedule.json'),
  '/assemblies/': newest('pages/assemblies.md', '_assemblies/'),
  '/fellowships/': newest('pages/fellowships.md', '_fellowships/'),
  '/programmes/': newest('pages/programmes.md', '_programmes/'),
  '/calendar/': newest('pages/calendar.md', '_programmes/', '_data/calendar.json'),
  '/pastors/': newest('pages/pastors.md', '_people/', '_data/leadership.json')
};
// Drafts of blog posts are not on the website, so they date nothing
const isDraft = (f) => { try { return /^published:\s*["']?false/m.test(fs.readFileSync(path.join(ROOT, f), 'utf8').split(/^---\s*$/m)[1] || ''); } catch (e) { return true; } };
Object.keys(files).filter((f) => f.startsWith('_posts/') && isDraft(f)).forEach((f) => { delete files[f]; });
pages['/blog/'] = newest('_posts/');
const docs = {};
Object.keys(files).filter((f) => /^_(assemblies|fellowships|programmes|people|posts)\//.test(f)).forEach((f) => { docs[f] = files[f]; });
fs.writeFileSync(path.join(ROOT, '_data/seo_build.json'), JSON.stringify({ pages, docs }, null, 1) + '\n');
console.log(`SEO dates: ${Object.keys(docs).length} content files${Object.keys(docs).length ? '' : ' (no history here, so no dates)'}`);
