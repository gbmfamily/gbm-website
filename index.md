---
layout: home
title: Home
seo_title: "Grace Bible Mission (GBM) | Church in Osogbo, Nigeria"
description: "Grace Bible Mission is a Bible-teaching church family with its headquarters in Osogbo, Nigeria. Find an assembly near you, service times, programmes and today's devotion."
---
{% comment %}
  Home page. The words on this page come from _data/home.json
  (edit them in the console under "Home page"). Programmes, the
  weekly schedule and assemblies are pulled in automatically.
{% endcomment %}
{% assign home = site.data.home %}
{% assign settings = site.data.settings %}

<!-- ═════════════ HERO ═════════════ -->
<section class="hero">
  <div class="hero-bg" style="background-image:url('{{ home.hero.image | default: '/assets/img/church-image.jpeg' | relative_url }}');"></div>
  <div class="hero-glow" aria-hidden="true"></div>
  <div class="container">
    <div class="hero-content">
      <div class="hero-eyebrow"><span>{{ home.hero.eyebrow }}</span></div>
      <h1>
        {{ home.hero.title }}
        <span class="highlight">{{ home.hero.highlight }}</span>
      </h1>
      {% if home.hero.scripture and home.hero.scripture != "" %}<p class="hero-scripture">{{ home.hero.scripture }}</p>{% endif %}
      <p class="hero-sub">{{ home.hero.text }}</p>
      <div class="hero-actions">
        <a href="{{ home.hero.primary_link | relative_url }}" class="btn btn-primary">{{ home.hero.primary_label }}</a>
        <a href="{{ home.hero.secondary_link | relative_url }}" class="btn btn-outline">{{ home.hero.secondary_label }}</a>
      </div>
    </div>
  </div>
  <a href="#welcome" class="hero-scroll" aria-label="Scroll down"><span></span></a>
</section>

<div class="motto-strip">
  <p>{{ home.motto | replace: "·", "<span>·</span>" }}</p>
</div>

<!-- ═════════════ PILLARS ═════════════ -->
<section class="section section-pillars" id="welcome">
  <div class="container">
    <div class="about-strip">
      {% for pillar in home.pillars %}
      <div class="about-pillar pillar-color-{{ forloop.index | modulo: 3 | plus: 1 }} reveal" style="--delay:{{ forloop.index0 | times: 90 }}ms">
        <div class="pillar-number">{% if forloop.index < 10 %}0{% endif %}{{ forloop.index }}</div>
        <span class="pillar-accent"></span>
        <h3>{{ pillar.title }}</h3>
        <p>{{ pillar.text }}</p>
      </div>
      {% endfor %}
    </div>
  </div>
</section>

{% include daily-grace-section.html %}

<!-- ═════════════ SPECIAL PROGRAMMES ═════════════ -->
{% comment %}
  Both sections follow the date in the visitor's browser (assets/js/calendar.js):
  past programmes drop off by themselves and the next ones take their place.
  - Major programmes: "Major featured programme" ticked in the console, while upcoming.
  - Upcoming Programmes: "Show on home page" ones first, then the next on the calendar.
  What is written here is only shown if the script cannot run; it is worked out
  when the site builds.
{% endcomment %}
{% assign build_day = site.time | date: "%Y-%m-%d" %}
{% assign builtp = site.data.calendar_build.programmes %}
<section class="section section-spotlight" data-gbm-major data-limit="2" data-base="{{ site.baseurl }}" hidden>
  <div class="container">
    <div class="spotlight-list" data-cards></div>
  </div>
</section>

<section class="section section-alt section-curve" data-gbm-featured data-limit="3" data-fill="true" data-skip-major="true" data-base="{{ site.baseurl }}">
  <div class="container">
    <div class="section-header-row reveal">
      <div>
        <span class="eyebrow">Special Events</span>
        <h2>Upcoming Programmes</h2>
      </div>
      <a href="{{ '/programmes/' | relative_url }}" class="btn btn-ghost">All Programmes →</a>
    </div>

    <div class="programmes-grid" data-cards>
      {% assign shown = 0 %}
      {% for programme in site.programmes %}{% if programme.featured %}
      {% assign cb = builtp[programme.slug] %}
      {% if cb and cb.last != "" and cb.last < build_day %}{% continue %}{% endif %}
      {% if shown >= 3 %}{% break %}{% endif %}{% assign shown = shown | plus: 1 %}
      <a href="{{ programme.url | relative_url }}" class="programme-card reveal" style="--delay:{{ forloop.index0 | times: 90 }}ms">
        <div class="programme-card-banner">
          {% if programme.banner %}
          <img src="{{ programme.banner | relative_url }}" alt="{{ programme.title }}" loading="lazy" />
          {% endif %}
          <span class="card-type">Special Programme</span>
        </div>
        <div class="programme-card-body">
          <h3>{{ programme.title }}</h3>
          <div class="programme-meta">
            {% if cb and cb.date_label != "" %}<span>📅 {{ cb.date_label }}</span>{% elsif programme.dates %}<span>📅 {{ programme.dates }}</span>{% endif %}
            {% if cb %}<span>📍 {% if cb.where.kind == "one" and cb.where.place %}{{ cb.where.place.name }}{% else %}{{ cb.where.text }}{% endif %}</span>{% elsif programme.venue %}<span>📍 {{ programme.venue }}</span>{% endif %}
          </div>
          <p>{{ programme.content | strip_html | truncate: 140 }}</p>
          <span class="card-link">Learn more →</span>
        </div>
      </a>
      {% endif %}{% endfor %}
      {% if shown == 0 %}<p class="muted">See what is coming up on the <a href="{{ '/calendar/' | relative_url }}">church calendar</a>.</p>{% endif %}
    </div>
  </div>
