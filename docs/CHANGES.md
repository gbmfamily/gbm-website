# Release 1.2.1 (December 2026)

- **Content**: national leadership. The three Assistant General Overseers with their full titles: Pastor Femi Odetunde (Missions), Pastor Femi Olunlade (Planning), Pastor Adebayo O. Obasa (Admin) & General Secretary (`_data/leadership.json`, shipped with `--with-content`).
- About page leadership cards: centred row, initials from the name without "Pastor" (FO, not P), long titles centred.

# Release 1.2.0 (December 2026)

- **Featured programmes follow the date**: the home page "Upcoming Programmes" and the Programmes page highlights are worked out in the visitor's browser from `/calendar/events.json`. Past programmes drop off by themselves; ticked ones come first, then the next programmes on the calendar fill up to three (home). A programme with several dates shows its next one. Build-time fallback in Liquid when the script cannot run.
- **Major featured programme** (`major: true`, console switch): a large spotlight card with a countdown near the top of the home page (up to 2) and the Programmes page (up to 3) while it is still to come.
- `calendar-core.js`: `featured`, `major` in normalised programmes; `nextDate`, `upcomingProgrammes`.

# Release 1.1.2 (December 2026)

- Programme pages on phones: body and side cards keep their side margins (the old `.programme-body { padding: 64px 0 }` removed them) and the large empty gap under the header is gone. On desktop the content now lines up with the header.
- Calendar on small phones: the month name no longer wraps.

# Release 1.1.1 (December 2026)

- Calendar: "National" capitalised in the subscribe box heading and the assembly chooser.

# Release 1.1.0 (December 2026)

- **Church calendar** at /calendar/ (menu, footer, Programmes page, home "Coming up", each assembly page): month and list views, colour by kind, search, "next up", a details window with where each assembly meets, Google / .ics links per programme.
- **Subscribable feeds** (iCalendar, `webcal://`): national `/calendar/gbm.ics`, one per assembly `/calendar/<assembly>.ics` (national programmes with that assembly's venue, plus its own), and one per programme. Made at build time by `tools/build-calendar.js` (new step in `.github/workflows/pages.yml`); shared logic in `assets/js/calendar-core.js`, also used by the console.
- **Programme fields**: `when` (dates, optional times), `theme`, `scripture`, `category`, `audience` (open to), `status`, `scope` (national / open / assemblies + `assemblies`), `held_at` (one_place / by_group / each_assembly), `location` (assembly, saved place or text), `groups`. Old `dates` / `venue` text still read.
- **Calendar settings** (`_data/calendar.json`, new console page): intro, notice, saved locations, saved groups of assemblies. Added to the content paths.
- **Console**: date and time pickers, venue picker (assemblies, saved locations or typed), assembly tick-lists with saved groups, fields that appear only when they apply, a live "How it shows on the calendar" table per programme; programmes listed newest first.
- **Programmes page** lists programmes by year with dates, venue and who they are for; programme pages show theme, all dates, where (one place, groups or each assembly) and "add to calendar".
- **Content**: the 30 programmes of the tentative 2027 programme (no resource persons).
- Menu folds into the hamburger below 1180 px to fit the Calendar link.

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
