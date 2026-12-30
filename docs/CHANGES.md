# Release 1.10.0 (December 2026)

- Our Pastors (releases 1.3.2 and 1.3.3 below, made earlier but not installed) is now live, fitted to the shared menu (`_data/menu.json`), search titles, breadcrumbs and sitemap dates. `/people/` redirects to `/pastors/`.

# Release 1.9.0 (December 2026)

- **One place for the main menu**: `_data/menu.json`. `_includes/menu-rows.html` reads it for the menu, the footer's Explore list and `/api/site.json` (new fields `menu` and `visit`, addresses in full, hidden links left out). Hymns of Grace and Daily Grace (1.7.0) draw their menu from there and check for changes twice an hour (`church-watch.yml` in their repositories).
- The `.gm-*` CSS and menu code are still separate copies in the three repositories: change the look in all three.
- Footer: Pastors & Leaders now comes second, as in the menu.

# Release 1.8.0 (December 2026)

- **One place for contact details and social links**: `/api/site.json` (`api/site.json`) publishes the church's address, email, phone, year founded and social links from `_data/settings.json`. Hymns of Grace and Daily Grace read it at every build (theirs run nightly). Fields may be added, never renamed or removed.
- The Watch button uses `social.youtube`; the second YouTube field (`church.youtube`) is gone.
- Structured data gains `telephone` once a phone number is set.
- **Content** (`--with-content`): Instagram is @gbm__global (`_data/settings.json`).

# Release 1.7.0 (December 2026)

- **Blog** at `/blog/` (`pages/blog.md`, `_layouts/post.html`, `_includes/post-card.html`): cover, topic, reading time, author from People, scripture quotes, helpful links, share buttons, "Read next". Titles, previews, Article data, sitemap and feed come with each post. Everything stays hidden until the first post is published.
- **Console → Blog**: write, format, preview (phone / computer), save as draft, publish, take off the website. The top button says "Save draft" when only drafts have changed. `marked` 15.0.12 (MIT) added in `admin/lib/` for the preview; the console may now show its own pages in a frame (`frame-src 'self'`).
- `future: true` in `_config.yml`: post dates are labels, so a post published just after midnight in Nigeria is not held back.
- **Content**: the placeholder welcome post is removed; two drafts added.

# Release 1.6.0 (December 2026)

- **Main menu**: three groups (Our Church, Programmes, Resources) and Visit Us; one two-column panel on phones (860px and under). Links are in `_includes/navbar.html`; the `.gm-*` CSS and the menu code at the end of `assets/js/main.js` are the same on the hymns and Daily Grace sites, so change them in all three. `family_sites` with `show_in_nav` go under Resources, and so does Blog once a post is published and /blog/ exists.
- `main.css` and `main.js` addresses carry the build time, so a new page never meets an old saved stylesheet.

# Release 1.4.1 (December 2026)

- Calendar date badges (list, month agenda, "next programmes" on assembly pages): a programme that ends in another month or year shows both dates ("30 Aug –" over "1 Sep"). The end date was left out before (`dateBlock` in `assets/js/calendar.js`).

# Release 1.4.0 (December 2026)

- **Today's devotion** on the home page (`_includes/daily-grace-section.html`, `assets/js/daily-grace.js`), read in the visitor's browser from dailygrace.gbmfamily.org/api by Nigerian date: title in both languages, passage, key verse, and that week's Sunday School lesson. A day with no devotion shows the next one coming; if the site cannot be reached, a plain link stays.
- Settings: `daily_grace` (`show_on_home`, `site_url`, `api_url`) with a console group, and Daily Grace added to `family_sites` (main menu, footer, home page).
- Main menu: tighter spacing so nine links stay on one line.

# Release 1.3.3 (December 2026)

- Our Pastors: late pastors move from the A–Z list to their own "Of Blessed Memory" section at the end (retired pastors stay in A–Z). Their cards there drop the redundant status label (`hide_status` on `person-card.html`).

# Release 1.3.2 (December 2026)

- The public directory is now **Our Pastors** at `/pastors/` (`pages/pastors.md`): pastors only, "Senior Leadership" (National leadership order) then "Pastors" A–Z by name, retired and late included with their label. Non-pastors keep their own pages but are not listed. `people-core.js` `directory` has these two groups. `/people/` is a redirect page (`pages/people.html`). Menu, footer, About button and person pages say "Our Pastors".

# Release 1.3.1 (December 2026)

- One portrait card for people everywhere (`_includes/person-card.html`, `.pcard` / `.pgrid` / `.pcard-wide` at the end of main.css): 4:5 photo with the brand line, monogram-in-a-ring placeholder, role / name / meta / status. Used by the directory, About (below the General Overseer), fellowship leaders and assembly pastors (wide card for the assembly pastor). Two per row on phones. Past leaders keep the compact list, restyled to match.

# Release 1.3.0 (December 2026)

- **People** (`_people/<slug>.md`, pages at `/people/<slug>/`, directory at `/people/`): name, `honorific`, `pastor`, `status` (active / retired / late), `photo`, `summary` + body profile, `assembly` (worships at), `ordained` / `retired` / `born` / `died` years, `phone`, `email`, `links`, `roles` (`title`, `at`: `assembly:<slug>` / `fellowship:<slug>` / `national` / text, `from`, `to`, `current`, `note`) and `milestones` (`year`, `text`). The honorific is not called `title` because Jekyll uses `page.title`.
- **Rule**: who leads a place now is set on the place (`pastor: { person, since }` on assemblies, `leadership: [{ person, role, since, phone }]` on fellowships, `[{ person, title, since, bio }]` in `_data/leadership.json`); other current duties and all past positions are set on the person. Typed `name` entries still work and are matched to a person by name (honorifics and middle initials ignored; a lone surname if unique).
- **`assets/js/people-core.js`** (shared by the console and `tools/build-people.js`) builds current positions, timelines, other pastors / leaders / past leaders per assembly, past leaders per fellowship, national leadership and the directory groups. **`tools/build-people.js`** writes `_data/people_build.json` (gitignored) in a new workflow step; templates fall back to the person's own file or the typed name when it is missing.
- **Templates**: `_layouts/person.html`, `pages/people.md`, `_includes/person-avatar.html`, `_includes/person-row.html`; assembly, fellowship, About and Assemblies pages read people. `<title>` and description of person pages come from the person. Menu (phones) and footer link to Pastors & Leaders.
- **Console**: People collection with search and "Worth checking" warnings, an "On the website" panel per person, field types `person` (pick or add, legacy-name linking, handover to past positions), `place`, `assembly`, `year`; "People in this assembly" and fellowship "Past leaders" panels; deleting a person takes them off every place.
- **Content** (`--with-content`): nine people from the existing leadership, Oke-Oniti pastor and fellowship leaders; those places now point to them. `_people/` added to the content paths (`admin/config.js`, `tools/make-update.js`).
- Leader photos on the About page fill their card (an older rule made them 56px).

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
