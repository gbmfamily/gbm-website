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

<!-- Leadership -->
<section class="section">
  <div class="container">
    <div class="section-header reveal">
      <span class="eyebrow">Servant Leaders</span>
      <h2>National Leadership</h2>
    </div>
    <!-- General Overseer — featured card (first entry in _data/leadership.yml) -->
    {% assign go = site.data.leadership[0] %}
    <div class="leader-featured-card reveal">
      <div class="leader-featured-photo">
        {% if go.photo and go.photo != "" %}
        <img src="{{ go.photo | relative_url }}" alt="{{ go.name }}" loading="lazy" />
        {% else %}
        <div class="leader-initials" style="height:100%;">{{ go.name | slice: 0 }}</div>
        {% endif %}
      </div>
      <div class="leader-featured-body">
        <span class="leader-title">{{ go.title }}</span>
        <h3>{{ go.name }}</h3>
        {% if go.bio %}<p>{{ go.bio }}</p>{% endif %}
      </div>
    </div>

    <!-- Remaining leadership -->
    <div class="leadership-grid reveal" style="margin-top:32px;">
      {% for leader in site.data.leadership offset:1 %}
      <div class="leader-card">
        <div class="leader-photo-wrapper">
          {% if leader.photo and leader.photo != "" %}
          <img src="{{ leader.photo | relative_url }}" alt="{{ leader.name }}" loading="lazy" />
          {% else %}
          {% assign nm = leader.name | replace: "Pastor ", "" | replace: "Rev. ", "" | replace: "Rev ", "" | replace: "Dr. ", "" | replace: "Dr ", "" | replace: "Apostle ", "" | replace: "Deacon ", "" | replace: "Deaconess ", "" | split: " " %}
          <div class="leader-initials">{{ nm.first | slice: 0 }}{% if nm.size > 1 %}{{ nm.last | slice: 0 }}{% endif %}</div>
          {% endif %}
        </div>
        <div class="leader-card-body">
          <span class="leader-title">{{ leader.title }}</span>
          <h4>{{ leader.name }}</h4>
        </div>
      </div>
      {% endfor %}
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
