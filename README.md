# Grace Bible Mission Website

A Jekyll-powered website for Grace Bible Mission National — hosted on GitHub Pages at [gbmfamily.org](https://gbmfamily.org).

> **Motto:** Preach · Teach · Disciple

---

> **New (December 2026): the GBM Console.** Most content can now be edited without touching files, at **https://gbmfamily.org/admin/**. It saves straight to this repository and the site rebuilds itself. First-time setup (repository, GitHub Pages, the console key, DNS) is in **[docs/SETUP.md](docs/SETUP.md)**. Improvements arrive as `.gbm` update files installed from **Console → Updates** ([docs/UPDATES.md](docs/UPDATES.md)); developers see [docs/RELEASING.md](docs/RELEASING.md). The file-by-file instructions below still work for anyone who prefers editing files directly.
>
> What moved: the weekly schedule, national leadership, home page words, About page words and site settings (contact, social media, announcement bar, links to Hymns of Grace and GBMSF) are now **JSON files in `_data/`**: `weekly_schedule.json`, `leadership.json`, `home.json`, `about.json`, `settings.json`. They hold the same fields as before.

---

## Table of Contents

1. [How the site works](#how-the-site-works)
2. [How to deploy to GitHub Pages](#how-to-deploy-to-github-pages)
3. [Running locally on your computer](#running-locally-on-your-computer)
4. [How to add a new Assembly](#how-to-add-a-new-assembly)
5. [How to add a new Fellowship](#how-to-add-a-new-fellowship)
6. [How to add a Special Programme or Event](#how-to-add-a-special-programme-or-event)
7. [How to update the Weekly Schedule](#how-to-update-the-weekly-schedule)
8. [How to update National Leadership](#how-to-update-national-leadership)
9. [How to add or update Social Media links](#how-to-add-or-update-social-media-links)
10. [How to add images](#how-to-add-images)
11. [How to get a Google Maps embed](#how-to-get-a-google-maps-embed)
12. [How to update site-wide settings](#how-to-update-site-wide-settings)
13. [Site structure](#site-structure)
14. [Field reference — all available fields](#field-reference)

---

## How the site works

This site is built with **Jekyll** — a tool that converts simple text files into a full website. You do NOT need to know HTML or CSS. Everything you'll ever need to edit is a simple text file.

**The golden rule:** every piece of content lives in its own file. To add a new assembly, create one file. To add a programme, create one file. The website reads those files and builds itself automatically.

Every time you push (save) a change to GitHub, the site rebuilds and goes live within a few minutes. No server to manage, no FTP, no hosting dashboard.

---

## How to deploy to GitHub Pages

This site deploys with **GitHub Actions** (`.github/workflows/pages.yml`).

**One-time setup:**
1. Push this repository to GitHub
2. Go to your repo → **Settings → Pages → Build and deployment → Source**
3. Set source to **"GitHub Actions"**

GitHub builds and deploys the site every time something is pushed to `main`, including every Publish from the console. Full steps are in [docs/SETUP.md](docs/SETUP.md). The site will be live at `gbmfamily.org` once DNS is pointing to GitHub Pages.

---

## Running locally on your computer

To preview the site before pushing to GitHub:

> **Requirement:** Ruby 3.3.x (NOT 4.0 — the `jekyll-sitemap` gem is not yet compatible with Ruby 4.0 on Windows). Download from [rubyinstaller.org](https://rubyinstaller.org/downloads/) — choose **Ruby+Devkit 3.3.x (x64)**.

1. Open a terminal in the site folder
2. Run `bundle install` (first time only)
3. Run `node tools/build-calendar.js` and `node tools/build-people.js` (make the calendar and people files), then `bundle exec jekyll serve`
4. Open your browser at `http://localhost:4000`

The site will auto-reload when you save changes.

---

## How to add a new Assembly

1. Go to the `_assemblies/` folder
2. Copy `ayekale.md` and rename it — use lowercase letters and hyphens only (e.g. `oke-baale.md`)
3. Edit the fields inside the file
4. Save and push — the assembly appears automatically on the Assemblies page and the homepage preview

### Full example assembly file

```yaml
---
name: GBM Oke Baale Assembly
address: 5, Oke Baale Road, Osogbo, Osun State

service_times:
  - "Sunday School — 9:00 AM"
  - "Sunday Service — 10:00 AM"

pastor:
  person: john-oladele     # the file _people/john-oladele.md (see "Pastors & leaders")
  since: 2019              # optional

# Banner image at the top of the assembly page (optional)
# Upload to assets/img/assemblies/ — recommended size: 1400 × 500px
# banner: /assets/img/assemblies/oke-baale.jpg

# Social media for this assembly (optional — remove lines that don't apply)
# social:
#   facebook: "https://facebook.com/GBMOkeBaale"
#   instagram: ""
#   whatsapp: ""
#   youtube: ""

# Google Maps embed (see section below for how to get this)
# map_embed: '<iframe src="..." ...></iframe>'

# Assembly-specific upcoming events (optional)
# events:
#   - name: Special Revival
#     date: Sept 14, 2026
#     time: 5:00 PM
#     description: A night of prayer and the Word.
---

A short description of this assembly — who they serve and the community they are in.
```

### Assembly fields at a glance

| Field | Required? | Notes |
|---|---|---|
| `name` | YES | Full name shown as the page heading |
| `address` | YES | Full physical address |
| `service_times` | YES | List — add as many lines as needed |
| `pastor.person` | No | The assembly pastor, chosen from People (`_people/<slug>.md`). Their photo, phone and profile come from there. Without it the Pastors & Leaders section shows only other pastors and past leaders, or is hidden |
| `pastor.since` | No | Year they became pastor here |
| `pastor.name` / `photo` / `phone` | Older pages | A typed name still shows, and links to a person with the same name |
| `banner` | No | Hero image at top of page. Without it, the default dark blue header shows |
| `social` | No | Per-assembly social links (see Social Media section) |
| `map_embed` | No | Google Maps iframe — the map section only appears when this is filled |
| `events` | No | Assembly-specific events list |
| `headquarters: true` | Special | Only for GBM Oke-Oniti — adds the Headquarters badge |

---

## How to add a new Fellowship

1. Go to the `_fellowships/` folder
2. Copy `star.md` and rename it
3. Edit the fields
4. Save and push — it appears automatically on the Fellowships page

### Example fellowship file

```yaml
---
name: Youth Fellowship
tagline: Young people growing in Christ together.
schedule: Every 2nd and 4th Sunday of the month
time: "3:30 PM"
note: Confirm dates via weekly announcements.

# Banner image for this fellowship (optional)
# banner: /assets/img/fellowships/youth.jpg

# Social media (optional)
# social:
#   facebook: ""
#   instagram: ""
#   whatsapp: ""

leadership:
  - person: samuel-ojo     # the file _people/samuel-ojo.md
    role: Coordinator
    since: 2024            # optional
---

A description of what this fellowship is about and who it is for.
```

### Fellowship fields at a glance

| Field | Required? | Notes |
|---|---|---|
| `name` | YES | Full name of the fellowship |
| `tagline` | No | One-line summary shown on the listing card |
| `schedule` | No | When they meet e.g. "Every 4th Sunday" |
| `time` | No | Meeting time |
| `note` | No | A small note shown in the info bar (e.g. "confirm via announcements") |
| `banner` | No | Image shown in the hero and on the listing card |
| `social` | No | Per-fellowship social links |
| `leadership` | No | Leaders chosen from People: `person`, `role`, `since`, and an optional `phone` for this fellowship. Older entries with a typed `name` still work |

---

## How to add a Special Programme or Event

Easiest: console → **Programmes** → **+ Add programme**. The console shows, at the bottom of each programme, where every assembly meets for it, worked out exactly as the website does.

Every programme is on the **church calendar** at `/calendar/` and in the calendars people subscribe to:

- `/calendar/gbm.ics`: the national calendar (national and open-to-all programmes)
- `/calendar/<assembly>.ics`: one per assembly, e.g. `/calendar/ilesa.ics`: every national programme with the place *that* assembly meets, plus that assembly's own programmes
- `/calendar/programmes/<programme>.ics`: every date of one programme

These files, `/calendar/events.json` and `_data/calendar_build.json` are **made when the site builds** by `tools/build-calendar.js` (a step in `.github/workflows/pages.yml`), so they are not in the repository. To preview locally, run `node tools/build-calendar.js` before `bundle exec jekyll serve`. Never keep your own files in a `calendar/` folder: it is rebuilt each time.

### Full example programme file

```yaml
---
title: "Revival Night 2027"
theme: "Fire on the Altar"
scripture: "Leviticus 6:13"
category: "conference"      # prayer, conference, retreat, service, celebration, camp, outreach, other (colour on the calendar)
audience: "Everyone"        # who it is open to: Youths, Women, Teenagers and children…
status: "confirmed"         # or tentative, postponed, cancelled
scope: "national"           # national | open (open to all, no assembly arrangements) | assemblies (only some)
# assemblies: ["ilesa", "bethel"]   # with scope: assemblies
held_at: "by_group"         # one_place | by_group | each_assembly (each assembly runs its own)
location: "assembly:oke-oniti"      # one_place: the venue. by_group: venue of assemblies in no group
                                    # "assembly:<slug>", "place:<id from Calendar settings>", or any text
groups:                     # with held_at: by_group
  - group: "osogbo"         # a saved group (Calendar settings), and/or…
    location: "assembly:oke-oniti"
  - name: "Ilesa & Oke Ila"
    assemblies: ["ilesa", "bethel", "oke-ila"]   # …assemblies ticked one by one
    location: "Ilesa Town Hall"
venue_address: "Ilesa"      # only for a venue typed as text
when:                       # one line per date range; repeat for programmes held several times
  - start: "2027-03-05"
    end: "2027-03-07"
    start_time: "17:00"     # optional: without times it is an all-day event
    end_time: "21:00"
    note: ""                # optional
time: "Starts 5:00 PM daily"   # shown as text on the page

banner: /assets/img/revival-2027.jpeg
featured: true    # "Upcoming Programmes" on the home page while it is still to come
major: true       # large spotlight on the home and Programmes pages while it is still to come
dress_code: "Smart casual — white on Sunday"
register_link: https://forms.gle/your-form-link
contact:
  name: Pastor John Doe
  role: Programme Coordinator
  phone: "08012345678"
---

Write a description of the programme here.
```

Older programmes that only have `dates` ("August 12–16, 2026") and `venue` text still work: the calendar reads the dates from the text.

### Calendar settings (`_data/calendar.json`)

Console → **Calendar settings**: the words at the top of the calendar page, a yellow notice, **saved locations** (camps, halls: `id`, `name`, `address`, `map_link`) and **saved groups of assemblies** (`id`, `name`, `assemblies`). A location or group keeps its `id` when renamed, so programmes that use it still find it.

Featured and major programmes leave the home page **by themselves** once their last date has passed (the check runs in the visitor's browser, so no rebuild is needed). When fewer than three featured programmes are coming up, the next programmes on the calendar fill the places.

---

## How to update the Weekly Schedule

Easiest: console → **Weekly programmes**. Or open `_data/weekly_schedule.json` and edit or add items:

```json
[
  {
    "day": "Sunday",
    "programmes": [
      { "name": "Sunday School", "time": "9:00 AM" },
      { "name": "Sunday Service", "time": "10:00 AM" }
    ]
  }
]
```

The schedule appears on both the Homepage and the About page automatically.

---

## How to update National Leadership

Easiest: console → **National leadership**. Or open `_data/leadership.json`.

- The **first entry** is the General Overseer — displayed as a large featured card
- All other entries appear in the grid below; every card links to the person's page
- `bio` only shows on the General Overseer's card; without it, their short profile from People is used

```json
[
  { "person": "kayode-ajayi", "title": "General Overseer" },
  { "person": "kayode-olarinre", "title": "Deputy General Overseer", "since": 2015 }
]
```

Photos belong to the person: console → **People** → their page → Photo.

---

## Pastors & leaders (People)

Every pastor, leader and officer has a file in `_people/` and a page at `/people/<slug>/`. Console → **People**. **/pastors/** (Our Pastors) lists only the pastors (`pastor: true`): senior leadership in the order of National leadership, then every other pastor A–Z (retired and late included), with a search box. Leaders who are not pastors keep their own pages, linked from where they serve. `/people/` redirects to `/pastors/`.

The rule: **who leads a place now is chosen on the place** (assembly pastor on the assembly, leaders on the fellowship, National leadership), and **everything else is set on the person**: other current duties, every past position, where they worship, ordination, status.

```yaml
---
name: Kayode Olarinre
honorific: Pastor          # shown before the name: Pastor, Deacon, Deaconess, Bro., Sis. …
pastor: true
status: active             # active | retired | late
photo: /assets/img/dgo.jpg
summary: Two or three sentences.
assembly: oke-oniti        # where they worship now
ordained: 1995             # year, shown in the timeline
retired:                   # year (status: retired)
born:                      # years, shown for status: late
died:
phone: ""
email: ""
links:
  - url: https://facebook.com/…
    label: Facebook          # optional
roles:                     # other duties now (current: true) and every past position
  - title: Assembly Pastor
    at: assembly:ilesa       # assembly:<slug> | fellowship:<slug> | national | any text
    from: 2005
    to: 2012
  - title: National Youth Coordinator
    at: national
    from: 2019
    current: true
milestones:                # other moments in the timeline
  - year: 1990
    text: Gave his life to Christ
---
Full profile (optional).
```

- Assembly pages show the assembly pastor, other pastors who worship there (with their duties), other leaders from that assembly, and past leaders (from people's past `roles`).
- Fellowship pages link their leaders and list past leaders; the About page links every national leader.
- Late people leave every current position on the site and are shown "of blessed memory".
- `tools/build-people.js` connects all this into `_data/people_build.json` when the site builds (a step in `.github/workflows/pages.yml`); the rules are in `assets/js/people-core.js`, which the console also uses. To preview locally, run `node tools/build-people.js` before `bundle exec jekyll serve`.

---

## How to add or update Social Media links

Social links work at **three levels**:

### 1. Site-wide (footer — appears on every page)
Console → **Site settings → Social media**, or edit the `social` block in `_data/settings.json` (leave a value as `""` to hide it).

### 2. Per-assembly
Add to the assembly's `.md` file:

```yaml
social:
  facebook: "https://facebook.com/GBMAyekale"
  instagram: ""
  whatsapp: "https://wa.me/grouplink"
```

### 3. Per-fellowship or per-programme
Same format — add a `social:` block to the fellowship or programme file.

**Rules:**
- Leave a platform blank (`""`) or remove its line to hide it
- All platforms supported: `facebook`, `instagram`, `youtube`, `twitter`, `tiktok`, `whatsapp`

---

## How to add images

1. Upload your image to the appropriate subfolder of `assets/img/`:
   - General/church photos → `assets/img/`
   - Assembly hero banners → `assets/img/assemblies/` *(create this folder)*
   - Fellowship banners → `assets/img/fellowships/` *(create this folder)*
   - Pastor/leader photos → `assets/img/pastors/` *(create this folder)*
   - Programme banners → `assets/img/` (root is fine for these)

2. Reference the image in the file like: `/assets/img/your-image.jpg`

**Image naming rules:**
- Lowercase letters only
- Use hyphens instead of spaces
- Keep names short and meaningful: `pastor-olarinre.jpg` not `IMG_20261204_153022.jpg`

**Recommended sizes:**
| Use | Size |
|---|---|
| Assembly / fellowship / programme hero banner | 1400 × 500px |
| Homepage hero | 1600 × 900px |
| Pastor / leader portrait | 400 × 400px (square) |
| Programme banner card | 1200 × 600px |

---

## How to get a Google Maps embed

1. Go to [maps.google.com](https://maps.google.com) and search for the location (or drop a pin on the exact spot)
2. Click the **Share** button
3. Click the **Embed a map** tab
4. Copy the full `<iframe>` code
5. Paste it into the assembly or programme file as the `map_embed` value — the entire iframe must be on **one line**, wrapped in **single quotes**:

```yaml
map_embed: '<iframe src="https://www.google.com/maps/embed?pb=..." width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>'
```

The map section only appears on the page when `map_embed` is filled in.

---

## How to update site-wide settings

`_config.yml` keeps the build settings: `title`, `tagline`, `description` and `url`. Everything else is in `_data/settings.json` (console → **Site settings**):

| Setting | What it controls |
|---|---|
| `church.email`, `church.phone` | Contact shown in footer and on About |
| `church.address` | HQ address shown in footer |
| `church.founded` | Year founded (shown in footer) |
| `social.*` | Site-wide social media links (`social.youtube` is also the Watch button) |
| `announcement.*` | Optional red bar above the menu on every page |
| `family_sites` | Hymns of Grace, GBMSF and any other GBM site: home page cards, footer, and the menu when `show_in_nav` is true |
| `hymns.*` | The hymn of the day and hymn search box on the home page |

The `church` and `social` blocks are also published at `/api/site.json` (`api/site.json`), with the main menu. The Hymns of Grace and Daily Grace sites look at it twice an hour and rebuild when it changes, so contact details, social links and the menu are changed only here. Only add fields to that file; never rename or remove one.

### Main menu: `_data/menu.json`

The ONE place for the menu of all three sites (and the page lists in the church and hymns footers).

- Each group has a `label` and its `links`, shown in the order written. A link has a `label` and a `url` (this site's pages start with `/`), and may have a `footer` label for the footers.
- `{ "family_sites": true }` stands for the GBM sites ticked "Also show in the main menu" in Console → Site settings.
- `"only_with_posts": true` hides a link until the blog has a published post.
- Do not put `%%`, `||` or `~~` in a label.

---

## Site structure

```
gbm-website/
│
├── _assemblies/            ← One .md file per assembly
│   ├── oke-oniti.md        ← HQ (headquarters: true)
│   ├── ayekale.md
│   ├── agunbelewo.md
│   └── ...                 ← Add new assemblies here
│
├── _fellowships/           ← One .md file per fellowship
│   ├── teenagers.md
│   ├── students.md
│   └── ...                 ← Add new fellowships here
│
├── _programmes/            ← One .md file per special programme
│   ├── liberty-2026.md
│   ├── masterlife-2026.md
│   └── ...                 ← Add new programmes here
│
├── _people/                ← One .md file per pastor, leader or officer (/people/<slug>/)
│
├── _posts/                 ← Blog posts (Console → Blog). `published: false` = draft
│
├── _data/
│   ├── settings.json       ← Contact, social, announcement, family sites, hymns box
│   ├── home.json           ← Home page words
│   ├── about.json          ← About page words
│   ├── leadership.json     ← National leadership team
│   └── weekly_schedule.json← Regular weekly programme schedule
│
├── _layouts/               ← Page templates — DO NOT EDIT
│   ├── default.html        ← Master shell (navbar, footer)
│   ├── home.html           ← Homepage
│   ├── page.html           ← Generic page (About etc.)
│   ├── assembly.html       ← Individual assembly page
│   ├── fellowship.html     ← Individual fellowship page
│   └── programme.html      ← Individual programme page
│
├── _includes/              ← Reusable HTML snippets — DO NOT EDIT
│   ├── navbar.html         ← Draws the menu in _data/menu.json
│   ├── menu-rows.html      ← Reads _data/menu.json for the menu, footer and api/site.json
│   ├── footer.html
│   └── social-links.html   ← Social media pills (used everywhere)
│
├── assets/
│   ├── css/main.css        ← All styles — DO NOT EDIT
│   ├── js/main.js          ← Mobile nav and animations — DO NOT EDIT
│   └── img/                ← All images go here
│       ├── logo.jpeg
│       ├── general-overseer.jpg
│       ├── dgo.jpg
│       ├── assemblies/     ← Assembly banner images (create as needed)
│       ├── fellowships/    ← Fellowship banner images (create as needed)
│       └── pastors/        ← Pastor portrait photos (create as needed)
│
├── pages/
│   ├── about.md            ← About page content (vision, mission, history)
│   ├── assemblies.md       ← Assemblies listing (auto-populated)
│   ├── fellowships.md      ← Fellowships listing (auto-populated)
│   └── programmes.md       ← Programmes listing (auto-populated)
│
├── index.md                ← Homepage content
├── _config.yml             ← Site-wide settings — safe to edit
├── Gemfile                 ← Ruby gem dependencies — DO NOT EDIT
└── README.md               ← This file
```

---

## Current assemblies

| File | Assembly | Map? |
|---|---|---|
| `oke-oniti.md` | GBM Oke-Oniti (HQ) | ✅ |
| `ayekale.md` | GBM Ayekale | ✅ |
| `agunbelewo.md` | GBM Agunbelewo | ✅ |
| `ogo-oluwa.md` | GBM Ogo Oluwa | ✅ |
| `oke-ila.md` | GBM Oke Ila | ✅ |
| `iludun.md` | GBM Iludun | ✅ |
| `olude.md` | GBM Olude | ✅ |
| `ilesa.md` | GBM Ilesa | ✅ |
| `owode-ede.md` | GBM Owode Ede | ✅ |
| `ibadan.md` | GBM Ibadan | ❌ Pending |
| `oba.md` | GBM Oba | ❌ Pending |
| `ilupeju.md` | GBM Ilupeju | ❌ Pending |
| `solution.md` | GBM Solution | ❌ Pending |
| `bethel.md` | GBM Bethel | ❌ Pending |

---

## Current fellowships

| File | Fellowship | Banner? |
|---|---|---|
| `teenagers.md` | Teenagers Fellowship | ✅ |
| `students.md` | Students Fellowship | ✅ |
| `men-of-vision.md` | Men of Vision | ✅ |
| `star.md` | STAR Fellowship | ✅ |
| `house-fellowship.md` | House Fellowship | ✅ |
| `women-of-grace.md` | Women of Grace | ❌ Pending photo |
| `aquila-priscilla.md` | Aquila & Priscilla | ❌ Pending photo |
| `bride-of-the-lord.md` | Bride of the Lord | ❌ Pending photo |

---

## Things still to complete

- [ ] Add photos for the AGOs (console → People)
- [ ] Add Google Maps embeds for: Ibadan, Oba, Ilupeju, Solution, Bethel assemblies
- [ ] Add banner images for: Women of Grace, Aquila & Priscilla, Bride of the Lord fellowships
- [ ] Add the assembly pastors in People and choose them on each assembly
- [ ] Add assembly-level social media links where available
- [ ] Upload banner photos for each assembly page
- [ ] Set up site-wide social media (Facebook, Instagram) in `_data/settings.json` or the console

---

## Questions or issues?

Raise a GitHub Issue in this repository, or contact the site administrator.

> **Grace Bible Mission National** · Preach · Teach · Disciple · gbmfamily.org
