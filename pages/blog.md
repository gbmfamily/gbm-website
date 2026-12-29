---
layout: page
title: Blog
eyebrow: Grow in Grace
subtitle: Plain, practical writing to help you know Christ, walk with Him and worship Him.
permalink: /blog/
seo_title: "Christian Blog: Help for Growing in Christ"
description: "Plain, practical articles from Grace Bible Mission on prayer, the Bible, worship and everyday life with Christ."
---
{% comment %}
  Every published post, newest first. Posts are written in the console (Blog).
  While there is no published post this page is hidden from the menu, the footer,
  the sitemap and search engines (see _includes/seo.html and sitemap.xml).
{% endcomment %}
<section class="section blog-section">
  <div class="container">
    {% if site.posts.size > 0 %}
    {% comment %} The newest post gets the wide card, except when two or three posts fill one row by themselves {% endcomment %}
    {% assign lead = true %}{% if site.posts.size == 2 or site.posts.size == 3 %}{% assign lead = false %}{% endif %}
    <div class="post-grid{% unless lead %} post-grid-even{% endunless %}">
      {% for p in site.posts %}{% if forloop.first and lead %}{% include post-card.html post=p lead=true %}{% else %}{% include post-card.html post=p %}{% endif %}{% endfor %}
    </div>
    {% else %}
    <p class="blog-empty">There is nothing to read here yet. You can read <a href="{{ site.data.settings.daily_grace.site_url }}">today's devotion</a> in the meantime.</p>
    {% endif %}
  </div>
</section>
