// Shows a blog post the way the website will, inside the console's Preview.
// The console sends { front, body, writer, siteName, images } with postMessage.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function longDate(ymd) {
    var p = String(ymd || '').slice(0, 10).split('-').map(Number);
    if (p.length !== 3 || !p[0]) return '';
    return new Date(Date.UTC(p[0], p[1] - 1, p[2])).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  }
  function draw(d) {
    var f = d.front || {}, imgs = d.images || {};
    var pic = function (src) { return imgs[src] || (src.charAt(0) === '/' ? '..' + src : src); };
    var body = document.createElement('div');
    body.className = 'article-body';
    body.innerHTML = marked.parse(d.body || '', { gfm: true });
    [].forEach.call(body.querySelectorAll('img'), function (im) { im.src = pic(im.getAttribute('src') || ''); });
    var words = (body.textContent.match(/\S+/g) || []).length;
    var links = (f.links || []).filter(function (l) { return l && l.url; });
    document.getElementById('post').innerHTML =
      '<article class="post"><header class="page-hero post-hero"><div class="container">' +
      '<span class="back-link">← Blog</span>' +
      (f.topic ? '<span class="eyebrow">' + esc(f.topic) + '</span>' : '') +
      '<h1>' + esc(f.title || 'No title yet') + '</h1>' +
      (f.description ? '<p class="page-subtitle">' + esc(f.description) + '</p>' : '') +
      '<p class="post-meta"><span>' + esc(d.writer || d.siteName) + '</span><time>' + esc(longDate(f.date) || 'The day you publish') + '</time><span>' + Math.max(1, Math.ceil(words / 200)) + ' min read</span></p>' +
      '</div></header><div class="post-wrap">' +
      (f.image ? '<figure class="post-cover"><img src="' + esc(pic(f.image)) + '" alt="" /></figure>' : '') +
      '<div id="body-here"></div>' +
      (links.length ? '<aside class="post-links"><h2>If you would like some help</h2><ul>' + links.map(function (l) {
        return '<li><a href="' + esc(/^(https?:|\/)/.test(l.url) ? l.url : '#') + '"><strong>' + esc(l.label || l.url) + '</strong>' + (l.note ? '<span>' + esc(l.note) + '</span>' : '') + '</a></li>';
      }).join('') + '</ul></aside>' : '') +
      '</div></article>';
    document.getElementById('body-here').replaceWith(body);
  }
  // Links do nothing here: this is only a picture of the page
  document.addEventListener('click', function (e) { if (e.target.closest('a')) e.preventDefault(); });
  window.addEventListener('message', function (e) { if (e.source === window.parent && e.data && e.data.kind === 'gbm-post') draw(e.data); });
})();
