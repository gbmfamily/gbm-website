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
      leadership: { file: '_data/leadership.json', title: 'National leadership', icon: '👥', intro: 'The first person is shown as the large featured card (the General Overseer).', root: 'repeat', item: 'Leader', fields: [
        { k: 'name', t: 'text', l: 'Name' }, { k: 'title', t: 'text', l: 'Title' }, { k: 'photo', t: 'image', l: 'Photo' },
        { k: 'bio', t: 'textarea', l: 'Short bio', h: 'Only shown for the first person.' }
      ]},
      settings: { file: '_data/settings.json', title: 'Site settings', icon: '⚙️', intro: 'Contact details, social media, the announcement bar, links to other GBM sites and the Hymns of Grace box.', fields: [
        { k: 'church', t: 'group', l: 'Contact details', fields: [
          { k: 'address', t: 'textarea', l: 'Address' }, { k: 'email', t: 'text', l: 'Email' }, { k: 'phone', t: 'text', l: 'Phone' },
          { k: 'founded', t: 'text', l: 'Year founded' }, { k: 'youtube', t: 'url', l: 'YouTube channel (Watch button)' }
        ]},
        { k: 'social', t: 'group', l: 'Social media', h: 'Full links. Leave blank to hide.', fields: [
          { k: 'facebook', t: 'url', l: 'Facebook' }, { k: 'instagram', t: 'url', l: 'Instagram' }, { k: 'youtube', t: 'url', l: 'YouTube' },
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
          { k: 'pastor', t: 'group', l: 'Assembly pastor', h: 'Leave the name as "To Be Updated" to hide this section.', fields: [
            { k: 'name', t: 'text', l: 'Name' }, { k: 'phone', t: 'text', l: 'Phone' }, { k: 'photo', t: 'image', l: 'Photo' } ]},
          { k: 'banner', t: 'image', l: 'Banner photo', h: 'Wide photo, about 1400 × 500.' },
          mapField,
          { k: 'events', t: 'repeat', l: 'Upcoming events', item: 'Event', fields: [
            { k: 'name', t: 'text', l: 'Name' }, { k: 'date', t: 'text', l: 'Date' }, { k: 'time', t: 'text', l: 'Time' }, { k: 'description', t: 'textarea', l: 'Description' } ]},
          social
        ],
        blank: function (name) { return { name: name, address: '', service_times: ['Sunday School — 9:00 AM', 'Sunday Service — 10:00 AM'], pastor: { name: 'To Be Updated' } }; }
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
          { k: 'leadership', t: 'repeat', l: 'Leadership', item: 'Leader', fields: [
            { k: 'name', t: 'text', l: 'Name' }, { k: 'role', t: 'text', l: 'Role' }, { k: 'phone', t: 'text', l: 'Phone' }, { k: 'photo', t: 'image', l: 'Photo' } ]},
          social
        ],
        blank: function (name) { return { name: name, tagline: '', schedule: 'Check weekly announcements for meeting dates' }; }
      },
      programmes: { dir: '_programmes', title: 'Programmes', icon: '🎉', item: 'programme', nameKey: 'title', url: '/programmes/{slug}/',
        intro: 'Special programmes and conferences. Tick "Show on home page" for the ones to feature.',
        bodyLabel: 'Description', fields: [
          { k: 'title', t: 'text', l: 'Programme name', req: true },
          { k: 'featured', t: 'bool', l: 'Show on home page' },
          { k: 'dates', t: 'text', l: 'Date(s)', h: 'e.g. August 12–16, 2026' },
          { k: 'time', t: 'text', l: 'Time' },
          { k: 'venue', t: 'text', l: 'Venue' },
          { k: 'venue_address', t: 'text', l: 'Venue address' },
          { k: 'banner', t: 'image', l: 'Banner / flyer' },
          { k: 'audience', t: 'text', l: 'For (audience)' },
          { k: 'dress_code', t: 'text', l: 'Dress code' },
          { k: 'register_link', t: 'url', l: 'Registration link' },
          { k: 'contact', t: 'group', l: 'Contact person', fields: [
            { k: 'name', t: 'text', l: 'Name' }, { k: 'role', t: 'text', l: 'Role' }, { k: 'phone', t: 'text', l: 'Phone' },
            { k: 'email', t: 'text', l: 'Email' }, { k: 'whatsapp', t: 'text', l: 'WhatsApp number', h: 'With country code, e.g. +2348012345678' } ]},
          mapField,
          social
        ],
        blank: function (name) { return { title: name, featured: false, dates: '', venue: 'GBM Headquarters, Osogbo' }; }
      }
    }
  };
})();