</section>

<!-- ═════════════ CHURCH CALENDAR ═════════════ -->
<section class="section section-calendar">
  <div class="container">
    <div class="section-header-row reveal">
      <div>
        <span class="eyebrow">Church Calendar</span>
        <h2>Coming Up</h2>
      </div>
      <a href="{{ '/calendar/' | relative_url }}" class="btn btn-ghost">Full Calendar →</a>
    </div>
    <div class="cal-upcoming reveal" data-gbm-upcoming data-limit="4" data-site="{{ site.url }}{{ site.baseurl }}" data-base="{{ site.baseurl }}">
      <p class="muted">See every programme on the <a href="{{ '/calendar/' | relative_url }}">church calendar</a>.</p>
    </div>
  </div>
</section>
<script src="{{ '/assets/js/calendar-core.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/calendar.js' | relative_url }}" defer></script>

<!-- ═════════════ WEEKLY SCHEDULE ═════════════ -->
<section class="section section-dark section-schedule">
  <div class="container">
    <div class="section-header reveal">
      <span class="eyebrow">Every Week</span>
      <h2>Our Regular Programmes</h2>
      <p>{{ home.schedule_intro }}</p>
    </div>

    <div class="schedule-grid">
      {% for day in site.data.weekly_schedule %}
      <div class="schedule-day reveal" style="--delay:{{ forloop.index0 | times: 70 }}ms">
        <h4>{{ day.day }}</h4>
        {% for prog in day.programmes %}
        <div class="schedule-item">
          <span class="prog-name">{{ prog.name }}</span>
          <span class="time">{{ prog.time }}</span>
        </div>
        {% endfor %}
      </div>
      {% endfor %}
    </div>
  </div>
</section>

<!-- ═════════════ ASSEMBLIES ═════════════ -->
<section class="section">
  <div class="container">
    <div class="section-header-row reveal">
      <div>
        <span class="eyebrow">Find Us Near You</span>
        <h2>Our Assemblies</h2>
      </div>
      <a href="{{ '/assemblies/' | relative_url }}" class="btn btn-primary">All {{ site.assemblies.size }} Assemblies →</a>
    </div>

    {% assign hq = site.assemblies | where: "headquarters", true %}
    {% assign others = site.assemblies | where_exp: "a", "a.headquarters != true" %}
    {% assign ordered = hq | concat: others %}

    <div class="assemblies-preview">
      {% for assembly in ordered limit: 6 %}
      <a href="{{ assembly.url | relative_url }}" class="assembly-card reveal {% if assembly.headquarters %}assembly-card-hq{% endif %}" style="--delay:{{ forloop.index0 | times: 60 }}ms">
        {% if assembly.headquarters %}<span class="hq-badge">Headquarters</span>{% endif %}
        <div class="assembly-card-name">{{ assembly.name }}</div>
        <div class="assembly-card-addr">📍 {{ assembly.address }}</div>
        <div class="assembly-card-times">
          {% for time in assembly.service_times limit: 1 %}{{ time }}{% endfor %}
        </div>
        <div class="assembly-card-arrow">More Info →</div>
      </a>
      {% endfor %}
    </div>
  </div>
</section>

{% include hymns-section.html %}

<!-- ═════════════ GBM FAMILY SITES ═════════════ -->
{% if settings.family_sites.size > 0 %}
<section class="section section-alt section-family">
  <div class="container">
    <div class="section-header reveal">
      <span class="eyebrow">Across the GBM Family</span>
      <h2>More from Grace Bible Mission</h2>
    </div>
    <div class="family-grid">
      {% for fam in settings.family_sites %}
      <a href="{{ fam.url }}" class="family-card family-card-{{ forloop.index | modulo: 3 }} reveal" target="_blank" rel="noopener" style="--delay:{{ forloop.index0 | times: 90 }}ms">
        <span class="family-domain">{{ fam.url | remove: "https://" | remove: "http://" | remove: "/" }}</span>
        <h3>{{ fam.name }}</h3>
        <p>{{ fam.description }}</p>
        <span class="card-link">{{ fam.label | default: "Visit" }} ↗</span>
      </a>
      {% endfor %}
    </div>
  </div>
</section>
{% endif %}

<!-- ═════════════ CONNECT ═════════════ -->
<section class="connect-section">
  <div class="container">
    <span class="eyebrow">Stay Connected</span>
    <h2>{{ home.connect.title }}</h2>
    <p>{{ home.connect.text }}</p>
    <div class="connect-actions">
      {% if settings.social.youtube and settings.social.youtube != "" %}<a href="{{ settings.social.youtube }}" class="btn btn-primary" target="_blank" rel="noopener">Watch on YouTube</a>{% endif %}
      <a href="{{ '/fellowships/' | relative_url }}" class="btn btn-outline">Find a Fellowship</a>
    </div>
  </div>
</section>
