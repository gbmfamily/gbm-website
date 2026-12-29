---
layout: page
title: Programmes
eyebrow: Special Events
subtitle: Grace Bible Mission hosts special programmes throughout the year — encounters with God through the Word, worship, and fellowship.
permalink: /programmes/
seo_title: "Church Programmes and Events"
description: "Camps, retreats, conventions, prayer meetings and special services of Grace Bible Mission, with dates and venues for the year."
---
{% comment %}
  Highlights = programmes with "Show on home page" ticked or a banner.
  The year lists come from _data/calendar_build.json (made when the
  site builds from each programme's dates). Programmes without dates
  are listed at the end.
{% endcomment %}
{% assign built = site.data.calendar_build %}

<section class="section section-tight">
  <div class="container">
    <a class="cal-cta reveal" href="{{ '/calendar/' | relative_url }}">
      <span class="cal-cta-icon" aria-hidden="true">📅</span>
      <span class="cal-cta-text">
        <strong>Church calendar</strong>
        <span>See every programme by month, find where your assembly meets, and subscribe on your phone.</span>
      </span>
      <span class="cal-cta-go">Open the calendar →</span>
    </a>

    {% comment %} Filled in the browser: upcoming "Major" and "Show on home page" programmes, past ones never show. {% endcomment %}
    <div class="section-spotlight-inline" data-gbm-major data-limit="3" data-base="{{ site.baseurl }}" hidden>
      <div class="spotlight-list" data-cards></div>
    </div>
    <div data-gbm-featured data-limit="6" data-base="{{ site.baseurl }}" data-skip-major="true" hidden>
      <div class="section-header-row reveal" style="margin-top:56px;">
        <div><span class="eyebrow">Highlights</span><h2>Coming Up</h2></div>
      </div>
      <div class="programmes-listing-grid" data-cards></div>
    </div>

    {% if built and built.order.size > 0 %}
    {% assign years = "" | split: "" %}
    {% for slug in built.order %}{% assign y = built.programmes[slug].year | append: "" %}{% unless years contains y %}{% assign years = years | push: y %}{% endunless %}{% endfor %}
    {% assign years = years | sort | reverse %}
    {% for y in years %}
    <div class="prog-year reveal">
      <h2 class="prog-year-title">{{ y }} programme</h2>
      <ul class="prog-list">
        {% for slug in built.order %}{% assign p = built.programmes[slug] %}{% assign py = p.year | append: "" %}{% if py == y %}
        <li class="prog-item" style="--c:{{ p.color }}">
          <a href="{{ '/programmes/' | append: slug | append: '/' | relative_url }}">
            <span class="prog-when">{% if p.dates.size > 1 %}{{ p.dates.size }} dates{% else %}{{ p.dates[0].label | remove: py | strip }}{% endif %}</span>
            <span class="prog-main">
              <strong>{{ p.title }}</strong>
              <span class="prog-sub">{% if p.theme != "" %}“{{ p.theme }}” · {% endif %}{{ p.where.text }}{% if p.audience != "" %} · {{ p.audience }}{% endif %}</span>
            </span>
            <span class="prog-tag">{{ p.category_label }}</span>
          </a>
        </li>
        {% endif %}{% endfor %}
      </ul>
    </div>
    {% endfor %}
    {% if built.undated.size > 0 %}
    <div class="prog-year">
      <h2 class="prog-year-title">Dates to be announced</h2>
      <ul class="prog-list">
        {% for slug in built.undated %}{% assign p = built.programmes[slug] %}
        <li class="prog-item" style="--c:{{ p.color }}"><a href="{{ '/programmes/' | append: slug | append: '/' | relative_url }}"><span class="prog-when">TBA</span><span class="prog-main"><strong>{{ p.title }}</strong></span><span class="prog-tag">{{ p.category_label }}</span></a></li>
        {% endfor %}
      </ul>
    </div>
    {% endif %}
    {% else %}
    <div class="programmes-listing-grid reveal">
      {% for programme in site.programmes %}
      <div class="programme-card">
        <div class="programme-card-body">
          <h3>{{ programme.title }}</h3>
          <div class="programme-meta">{% if programme.dates %}<span>📅 {{ programme.dates }}</span>{% endif %}{% if programme.venue %}<span>📍 {{ programme.venue }}</span>{% endif %}</div>
          <a href="{{ programme.url | relative_url }}" class="btn btn-primary">Details</a>
        </div>
      </div>
      {% endfor %}
    </div>
    {% endif %}

    {% if site.programmes.size == 0 %}
    <div class="text-center" style="padding:80px 0;">
      <h3 style="color:var(--text-muted);">No programmes listed yet</h3>
      <p style="color:var(--text-muted);">Check back soon or follow our announcements for upcoming events.</p>
    </div>
    {% endif %}

  </div>
</section>

<script src="{{ '/assets/js/calendar-core.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/calendar.js' | relative_url }}" defer></script>
