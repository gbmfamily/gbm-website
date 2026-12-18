#!/usr/bin/env node
/*
 * Makes a GBM update file (.gbm) that the console's Updates page installs.
 * Developer-side only: needs Node 18+ and git. Nobody pushes to the
 * church repository; the owner installs the file from the console.
 *
 *   node tools/make-update.js --full --version 1.0.0 --title "The whole website" \
 *        --delete _data/leadership.yml,_data/weekly_schedule.yml
 *   node tools/make-update.js --since v1.0.0 --version 1.1.0 --title "New events page" --notes notes.md
 *
 * --since <git ref>   only files changed since that ref (each carries the blob it was
 *                     based on, so the console can spot edits made since). --requires
 *                     defaults to that tag's version (v1.0.0 → 1.0.0).
 * --full              every tracked file (first install, or a repair). Site content is
 *                     included, but the console keeps the owner's version of any content
 *                     file that already exists unless they tick it.
 * --with-content      include site content in a --since update. By default a code update
 *                     leaves out everything the console edits (see CONTENT below).
 * --delete a,b        extra paths to remove (useful with --full for retired files).
 * --requires X.Y.Z    version that must be installed first (--since sets it for you).
 * --out <file>        default: dist/gbm-<version>.gbm
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const root = path.resolve(__dirname, '..');
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });

const version = opt('version');
if (!version || version === true || !/^\d+\.\d+\.\d+$/.test(version)) { console.error('Give --version X.Y.Z, e.g. --version 1.1.0'); process.exit(1); }
const full = !!opt('full', false);
const since = opt('since');
if (!full && (!since || since === true)) { console.error('Give --full or --since <git ref>'); process.exit(1); }
const withContent = !!opt('with-content', false);

// What the console edits. Keep in step with admin/config.js (contentPaths).
const CONTENT = [/^_data\/(home|about|settings|leadership|weekly_schedule|calendar)\.json$/, /^_(assemblies|fellowships|programmes|posts|people)\//, /^assets\/img\/uploads\//, /^site-version\.json$/];
const isContent = (p) => CONTENT.some((r) => r.test(p));
const skip = (p) => /^(_site|dist|\.jekyll-cache|\.git)\//.test(p) || p === 'site-version.json' || (!full && !withContent && isContent(p));

const TEXT = /\.(js|json|md|html|css|svg|txt|yml|yaml|xml|bat|command|sh|gitignore|LICENSE)$|^(CNAME|README|\.gitignore|Gemfile)$/i;
const modeOf = (p) => { try { return git('ls-files', '-s', '--', p).split(' ')[0] || '100644'; } catch (e) { return '100644'; } };
function entry(p, base) {
  const buf = fs.readFileSync(path.join(root, p));
  const text = TEXT.test(path.basename(p)) && !buf.includes(0);
  if (text && buf.includes(13)) console.warn('Warning: ' + p + ' has CRLF line endings; commit it with \\n only.');
  const e = text ? { content: buf.toString('utf8'), encoding: 'utf-8' } : { content: buf.toString('base64'), encoding: 'base64' };
  const m = modeOf(p); if (m === '100755') e.mode = m;
  if (base) e.base = base;
  return e;
}

if (git('status', '--porcelain').trim()) console.warn('Warning: uncommitted changes. Commit first so the tag matches the file.');

const files = {}; const del = [];
if (full) {
  git('ls-files', '-z').split('\0').filter(Boolean).filter((p) => !skip(p)).forEach((p) => { files[p] = entry(p); });
} else {
  git('diff', '--name-status', '--no-renames', since, 'HEAD', '--').trim().split('\n').filter(Boolean).forEach((line) => {
    const [st, p] = line.split('\t');
    if (skip(p)) return;
    if (st === 'D') { del.push(p); return; }
    let base; try { base = execFileSync('git', ['rev-parse', since + ':' + p], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { base = undefined; }
    files[p] = entry(p, base);
  });
}
const extraDel = opt('delete');
if (extraDel && extraDel !== true) extraDel.split(',').map((s) => s.trim()).filter(Boolean).forEach((p) => { if (!files[p] && del.indexOf(p) < 0) del.push(p); });

let requires = opt('requires');
if ((!requires || requires === true) && !full) { const m = String(since).match(/^v?(\d+\.\d+\.\d+)$/); requires = m ? m[1] : undefined; }
if (requires === true) requires = undefined;
if (!full && !requires) { console.error('Give --requires X.Y.Z (could not read it from --since).'); process.exit(1); }

let notes = opt('notes', '');
if (notes && notes !== true && fs.existsSync(notes)) notes = fs.readFileSync(notes, 'utf8');
const pkg = {
  format: 'gbm-update', version, full,
  title: opt('title', full ? 'The whole website' : 'Update ' + version),
  notes: notes === true ? '' : notes,
  created: new Date().toISOString(),
  requires: full ? undefined : requires,
  files, delete: del,
};
const out = opt('out', path.join(root, 'dist', 'gbm-' + version + '.gbm'));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(pkg));
console.log('Wrote ' + out + ': ' + Object.keys(files).length + ' files, ' + del.length + ' removals, ' + (fs.statSync(out).size / 1024 / 1024).toFixed(2) + ' MB' + (pkg.requires ? ', requires ' + pkg.requires : ''));
