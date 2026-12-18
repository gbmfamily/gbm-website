#!/usr/bin/env node
/*
 * Connects people with the places they serve, before Jekyll runs
 * (see .github/workflows/pages.yml). Reads _people/, _assemblies/,
 * _fellowships/ and _data/leadership.json and writes
 *
 *   _data/people_build.json   who leads each assembly and fellowship now, past
 *                             leaders, other pastors in each assembly, each person's
 *                             current positions and timeline, and the People directory
 *
 * The rules live in assets/js/people-core.js (the console uses the same file).
 * This is build output: .gitignore keeps it out of the repository.
 * Run it locally with:  node tools/build-people.js   (then jekyll serve)
 * It never stops the site from building: problems are printed as warnings.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const jsyaml = require(path.join(root, 'admin/lib/js-yaml.min.js'));
const People = require(path.join(root, 'assets/js/people-core.js'));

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

let leadership = [];
try { leadership = JSON.parse(read('_data/leadership.json')); } catch (e) { warn('_data/leadership.json could not be read: ' + e.message); }

const model = People.build({
  people: collection('_people'),
  assemblies: collection('_assemblies'),
  fellowships: collection('_fellowships'),
  leadership: Array.isArray(leadership) ? leadership : []
});
model.warnings.forEach(warn);
delete model.match;
model.ok = true;

fs.writeFileSync(path.join(root, '_data/people_build.json'), JSON.stringify(model, null, 1) + '\n');
console.log('People: ' + model.count + ' people, ' + model.national.length + ' national leaders, ' +
  Object.keys(model.assemblies).filter((s) => model.assemblies[s].pastor).length + ' assemblies with a pastor.');
