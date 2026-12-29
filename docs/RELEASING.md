# Making releases (developer notes)

The owner installs releases from Console → Updates. Never push to the church repository.

## The source of truth
- `gbm-website-source.zip` in the project's shared files holds this repository **with its git history and tags**. Refresh it after every release. Tags that only exist in a temporary machine are lost with it.
- Next release: unzip the source zip, check `git tag` shows the latest version, make and test the change, commit.

## Making an update
```
node tools/make-update.js --since v1.0.0 --version 1.0.1 --title "Short title the owner understands" --notes notes.md
git tag v1.0.1
```
- `--requires` defaults to the `--since` tag's version. Versions go in order: patch for fixes, minor for features.
- Code updates leave out the owner's content by default (`_data/{home,about,settings,leadership,weekly_schedule,calendar}.json`, `_assemblies/`, `_fellowships/`, `_programmes/`, `_people/`, `_posts/`, `assets/img/uploads/`). Add `--with-content` only for a real content change, after asking the owner for **Download a copy of the content** and building on it. Keep the list in step with `contentPaths` in `admin/config.js`.
- A full install (first install or repair): `node tools/make-update.js --full --version X.Y.Z --out dist/gbm-website-install-X.Y.Z.gbm`. Add `--delete a,b` for retired files.
- Write notes in plain words for the owner: what changed and anything to do after installing.

## Rules learnt the hard way
- **Never name a folder `vendor/`**: `.gitignore` drops it and the file silently never reaches GitHub (this broke the console once). Third-party scripts live in `admin/lib/`.
- Text files must be UTF-8 with `\n` line endings: the console compares exact git blob hashes.
- If a change alters the shape of content files, convert old shapes in code (in the templates and when the console loads), and test load → edit → publish → reload for every field.
- Keep big images out of code updates.
- The format string is `gbm-update` and the extension `.gbm`; the console's storage keys start with `gbmfamily.`. Do not reuse GBMSF's.

## Search engines and link previews
- `_includes/seo.html` writes every page's title, description, canonical address, link preview and structured data from the content itself (jekyll-seo-tag is no longer used). To override one page, add `seo_title` or `description` to its front matter.
- `sitemap.xml` is our own file. Its dates come from `tools/build-seo.js`, which reads the git history in the Pages workflow (`fetch-depth: 0`), so a date moves only when that content changes.
- `assets/img/share.jpg` is the picture shown when a page without its own banner is shared.
