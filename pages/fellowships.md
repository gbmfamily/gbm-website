---
layout: page
title: Our Fellowships
eyebrow: Find Your Community
subtitle: Every person has a place in the GBM family. Our fellowships are designed to help you grow in faith with people who understand your season of life.
permalink: /fellowships/
seo_title: "Our Fellowships"
description: "Fellowships in Grace Bible Mission for couples, men, women, singles, students and teenagers, and house fellowship near your home."
---

<section class="section">
  <div class="container">

    <!-- Cards without a banner photo get a coloured header that cycles through the brand colours -->
    <div class="fellowships-grid">
      {% for fellowship in site.fellowships %}
      {% assign tone = forloop.index0 | modulo: 4 %}
      <div class="fellowship-card reveal{% if fellowship.external_url %} fellowship-card-external{% endif %}" style="--delay:{{ forloop.index0 | modulo: 3 | times: 80 }}ms">
        {% if fellowship.banner %}
        <a href="{{ fellowship.url | relative_url }}" class="fellowship-card-banner{% if fellowship.banner contains '.png' %} banner-contain{% endif %}" tabindex="-1" aria-hidden="true">
          <img src="{{ fellowship.banner | relative_url }}" alt="" loading="lazy" />
        </a>
        {% else %}
        <a href="{{ fellowship.url | relative_url }}" class="fellowship-card-banner fellowship-card-mono tone-{{ tone }}" tabindex="-1" aria-hidden="true">
          <span>{{ fellowship.name | slice: 0 }}</span>
        </a>
        {% endif %}
        <div class="fellowship-card-body">
          {% if fellowship.external_url %}<span class="site-badge">Has its own website</span>{% endif %}
          <h3><a href="{{ fellowship.url | relative_url }}">{{ fellowship.name }}</a></h3>
          <p>{{ fellowship.tagline }}</p>
          <div class="fellowship-card-meta">
            {% if fellowship.schedule %}<span>📅 {{ fellowship.schedule }}</span>{% endif %}
            {% if fellowship.time %}<span>🕐 {{ fellowship.time }}</span>{% endif %}
          </div>
          <div class="card-actions">
            {% if fellowship.external_url %}
            <a href="{{ fellowship.external_url }}" class="btn btn-primary" target="_blank" rel="noopener">{{ fellowship.external_label | default: "Visit website" }} ↗</a>
            <a href="{{ fellowship.url | relative_url }}" class="btn btn-ghost">Learn More</a>
            {% else %}
            <a href="{{ fellowship.url | relative_url }}" class="btn btn-primary">Learn More</a>
            {% endif %}
          </div>
        </div>
      </div>
      {% endfor %}
    </div>

  </div>
</section>

<section class="cta-band">
  <div class="container">
    <span class="eyebrow">You Belong Here</span>
    <h2>There is a place for you</h2>
    <p>Whether you're a teenager, a student, a married couple, or a widow — Grace Bible Mission has a fellowship built for your season. Come as you are.</p>
    <a href="{{ '/assemblies/' | relative_url }}" class="btn btn-primary">Find an Assembly Near You</a>
  </div>
</section>
