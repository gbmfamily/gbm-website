---
layout: page
title: Pastors & Leaders
eyebrow: Our People
subtitle: The pastors, leaders and officers who serve across Grace Bible Mission, past and present.
permalink: /people/
seo_title: "Pastors & Leaders"
description: "The pastors, leaders and officers of Grace Bible Mission: who they are, where they serve now and where they have served."
---

{% assign pb = site.data.people_build %}
{% comment %} Grouped and connected by tools/build-people.js from _people/, the assemblies, the fellowships and _data/leadership.json {% endcomment %}

<section class="section people-section">
  <div class="container">
    {% if pb.ok and pb.count > 0 %}
    <div class="people-tools">
      <label class="people-search">
        <span class="visually-hidden">Search pastors and leaders</span>
        <span aria-hidden="true">🔍</span>
        <input type="search" placeholder="Search by name, assembly or role" data-people-search autocomplete="off" />
      </label>
      <nav class="people-chips" aria-label="Groups">
        {% for g in pb.directory %}<a href="#{{ g.key }}">{{ g.title }} <span>{{ g.people.size }}</span></a>{% endfor %}
      </nav>
    </div>

    {% for g in pb.directory %}
    <section class="people-group" id="{{ g.key }}" data-people-group>
      <div class="people-group-head">
        <h2>{{ g.title }}</h2>
        <p>{{ g.intro }}</p>
      </div>
      <div class="pgrid">
        {% for s in g.people %}{% assign p = pb.people[s] %}{% capture meta %}{% if p.life != "" %}{{ p.life }}{% elsif p.assembly %}{{ p.assembly.short }}{% endif %}{% endcapture %}
        {% include person-card.html person=p role=p.primary meta=meta search=p.search %}
        {% endfor %}
      </div>
    </section>
    {% endfor %}
    <p class="people-empty" data-people-empty hidden>No one matches that search.</p>

    <script>
    (function () {
      var input = document.querySelector('[data-people-search]');
      if (!input) return;
      var groups = [].slice.call(document.querySelectorAll('[data-people-group]'));
      var empty = document.querySelector('[data-people-empty]');
      input.addEventListener('input', function () {
        var words = input.value.toLowerCase().split(/\s+/).filter(Boolean), any = false;
        groups.forEach(function (g) {
          var shown = 0;
          [].forEach.call(g.querySelectorAll('.pcard'), function (c) {
            var t = c.getAttribute('data-search') || '';
            var ok = words.every(function (w) { return t.indexOf(w) >= 0; });
            c.hidden = !ok; if (ok) shown++;
          });
          g.hidden = !shown; if (shown) any = true;
        });
        empty.hidden = any;
      });
    })();
    </script>
    {% else %}
    <div class="pgrid">
      {% for p in site.people %}
      <a class="pcard" href="{{ p.url | relative_url }}"><span class="pcard-photo">{% if p.photo %}<img src="{{ p.photo | relative_url }}" alt="" loading="lazy" />{% else %}<span class="pcard-mono"><span>{{ p.name | slice: 0 }}</span></span>{% endif %}</span><span class="pcard-body"><strong class="pcard-name">{% if p.honorific %}{{ p.honorific }} {% endif %}{{ p.name }}</strong></span></a>
      {% endfor %}
    </div>
    {% endif %}
  </div>
</section>
