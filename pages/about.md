---
layout: page
title: About GBM
eyebrow: Who We Are
subtitle: Grace Bible Mission — a church rooted in the Word, Spirit-filled, and sent into the world.
permalink: /about/
---

{% assign about = site.data.about %}
{% comment %} The words on this page come from _data/about.json (console: "About & beliefs"). {% endcomment %}

<!-- Vision & Mission -->
<section class="section">
  <div class="container">
  <div class="about-vision-mission">
    <div class="vm-card vm-vision reveal">
      <h3>Our Vision</h3>
      <blockquote>{{ about.vision.text }}</blockquote>
      <cite>{{ about.vision.reference }}</cite>
    </div>
    <div class="vm-card vm-mission reveal" style="--delay:90ms">
      <h3>Our Mission</h3>
      <blockquote>{{ about.mission.text }}</blockquote>
      <cite>{{ about.mission.detail }}</cite>
    </div>
  </div>
  </div>
</section>

<!-- Motto -->
<section class="motto-band">
  <div class="container">
    <span class="eyebrow">Our Motto</span>
    <h2>{{ about.motto.text }}</h2>
    <p>{{ about.motto.reference }}</p>
  </div>
</section>

<!-- Core Beliefs -->
<section class="section">
  <div class="container">
    <div class="section-header reveal">
      <span class="eyebrow">What We Believe</span>
      <h2>Core Beliefs</h2>
    </div>
    <div class="beliefs-grid">
      {% for belief in about.beliefs %}
      <div class="belief-card reveal" style="--delay:{{ forloop.index0 | times: 90 }}ms">
        <h3>{{ belief.title }}</h3>
        <p>{{ belief.text }}</p>
      </div>
      {% endfor %}
    </div>
  </div>
</section>

<!-- Statement of Purpose -->
<section class="section section-alt">
  <div class="container">
    <div class="section-header reveal">
      <span class="eyebrow">Our Calling</span>
      <h2>Statement of Purpose</h2>
    </div>
    <div class="purpose-list reveal">
      {% for item in about.purpose %}<div class="purpose-item"><p>{{ item }}</p></div>{% endfor %}
    </div>
  </div>
</section>

<!-- Weekly Schedule -->
<section class="section section-dark">
  <div class="container">
    <div class="section-header reveal">
      <span class="eyebrow" style="color:var(--passion-red);">Join Us</span>
      <h2>Weekly Programmes</h2>
    </div>
    <div class="schedule-grid reveal">
      {% for day in site.data.weekly_schedule %}
      <div class="schedule-day">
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

<!-- Leadership: _data/leadership.json (console: National leadership); each leader links to their page -->
{% assign pb = site.data.people_build %}
<section class="section" id="leadership">
  <div class="container">
    <div class="section-header reveal">
      <span class="eyebrow">Servant Leaders</span>
      <h2>National Leadership</h2>
    </div>
    {% if pb.ok %}
    {% assign go = pb.national[0] %}
    {% if go %}
    {% if go.person.url %}<a class="leader-featured-card leader-card-link reveal" href="{{ go.person.url | relative_url }}">{% else %}<div class="leader-featured-card reveal">{% endif %}
      <div class="leader-featured-photo">
        {% if go.person.photo and go.person.photo != "" %}
        <img src="{{ go.person.photo | relative_url }}" alt="{{ go.person.display }}" loading="lazy" />
        {% else %}
        <div class="leader-initials" style="height:100%;">{{ go.person.initials }}</div>
        {% endif %}
      </div>
      <div class="leader-featured-body">
        <span class="leader-title">{{ go.title }}</span>
        <h3>{{ go.person.display }}</h3>
        {% if go.bio and go.bio != "" %}<p>{{ go.bio }}</p>{% endif %}
        {% if go.person.url %}<span class="leader-more">View profile →</span>{% endif %}
      </div>
    {% if go.person.url %}</a>{% else %}</div>{% endif %}
    {% endif %}
    <div class="leadership-grid reveal" style="margin-top:32px;">
      {% for row in pb.national offset:1 %}{% assign r = row.person %}
      {% if r.url %}<a class="leader-card leader-card-link" href="{{ r.url | relative_url }}">{% else %}<div class="leader-card">{% endif %}
        <div class="leader-photo-wrapper">
          {% if r.photo and r.photo != "" %}<img src="{{ r.photo | relative_url }}" alt="{{ r.display }}" loading="lazy" />{% else %}<div class="leader-initials">{{ r.initials }}</div>{% endif %}
        </div>
        <div class="leader-card-body">
          <span class="leader-title">{{ row.title }}</span>
          <h4>{{ r.display }}</h4>
          {% if r.url %}<span class="leader-more">View profile →</span>{% endif %}
        </div>
      {% if r.url %}</a>{% else %}</div>{% endif %}
      {% endfor %}
    </div>
    {% else %}
    {% comment %} Before the people build ran: names as typed, or from the person's file {% endcomment %}
    <div class="leadership-grid reveal">
      {% for leader in site.data.leadership %}{% assign lp = site.people | where: "slug", leader.person | first %}
      <div class="leader-card">
        <div class="leader-photo-wrapper"><div class="leader-initials">{{ leader.name | default: lp.name | slice: 0 }}</div></div>
        <div class="leader-card-body">
          <span class="leader-title">{{ leader.title }}</span>
          <h4>{% if lp %}<a href="{{ lp.url | relative_url }}">{{ lp.honorific }} {{ lp.name }}</a>{% else %}{{ leader.name }}{% endif %}</h4>
        </div>
      </div>
      {% endfor %}
    </div>
    {% endif %}
    <div class="text-center" style="margin-top:36px;">
      <a href="{{ '/people/' | relative_url }}" class="btn btn-ghost">All pastors &amp; leaders →</a>
    </div>
  </div>
</section>

<!-- History -->
<section class="section section-alt">
  <div class="container">
    <div class="section-header reveal">
      <span class="eyebrow">Since 1987</span>
      <h2>Our History</h2>
    </div>
    <div class="history-section reveal">
      {{ about.history | markdownify }}
    </div>
  </div>
</section>

<!-- Contact anchor -->
<section class="section" id="contact">
  <div class="container">
    <div class="text-center" style="margin-bottom:40px;">
      <span class="eyebrow">Get in Touch</span>
      <h2>Visit Us</h2>
      <p style="color:var(--text-light);max-width:480px;margin:12px auto 16px;">{{ about.contact.text }}</p>
      <p style="color:var(--text-light);margin-bottom:8px;">📍 {{ site.data.settings.church.address }}</p>
      {% if site.data.settings.church.email and site.data.settings.church.email != "" %}<p><a href="mailto:{{ site.data.settings.church.email }}">{{ site.data.settings.church.email }}</a></p>{% endif %}
      {% if site.data.settings.church.phone and site.data.settings.church.phone != "" %}<p><a href="tel:{{ site.data.settings.church.phone }}">{{ site.data.settings.church.phone }}</a></p>{% endif %}
      <div style="margin-top:24px;">
        <a href="{{ '/assemblies/' | relative_url }}" class="btn btn-primary">Find an Assembly Near You</a>
      </div>
    </div>
    {% if about.contact.map_embed and about.contact.map_embed != "" %}
    <div class="map-container" style="border-radius:var(--radius-lg);overflow:hidden;border:1px solid var(--light-gray);">
      {{ about.contact.map_embed }}
    </div>
    {% endif %}
  </div>
</section>
