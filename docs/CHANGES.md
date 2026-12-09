# Release 1.0.2 (December 2026)

- Navbar fits on 320 px phones (menu button no longer clipped).

# Release 1.0.1 (December 2026)

- Hymn of the day comes from hymns.gbmfamily.org/api/hymn-of-the-day.json (scheduled days first, then the published fallback rule), so both sites show the same hymn.

# Release 1.0.0 (December 2026)

- **Updates (Console → Updates)**: installs `.gbm` update files made by `tools/make-update.js`, as one commit, with New / Update / Remove / "You changed this since" / "Your content: kept" statuses, version checks and an install history in `site-version.json`. Works on an empty repository too (first install).
- **Console at /admin/**: edits the home page, About page, weekly programmes, programmes, assemblies, fellowships, national leadership, site settings and photos, and publishes each batch as one commit through the GitHub API. Key kept in the browser only (`gbmfamily.` prefix). See SETUP.md.
- **Content moved to `_data/*.json`**: `home.json`, `about.json`, `settings.json` (new), `leadership.json` and `weekly_schedule.json` (were `.yml`). Church contact and social links moved from `_config.yml` to `settings.json`.
- **Students Fellowship → gbmsf.org**: `external_url` on `_fellowships/students.md`; button on the fellowship card, in the page header, and a panel on the page.
- **Hymns of Grace**: "Hymns ↗" in the main menu, a "GBM Family" column in the footer, and a home page section with the hymn of the day and a hymn search, read live from hymns.gbmfamily.org/api (falls back to a plain link).
- **Design polish** on the same brand: translucent sticky menu with the red/blue/green line, deeper hero with scripture line and scroll cue, card-style pillars, softer cards with lift on hover, staggered reveal animations, a "More from Grace Bible Mission" section, full-width call-to-action bands, monogram headers for fellowships without a photo, a three-colour footer band.
- **Fixes**: detail page headers were drifting off the left margin and the "All fellowships" back link was dark-on-dark; the fellowships page had a Liquid error in its colour code; the STAR logo was cropped; the menu now folds into the hamburger below 1080 px so it never overlaps.
- **Deploy**: `.github/workflows/pages.yml` builds with Jekyll and deploys to Pages on every push. `robots.txt` keeps /admin/ out of search engines.
