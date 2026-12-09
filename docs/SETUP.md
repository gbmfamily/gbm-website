# gbmfamily.org: setup guide

This is the one-time setup for the updated church website and its console. It takes about 20 minutes. Nothing secret is stored in the repository: the console key lives only in the browser you paste it into.

| Part | Where |
|---|---|
| Repository | `github.com/gbmfamily/gbm-website` (public, branch `main`) |
| Website | https://gbmfamily.org |
| Console | https://gbmfamily.org/admin/ |
| Build | GitHub Actions, `.github/workflows/pages.yml`, on every push to `main` |
| Hymns | https://hymns.gbmfamily.org (its own repository and console) |
| Students Fellowship | https://gbmsf.org (its own repository and console) |

## 1. Put the new files in the repository

Use the local copy of `gbm-website` you already have (the folder with the `.git` folder in it).

1. Pull first so you have the latest: `git pull`.
2. **Delete these two old files** (they were replaced by JSON files, and Jekyll gets confused if both exist):
   - `_data/leadership.yml`
   - `_data/weekly_schedule.yml`
3. Copy everything from the new `gbm-website` folder over your local copy, replacing files when asked. That adds `admin/`, `docs/`, `.github/workflows/pages.yml`, `robots.txt`, the new `_data/*.json` files, and updates the layouts, pages and stylesheet.
4. Commit and push:
   ```
   git add -A
   git commit -m "Console, GBMSF and Hymns links, design polish"
   git push
   ```

No terminal? On github.com open the repository, delete the two `.yml` files (open each, then the bin icon), then **Add file → Upload files** and drag in the contents of the new folder. Hidden folders such as `.github` are often skipped when dragging; if `.github/workflows/pages.yml` is missing afterwards, create `.github/workflows/pages.yml` with **Add file → Create new file** and paste its contents.

## 2. Switch GitHub Pages to GitHub Actions

Repository **Settings → Pages → Build and deployment → Source = GitHub Actions**.

Then open the **Actions** tab. The "Deploy site to GitHub Pages" run should turn green in about 2 minutes. If the first run started before you changed the setting, press **Run workflow** on it.

The custom domain `gbmfamily.org` stays as it is under Settings → Pages. Keep **Enforce HTTPS** ticked.

## 3. Make the console key

1. Signed in as the account that owns the repository, go to https://github.com/settings/personal-access-tokens/new
2. **Token name:** GBM Console. **Expiration:** 1 year (or the longest offered). Put a reminder in your calendar.
3. **Resource owner:** `gbmfamily`.
4. **Repository access:** Only select repositories → `gbm-website`.
5. **Repository permissions:** Contents → **Read and write**. (Metadata: Read is added by itself.) Nothing else is needed.
6. **Generate token**, copy it, and keep a copy in your password manager.

If `gbmfamily` is an organisation, an owner must first allow fine-grained tokens: organisation **Settings → Personal access tokens → Settings**. Make one key per repository: this key should not also open the GBMSF or Hymns repositories.

## 4. Open the console

1. Go to https://gbmfamily.org/admin/ (wait for step 2's run to finish first).
2. Paste the key and press **Connect**. The key is saved in that browser only, under names starting `gbmfamily.` (the GBMSF console uses `gbmsf.`, so the two never mix on one computer).
3. Edit, then press **Publish**. Each publish is one commit; the site updates about 2 minutes later.

What the console edits:

| Menu | File(s) |
|---|---|
| Home page | `_data/home.json` |
| About & beliefs | `_data/about.json` |
| Weekly programmes | `_data/weekly_schedule.json` |
| Programmes | `_programmes/*.md` |
| Assemblies | `_assemblies/*.md` |
| Fellowships | `_fellowships/*.md` (a fellowship with `external_url` gets a button to its own site: Students → gbmsf.org) |
| National leadership | `_data/leadership.json` |
| Site settings | `_data/settings.json`: contact, social media, announcement bar, GBM family sites, Hymns box |
| Photos | uploads go to `assets/img/uploads/` (big photos are shrunk to 1600 px first) |

Good to know:

- Edits are kept in the browser until you publish. Uploaded photos are not, so publish before closing.
- When the console saves an assembly, fellowship or programme, it rewrites that file without the long comment blocks the old files had. The field guide is in `README.md` and in the console's help text.
- If someone else published the same item while you were editing, the console stops and tells you rather than overwriting their work.
- **Disconnect** removes the key from that browser. If a key leaks, delete it at https://github.com/settings/tokens and make a new one.
- Anyone who can use that browser profile can use the key, so only connect on computers you trust.

## 5. DNS

gbmfamily.org already points at GitHub Pages, so nothing changes for the main site. For reference, the records are:

| Type | Name | Value |
|---|---|---|
| A | `@` | 185.199.108.153 |
| A | `@` | 185.199.109.153 |
| A | `@` | 185.199.110.153 |
| A | `@` | 185.199.111.153 |
| CNAME | `www` | `gbmfamily.github.io` |

For the hymnal, add **CNAME `hymns` → `gbmfamily.github.io`** and set `hymns.gbmfamily.org` as the custom domain in the hymns repository's Pages settings. Until that site is live, the home page shows a plain "Open the Hymnal" link instead of the hymn of the day; it switches on by itself once `https://hymns.gbmfamily.org/api/index.json` answers.

If DNS is on Cloudflare, keep these records **DNS only** (grey cloud).

## 6. After launch

- Check https://gbmfamily.org/ on a phone: menu, Hymns link, hymn of the day, the Students Fellowship button to gbmsf.org.
- Submit `https://gbmfamily.org/sitemap.xml` in Google Search Console. `/admin/` is kept out of search engines (`robots.txt` and a `noindex` tag).
