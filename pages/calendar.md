---
layout: page
title: Church Calendar
eyebrow: Programmes & Events
permalink: /calendar/
description: The Grace Bible Mission calendar. Subscribe on your phone to every national programme, or to your own assembly's calendar.
---
{% comment %}
  The interactive calendar is drawn by assets/js/calendar.js from
  /calendar/events.json. Both, and the .ics feeds, are made by
  tools/build-calendar.js when the site builds. Words at the top come
  from _data/calendar.json (Console → Calendar settings).
  The list inside the calendar box is shown when JavaScript is off.
{% endcomment %}
{% assign cal = site.data.calendar %}
{% assign built = site.data.calendar_build %}
<section class="section cal-section">
  <div class="container">
    {% if cal.intro and cal.intro != "" %}<p class="cal-intro">{{ cal.intro }}</p>{% endif %}
    {% if cal.note and cal.note != "" %}<p class="cal-note" role="note">{{ cal.note }}</p>{% endif %}

    <div class="cal" data-gbm-calendar data-site="{{ site.url }}{{ site.baseurl }}" data-base="{{ site.baseurl }}">
      <p class="cal-loading">Loading the calendar…</p>
      <div class="cal-fallback">
        <p><a href="{{ '/calendar/gbm.ics' | relative_url }}">Subscribe to the national calendar (.ics)</a>.
        Assembly calendars:
        {% for a in site.assemblies %}<a href="{{ '/calendar/' | append: a.slug | append: '.ics' | relative_url }}">{{ a.name | remove_first: "GBM " }}</a>{% unless forloop.last %}, {% endunless %}{% endfor %}.</p>
        {% if built %}
        <ul class="cal-fallback-list">
          {% for slug in built.order %}{% assign p = built.programmes[slug] %}
          {% for d in p.dates %}
          <li><strong>{{ d.label }}</strong>: <a href="{{ '/programmes/' | append: slug | append: '/' | relative_url }}">{{ p.title }}</a>, {{ p.where.text }}</li>
          {% endfor %}{% endfor %}
        </ul>
        {% endif %}
      </div>
    </div>
  </div>
</section>

<script src="{{ '/assets/js/calendar-core.js' | relative_url }}"></script>
<script src="{{ '/assets/js/calendar.js' | relative_url }}"></script>
