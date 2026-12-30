// ============================================================
// GBM Console: what can be edited, and how each form looks.
// Field: { k: key, t: type, l: label, h: help }
// Types: text, textarea, markdown, html, bool, image, url,
//        list (list of short texts), repeat (list of groups),
//        group (fields inside an object)
// ============================================================
(function () {
  var social = { k: 'social', t: 'group', l: 'Social media', h: 'Full links. Leave blank to hide.', fields: [
    { k: 'facebook', t: 'url', l: 'Facebook' },
    { k: 'instagram', t: 'url', l: 'Instagram' },
    { k: 'youtube', t: 'url', l: 'YouTube' },
    { k: 'whatsapp', t: 'url', l: 'WhatsApp link' }
  ]};
  // People (release 1.3.0): who leads a place now is chosen on the place, from People
  var PC = window.GBMPeople || { TITLES: [], STATUSES: [['active', 'Active']] };
  function console_() { return (window.GBM_CONSOLE_STATE && window.GBM_CONSOLE_STATE()) || {}; }
  function roleWords() { return (console_().roleWords || []); }
  function legacyName(o) { return !o.person && o.name && !PC.isPlaceholder(o.name); }
  var mapField = { k: 'map_embed', t: 'html', l: 'Google Map', h: 'In Google Maps: Share → Embed a map → Copy HTML, then paste the whole <iframe …> code here.' };

  window.GBM_SCHEMAS = {
    // ── Single files in _data/ ─────────────────────────────
    data: {
      home: { file: '_data/home.json', title: 'Home page', icon: '🏠', intro: 'The words on the home page. Programmes, the weekly schedule and assemblies appear there automatically.', fields: [
        { k: 'hero', t: 'group', l: 'Top banner', fields: [
          { k: 'eyebrow', t: 'text', l: 'Small line above the heading' },
          { k: 'title', t: 'text', l: 'Heading (white)' },
          { k: 'highlight', t: 'text', l: 'Heading (red)' },
          { k: 'scripture', t: 'text', l: 'Scripture reference', h: 'Shown under the heading, e.g. Hebrews 2:10' },
          { k: 'text', t: 'textarea', l: 'Paragraph' },
          { k: 'primary_label', t: 'text', l: 'Red button text' },
          { k: 'primary_link', t: 'text', l: 'Red button link' },
          { k: 'secondary_label', t: 'text', l: 'Outline button text' },
          { k: 'secondary_link', t: 'text', l: 'Outline button link' },
          { k: 'image', t: 'image', l: 'Background photo' }
        ]},
        { k: 'motto', t: 'text', l: 'Motto strip', h: 'Separate words with · to space them out.' },
        { k: 'pillars', t: 'repeat', l: 'Three pillars', item: 'Pillar', fields: [
          { k: 'title', t: 'text', l: 'Title' }, { k: 'text', t: 'textarea', l: 'Text' }
        ]},
        { k: 'schedule_intro', t: 'textarea', l: 'Weekly programmes: intro line' },
        { k: 'connect', t: 'group', l: 'Closing band', fields: [
          { k: 'title', t: 'text', l: 'Heading' }, { k: 'text', t: 'textarea', l: 'Text' }
        ]}
      ]},
      about: { file: '_data/about.json', title: 'About & beliefs', icon: '📖', intro: 'Vision, mission, beliefs, statement of purpose, history and the contact section of the About page.', fields: [
        { k: 'vision', t: 'group', l: 'Vision', fields: [ { k: 'text', t: 'text', l: 'Vision' }, { k: 'reference', t: 'text', l: 'Scripture' } ]},
        { k: 'mission', t: 'group', l: 'Mission', fields: [ { k: 'text', t: 'text', l: 'Mission' }, { k: 'detail', t: 'text', l: 'Detail line' } ]},
        { k: 'motto', t: 'group', l: 'Motto', fields: [ { k: 'text', t: 'text', l: 'Motto' }, { k: 'reference', t: 'text', l: 'Scriptures' } ]},
        { k: 'beliefs', t: 'repeat', l: 'Core beliefs', item: 'Belief', fields: [ { k: 'title', t: 'text', l: 'Title' }, { k: 'text', t: 'textarea', l: 'Text' } ]},
        { k: 'purpose', t: 'list', l: 'Statement of purpose', item: 'Point', long: true },
        { k: 'history', t: 'markdown', l: 'Our history', h: 'Leave a blank line between paragraphs. **Two stars** make bold.' },
        { k: 'contact', t: 'group', l: 'Visit us section', fields: [ { k: 'text', t: 'textarea', l: 'Text' }, mapField ]}
      ]},
      weekly_schedule: { file: '_data/weekly_schedule.json', title: 'Weekly programmes', icon: '🗓️', intro: 'The regular programmes shown on the home and About pages.', root: 'repeat', item: 'Day', fields: [
        { k: 'day', t: 'text', l: 'Day' },
        { k: 'programmes', t: 'repeat', l: 'Programmes', item: 'Programme', fields: [ { k: 'name', t: 'text', l: 'Name' }, { k: 'time', t: 'text', l: 'Time', h: 'e.g. 5:00 PM, or Check announcements' } ]}
      ]},
      leadership: { file: '_data/leadership.json', title: 'National leadership', icon: '👥', intro: 'The leaders on the About page, in this order. The first person is shown as the large featured card (the General Overseer). Choose each leader from People: their photo, name and profile come from there, and the About page links to their page.', root: 'repeat', item: 'Leader',
        itemTitle: function (it, i) { var c = console_(); var n = it && it.person && c.personName ? c.personName(it.person) : (it && it.name) || ''; return (n || 'Leader ' + (i + 1)) + (it && it.title ? ' · ' + it.title : ''); },
        fields: [
        { k: 'person', t: 'person', l: 'Person', handover: 'national' },
        { k: 'name', t: 'text', l: 'Name as typed (older list)', h: 'Choose the person above instead, so the About page links to their page.', show: legacyName },
        { k: 'title', t: 'suggest', l: 'Title', suggest: ['General Overseer', 'Deputy General Overseer', 'Assistant General Overseer', 'General Secretary'] },
        { k: 'since', t: 'year', l: 'In this position since (year)', h: 'Optional. Shown on their page and in their timeline.' },
        { k: 'photo', t: 'image', l: 'Photo (older list)', h: 'Photos now belong to the person in People.', show: function (o) { return !o.person && !!o.photo; } },
        { k: 'bio', t: 'textarea', l: 'Words on the About page', h: 'Only shown for the first person. Leave empty to use the short profile from People.' }
      ]},
      calendar: { file: '_data/calendar.json', title: 'Calendar settings', icon: '📅', intro: 'The words at the top of the calendar page, places used often, and groups of assemblies that meet together. Programmes pick from these lists.', fields: [
        { k: 'intro', t: 'textarea', l: 'Words at the top of the calendar page' },
        { k: 'note', t: 'textarea', l: 'Notice (yellow box)', h: 'e.g. The 2027 programme is tentative. Leave empty to hide.' },
        { k: 'locations', t: 'repeat', l: 'Saved locations', item: 'Location', h: 'Places that are not one of our assemblies, used often (camps, halls, stadiums). Assemblies are always in the venue list already.', fields: [
          { k: 'name', t: 'text', l: 'Name', idKey: 'id' },
          { k: 'address', t: 'text', l: 'Address / town' },
          { k: 'map_link', t: 'url', l: 'Google Maps link (optional)', h: 'In Google Maps: Share → Copy link. Without it, the website searches Maps for the name and address.' }
        ]},
        { k: 'assembly_groups', t: 'repeat', l: 'Saved groups of assemblies', item: 'Group', h: 'Assemblies that often meet together, e.g. by town. A programme held "in groups" can use them.', fields: [
          { k: 'name', t: 'text', l: 'Group name', idKey: 'id' },
          { k: 'assemblies', t: 'assemblies', l: 'Assemblies in this group' }
        ]}
      ]},
      settings: { file: '_data/settings.json', title: 'Site settings', icon: '⚙️', intro: 'Contact details, social media, the announcement bar, links to other GBM sites, and the Daily Grace and Hymns of Grace boxes.', fields: [
        { k: 'church', t: 'group', l: 'Contact details', h: 'Also used by the Hymns of Grace and Daily Grace sites, which pick up changes within about an hour.', fields: [
          { k: 'address', t: 'textarea', l: 'Address' }, { k: 'email', t: 'text', l: 'Email' }, { k: 'phone', t: 'text', l: 'Phone' },
          { k: 'founded', t: 'text', l: 'Year founded' }
        ]},
        { k: 'social', t: 'group', l: 'Social media', h: 'Full links. Leave blank to hide. Also used by the Hymns of Grace and Daily Grace sites, which pick up changes within about an hour.', fields: [
          { k: 'facebook', t: 'url', l: 'Facebook' }, { k: 'instagram', t: 'url', l: 'Instagram' }, { k: 'youtube', t: 'url', l: 'YouTube (also the Watch button)' },
          { k: 'twitter', t: 'url', l: 'X / Twitter' }, { k: 'tiktok', t: 'url', l: 'TikTok' }, { k: 'whatsapp', t: 'url', l: 'WhatsApp' }
        ]},
        { k: 'announcement', t: 'group', l: 'Announcement bar', h: 'A red bar above the menu on every page.', fields: [
          { k: 'show', t: 'bool', l: 'Show the bar' }, { k: 'text', t: 'text', l: 'Message' },
          { k: 'link', t: 'text', l: 'Link (optional)' }, { k: 'link_text', t: 'text', l: 'Link text' }
        ]},
        { k: 'family_sites', t: 'repeat', l: 'GBM family sites', item: 'Site', h: 'Shown on the home page and in the footer.', fields: [
          { k: 'name', t: 'text', l: 'Name' }, { k: 'url', t: 'url', l: 'Address' }, { k: 'description', t: 'textarea', l: 'Description' },
          { k: 'label', t: 'text', l: 'Button text' }, { k: 'show_in_nav', t: 'bool', l: 'Also show in the main menu' }, { k: 'nav_label', t: 'text', l: 'Menu label' }
        ]},
        { k: 'daily_grace', t: 'group', l: 'Daily Grace box (home page)', h: 'Shows today\'s devotion by itself, by Nigerian time. The devotions are edited in the Daily Grace console.', fields: [
          { k: 'show_on_home', t: 'bool', l: 'Show today\'s devotion' },
          { k: 'site_url', t: 'url', l: 'Daily Grace website' }, { k: 'api_url', t: 'url', l: 'Daily Grace API address' }
        ]},
        { k: 'hymns', t: 'group', l: 'Hymns of Grace box (home page)', fields: [
          { k: 'show_on_home', t: 'bool', l: 'Show hymn of the day and hymn search' },
          { k: 'site_url', t: 'url', l: 'Hymnal website' }, { k: 'api_url', t: 'url', l: 'Hymnal API address' },
          { k: 'hymn_page', t: 'text', l: 'Hymn page address', h: '{n} is replaced by the hymn number.' },
          { k: 'search_page', t: 'text', l: 'Search page address', h: '{q} is replaced by the search words.' }
        ]}
      ]}
    },

    // ── Collections: one Markdown file per item ────────────
    collections: {
      assemblies: { dir: '_assemblies', title: 'Assemblies', icon: '⛪', item: 'assembly', nameKey: 'name', url: '/assemblies/{slug}/',
        intro: 'One page per assembly. The headquarters is listed first everywhere.',
        bodyLabel: 'About this assembly', fields: [
          { k: 'name', t: 'text', l: 'Assembly name', req: true },
          { k: 'headquarters', t: 'bool', l: 'This is the headquarters' },
          { k: 'tagline', t: 'text', l: 'Tagline (optional)' },
          { k: 'address', t: 'textarea', l: 'Address' },
          { k: 'service_times', t: 'list', l: 'Service times', item: 'Service', h: 'e.g. Sunday Service — 10:00 AM' },
          { k: 'phone', t: 'text', l: 'Assembly phone' },
          { k: 'pastor', t: 'group', l: 'Assembly pastor', h: 'Choose the pastor from People. Their photo, phone and profile come from there, and the assembly page links to their page. Other pastors and leaders who worship here are listed under "People in this assembly" below.', fields: [
            { k: 'person', t: 'person', l: 'Assembly pastor', handover: 'assembly', none: 'Not set (the section is hidden)' },
            { k: 'since', t: 'year', l: 'Pastor here since (year)', h: 'Optional. Shown on the assembly page and in the pastor\'s timeline.', show: function (o) { return !!o.person; } },
            { k: 'name', t: 'text', l: 'Name as typed (older page)', h: 'Choose the person above instead.', show: legacyName },
            { k: 'phone', t: 'text', l: 'Phone (older page)', show: function (o) { return legacyName(o) && !!o.phone; } },
            { k: 'photo', t: 'image', l: 'Photo (older page)', show: function (o) { return legacyName(o) && !!o.photo; } } ]},
          { k: 'banner', t: 'image', l: 'Banner photo', h: 'Wide photo, about 1400 × 500.' },
          mapField,
          { k: 'events', t: 'repeat', l: 'Upcoming events', item: 'Event', fields: [
            { k: 'name', t: 'text', l: 'Name' }, { k: 'date', t: 'text', l: 'Date' }, { k: 'time', t: 'text', l: 'Time' }, { k: 'description', t: 'textarea', l: 'Description' } ]},
          social
        ],
        blank: function (name) { return { name: name, address: '', service_times: ['Sunday School — 9:00 AM', 'Sunday Service — 10:00 AM'], pastor: {} }; }
      },
      fellowships: { dir: '_fellowships', title: 'Fellowships', icon: '🤝', item: 'fellowship', nameKey: 'name', url: '/fellowships/{slug}/',
        intro: 'One page per fellowship. A fellowship with its own website (like GBMSF) gets a button to it.',
        bodyLabel: 'About this fellowship', fields: [
          { k: 'name', t: 'text', l: 'Fellowship name', req: true },
          { k: 'tagline', t: 'text', l: 'Tagline' },
          { k: 'schedule', t: 'text', l: 'Meeting schedule' },
          { k: 'time', t: 'text', l: 'Time' },
          { k: 'note', t: 'text', l: 'Note' },
          { k: 'external_url', t: 'url', l: 'Own website (optional)', h: 'e.g. https://gbmsf.org. Adds a button and a panel linking to it.' },
          { k: 'external_label', t: 'text', l: 'Website button text', h: 'e.g. Visit gbmsf.org' },
          { k: 'banner', t: 'image', l: 'Banner photo' },
          { k: 'leadership', t: 'repeat', l: 'Leadership', item: 'Leader', h: 'Choose each leader from People, then their role. Someone who steps down moves to "Past leaders" when you change the person.',
            title: function (it, i) { var c = console_(); var n = it && it.person && c.personName ? c.personName(it.person) : (it && it.name) || ''; return (it && it.role ? it.role + ': ' : '') + (n || 'Leader ' + (i + 1)); },
            fields: [
            { k: 'person', t: 'person', l: 'Person', handover: 'fellowship' },
            { k: 'name', t: 'text', l: 'Name as typed (older page)', h: 'Choose the person above instead.', show: legacyName },
            { k: 'role', t: 'suggest', l: 'Role', suggest: ['President', 'Vice President', 'Coordinator', 'Assistant Coordinator', 'Chairman', 'Secretary', 'General Secretary', 'Assistant Secretary', 'Treasurer', 'Financial Secretary', 'Publicity Secretary', 'Welfare Officer', 'Prayer Secretary', 'Patron'] },
            { k: 'since', t: 'year', l: 'Since (year)' },
            { k: 'phone', t: 'text', l: 'Phone for this fellowship (optional)', h: 'Leave empty to use the phone number in their People page.' },
            { k: 'photo', t: 'image', l: 'Photo (older page)', show: function (o) { return !o.person && !!o.photo; } } ]},
          social
        ],
        blank: function (name) { return { name: name, tagline: '', schedule: 'Check weekly announcements for meeting dates' }; }
      },
      people: { dir: '_people', title: 'People', icon: '🙋', item: 'person', nameKey: 'name', url: '/people/{slug}/',
        intro: 'Pastors, leaders and officers, each with their own page: photo, profile, where they worship, where they serve now and a timeline. Who leads an assembly, a fellowship or the church nationally is chosen on that page (Assemblies, Fellowships, National leadership) and shows here by itself. Other duties and everything in the past are added here.',
        bodyLabel: 'Full profile (optional)', fields: [
          { k: 'honorific', t: 'suggest', l: 'Title', h: 'Shown before the name, e.g. Pastor, Deacon, Deaconess, Bro., Sis. Leave empty for none.', suggest: PC.TITLES },
          { k: 'name', t: 'text', l: 'Name', req: true, h: 'Without the title, e.g. Kayode Olarinre.' },
          { k: 'pastor', t: 'bool', l: 'This person is a pastor', h: 'Pastors are listed on the Our Pastors page (gbmfamily.org/pastors/). Everyone else still has their own page, linked from where they serve.' },
          { k: 'status', t: 'select', l: 'Status', dflt: 'active', rerender: true, options: PC.STATUSES, h: 'Retired: retired from active duty, still worshipping with us. Late: they are shown "of blessed memory" and leave every current position on the website.' },
          { k: 'retired', t: 'year', l: 'Year retired (optional)', show: function (o) { return o.status === 'retired'; } },
          { k: 'born', t: 'year', l: 'Year born (optional)', show: function (o) { return o.status === 'late'; } },
          { k: 'died', t: 'year', l: 'Year they went to be with the Lord (optional)', show: function (o) { return o.status === 'late'; } },
          { k: 'photo', t: 'image', l: 'Photo', h: 'A clear head-and-shoulders photo works best.' },
          { k: 'summary', t: 'textarea', l: 'Short profile', h: 'Two or three sentences. Shown on their page (when there is no full profile below) and, for the General Overseer, on the About page.' },
          { k: 'assembly', t: 'assembly', l: 'Assembly they worship in now', h: 'Shown on their page, and they are listed on that assembly\'s page. Leave empty for an assembly pastor who worships where they pastor.' },
          { k: 'ordained', t: 'year', l: 'Year ordained', h: 'Shown in their timeline. Leave empty if not known.', show: function (o) { return !!o.pastor || !!o.ordained; } },
          { k: 'roles', t: 'repeat', l: 'Other positions, now and in the past', item: 'Position',
            h: 'Past positions (e.g. Assembly Pastor at Ilesa, 1995–2008) and current duties that are not chosen on an assembly, fellowship or National leadership page (e.g. National Youth Coordinator). They make the timeline, and past ones show as "Past leaders" on that assembly or fellowship.',
            title: function (it, i) { var c = console_(); return (it && it.title ? it.title : 'Position ' + (i + 1)) + (it && it.at && c.placeName ? ', ' + c.placeName(it.at) : '') + (it && it.current ? ' (now)' : it && (it.from || it.to) ? ' · ' + (it.from || '?') + '–' + (it.to || '?') : ''); },
            fields: [
              { k: 'title', t: 'suggest', l: 'Position', suggest: ['Assembly Pastor', 'Associate Pastor', 'Assistant Pastor', 'Youth Pastor', 'President', 'Vice President', 'Coordinator', 'Chairman', 'Secretary', 'Treasurer', 'Choir Master', 'Deacon', 'Deaconess', 'Sunday School Teacher'], more: roleWords },
              { k: 'at', t: 'place', l: 'Where' },
              { k: 'current', t: 'bool', l: 'Still serving in this position', rerender: true },
              { k: 'from', t: 'year', l: 'From (year)' },
              { k: 'to', t: 'year', l: 'To (year)', show: function (o) { return !o.current; } },
              { k: 'note', t: 'text', l: 'Note (optional)' }
            ] },
          { k: 'milestones', t: 'repeat', l: 'Other moments in their timeline', item: 'Moment', h: 'e.g. Gave their life to Christ, Ordained a deacon, Joined the choir. Ordination as a pastor, retirement and passing come from the fields above.',
            title: function (it, i) { return it && it.text ? (it.year ? it.year + ': ' : '') + it.text : 'Moment ' + (i + 1); },
            fields: [ { k: 'year', t: 'year', l: 'Year' }, { k: 'text', t: 'text', l: 'What happened' } ] },
          { k: 'phone', t: 'text', l: 'Phone', h: 'Shown on their page and next to their name on assembly and fellowship pages. Leave empty to keep it private.' },
          { k: 'email', t: 'text', l: 'Email', h: 'Shown on their page. Leave empty to keep it private.' },
          { k: 'links', t: 'repeat', l: 'Links to their other profiles', item: 'Link', h: 'Facebook, YouTube, LinkedIn, a website… Shown on their page.',
            title: function (it, i) { return it && (it.label || it.url) || 'Link ' + (i + 1); },
            fields: [ { k: 'url', t: 'url', l: 'Address' }, { k: 'label', t: 'text', l: 'Label (optional)', h: 'Facebook, YouTube, LinkedIn and others are named by themselves.' } ] }
        ],
        blank: function (name) { return { name: name, status: 'active' }; }
      },
      posts: { dir: '_posts', title: 'Blog', icon: '✍️', item: 'post', nameKey: 'title', url: '/blog/{slug}/',
        intro: 'Articles that help people grow. Every new post starts as a draft: it is not on the website until you open it and press "Publish this post". The Blog link appears on the website once the first post is published.',
        bodyLabel: 'The post', fields: [
          { k: 'title', t: 'text', l: 'Title', req: true },
          { k: 'description', t: 'textarea', l: 'Short summary', h: 'One or two sentences. Shown under the title, on the blog page, in Google and when the post is shared on WhatsApp. About 150 letters is ideal.' },
          { k: 'topic', t: 'suggest', l: 'Topic', h: 'One or two words. Posts on the same topic are suggested to each other\'s readers.', suggest: ['Devotion', 'Worship', 'Prayer', 'The Bible', 'Discipleship', 'Family', 'Everyday life'], more: function () { return console_().postTopics || []; } },
          { k: 'by', t: 'person', l: 'Written by', none: 'Grace Bible Mission (no name shown)' },
          { k: 'image', t: 'image', l: 'Cover picture (optional)', h: 'A wide picture, about 1200 × 630. Also used when the post is shared.' },
          { k: 'image_alt', t: 'text', l: 'What the cover picture shows', h: 'For people who cannot see it, e.g. The choir singing on a Sunday morning.', show: function (o) { return !!o.image; } }
        ],
        moreFields: [
          { k: 'links', t: 'repeat', l: 'Helpful links at the end (optional)', item: 'Link', h: 'Shown under "If you would like some help". One or two is enough.',
            title: function (it, i) { return it && (it.label || it.url) || 'Link ' + (i + 1); },
            fields: [ { k: 'label', t: 'text', l: 'Name' }, { k: 'url', t: 'url', l: 'Address' }, { k: 'note', t: 'text', l: 'How it helps' } ] },
          { k: 'date', t: 'date', l: 'Date shown on the post', h: 'Leave empty: it becomes the day you publish. Choosing a later day does not hold the post back.' },
          { k: 'slug', t: 'slug', l: 'Address on the website', h: 'Small letters, numbers and hyphens. It cannot be changed once the post has been published, so that shared links keep working.' }
        ],
        // "published: false" is what keeps a draft off the website
        blank: function (name) { return { title: name, published: false }; }
      },
      programmes: { dir: '_programmes', title: 'Programmes', icon: '🎉', item: 'programme', nameKey: 'title', url: '/programmes/{slug}/',
        intro: 'Special programmes and conferences. Featured and major programmes leave the home page by themselves once they have passed. Each one appears on the church calendar and in the calendars people subscribe to. Newest first.',
        bodyLabel: 'Description', fields: [
          { k: 'title', t: 'text', l: 'Programme name', req: true },
          { k: 'featured', t: 'bool', l: 'Feature on the home page', h: 'Shown under "Upcoming Programmes" until its last date has passed, then it drops off by itself. When fewer than three are ticked, the next programmes on the calendar fill the places.' },
          { k: 'major', t: 'bool', l: 'Major featured programme', h: 'A large spotlight near the top of the home page and the Programmes page, with a countdown, until it has passed. Use it for the one or two biggest programmes coming up.' },
          { k: 'when', t: 'repeat', l: 'Dates', item: 'Date', h: 'One line per date range. A programme that repeats (like Fasting & Prayer) gets one line per time it holds. Leave the times empty for all-day programmes.',
            title: function (it, i) { var C = window.GBMCalendar; return it && it.start ? C.rangeLabel(C.toISO(it.start), C.toISO(it.end) || C.toISO(it.start), { weekday: true }) + (it.note ? ' · ' + it.note : '') : 'Date ' + (i + 1); },
            fields: [
              { k: 'start', t: 'date', l: 'First day' },
              { k: 'end', t: 'date', l: 'Last day', h: 'Same as the first day for a one-day programme.' },
              { k: 'start_time', t: 'time', l: 'Starts at (optional)' },
              { k: 'end_time', t: 'time', l: 'Ends at (optional)', h: 'On the last day, e.g. 09:00 when it closes on Sunday morning.' },
              { k: 'note', t: 'text', l: 'Note (optional)', h: 'e.g. Day 1: arrival' }
            ] },
          { k: 'theme', t: 'text', l: 'Theme' },
          { k: 'scripture', t: 'text', l: 'Theme scripture', h: 'e.g. Romans 12:1-2' },
          { k: 'category', t: 'select', l: 'Kind of programme', h: 'Gives the programme its colour on the calendar.', dflt: 'other', options: function () { var C = window.GBMCalendar.CATEGORIES; return Object.keys(C).map(function (k) { return [k, C[k].label]; }); } },
          { k: 'audience', t: 'suggest', l: 'Open to (who it is for)', h: 'e.g. Everyone, Youths, Women, Teenagers and children. Shown on the calendar and the programme page.',
            suggest: ['Everyone', 'Youths', 'Women', 'Men', 'Teenagers', 'Children', 'Teenagers and children', 'Students', 'Singles', 'Married couples', 'Workers', 'Pastors and pastors\' wives', 'Deacons and deaconesses'] },
          { k: 'status', t: 'select', l: 'Status', dflt: 'confirmed', options: [['confirmed', 'Confirmed'], ['tentative', 'Tentative'], ['postponed', 'Postponed'], ['cancelled', 'Cancelled']] },
          { k: 'scope', t: 'select', l: 'Who holds it', rerender: true, dflt: 'national', h: 'National: the whole church; it is in the national calendar and in every assembly\'s calendar. Open to all: a public programme for anyone, with no assembly arrangements. Assembly programme: only the assemblies you tick.',
            options: [['national', 'National programme (all assemblies)'], ['open', 'Open to all (no assembly arrangements)'], ['assemblies', 'Assembly programme (only some assemblies)']] },
          { k: 'assemblies', t: 'assemblies', l: 'Which assemblies', rerender: true, show: function (o) { return o.scope === 'assemblies'; } },
          { k: 'held_at', t: 'select', l: 'Where it holds', rerender: true, dflt: 'one_place', show: function (o) { return o.scope !== 'open'; },
            h: 'One place: everybody meets at the same venue. By group: assemblies are grouped and each group meets at its own venue. At each assembly: every assembly runs it in its own church (it then shows as that assembly\'s programme in its calendar).',
            options: [['one_place', 'One place for everyone'], ['by_group', 'Assemblies in groups, each group at its own venue'], ['each_assembly', 'At each assembly (each runs its own)']] },
          { k: 'location', t: 'location', l: 'Venue', show: function (o) { return o.held_at !== 'by_group' && o.held_at !== 'each_assembly' || o.scope === 'open'; } },
          { k: 'groups', t: 'repeat', l: 'Groups and their venues', item: 'Group', show: function (o) { return o.held_at === 'by_group' && o.scope !== 'open'; },
            h: 'For each group, pick a saved group of assemblies (Calendar settings) or tick assemblies, then choose where that group meets.',
            fields: [
              { k: 'name', t: 'text', l: 'Group name', h: 'Optional when a saved group is chosen, e.g. Osogbo assemblies' },
              { k: 'group', t: 'select', l: 'Saved group of assemblies', options: function () { var c = (window.GBM_CONSOLE_STATE && window.GBM_CONSOLE_STATE()) || {}; return [['', 'None: tick assemblies below']].concat((c.groups || []).map(function (g) { return [g.id, g.name]; })); } },
              { k: 'assemblies', t: 'assemblies', l: 'Assemblies in this group', h: 'Added to those of the saved group, if one is chosen.' },
              { k: 'location', t: 'location', l: 'This group meets at' }
            ] },
          { k: 'location', t: 'location', l: 'Venue for assemblies not in any group', none: 'Not decided (venue to be announced)', show: function (o) { return o.held_at === 'by_group' && o.scope !== 'open'; } },
          { k: 'venue_address', t: 'text', l: 'Venue address', h: 'Only needed for a place you typed yourself.', show: function (o) { var l = String(o.location || ''); return !!l && !/^(assembly|place):/.test(l); } },
          { k: 'time', t: 'text', l: 'Time (as shown on the page)', h: 'e.g. Starts 5:00 PM daily. For the calendar, also set the times on the dates above.' },
          { k: 'dates', t: 'text', l: 'Date text (older programmes)', h: 'Older programmes had their dates as text. The Dates list above is used when it is filled in.', show: function (o) { return !!o.dates; } },
          { k: 'venue', t: 'text', l: 'Venue text (older programmes)', h: 'Used only when no venue is chosen above.', show: function (o) { return !!o.venue; } },
          { k: 'banner', t: 'image', l: 'Banner / flyer' },
          { k: 'dress_code', t: 'text', l: 'Dress code' },
          { k: 'register_link', t: 'url', l: 'Registration link' },
          { k: 'contact', t: 'group', l: 'Contact person', fields: [
            { k: 'name', t: 'text', l: 'Name' }, { k: 'role', t: 'text', l: 'Role' }, { k: 'phone', t: 'text', l: 'Phone' },
            { k: 'email', t: 'text', l: 'Email' }, { k: 'whatsapp', t: 'text', l: 'WhatsApp number', h: 'With country code, e.g. +2348012345678' } ]},
          mapField,
          social
        ],
        blank: function (name) { return { title: name, featured: false, category: 'other', audience: 'Everyone', scope: 'national', held_at: 'one_place', when: [{ start: '', end: '' }] }; }
      }
    }
  };
})();
