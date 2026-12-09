// ============================================================
// GBM Console — edits gbmfamily.org content in the GitHub repo.
// No server: the browser talks to api.github.com with a
// fine-grained token kept only in this browser's localStorage.
// One "Publish" = one commit; GitHub Actions then rebuilds the
// site (about 2 minutes).
// ============================================================
(function () {
  'use strict';
  var CFG = window.GBM_CONSOLE_CONFIG;
  var S = window.GBM_SCHEMAS;
  var P = CFG.storagePrefix;
  var API = 'https://api.github.com';
  var app = document.getElementById('app');

  // ── Storage (this browser only) ────────────────────────────
  var store = {
    get: function (k) { try { return localStorage.getItem(P + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(P + k, v); } catch (e) { /* full or blocked */ } },
    del: function (k) { try { localStorage.removeItem(P + k); } catch (e) { } }
  };
  function repoCfg() {
    var o = {}; try { o = JSON.parse(store.get('repo') || '{}'); } catch (e) { }
    return { owner: o.owner || CFG.owner, repo: o.repo || CFG.repo, branch: o.branch || CFG.branch };
  }

  // ── Small DOM helper ───────────────────────────────────────
  function h(tag, attrs) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  function toast(msg, kind) {
    var t = h('div', { class: 'toast ' + (kind || ''), role: 'status', text: msg });
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 10);
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 300); }, kind === 'error' ? 7000 : 3500);
  }

  // ── Text / encoding helpers ────────────────────────────────
  function b64ToText(b64) {
    var bin = atob(b64.replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function isEmpty(v) {
    return v == null || v === '' || (Array.isArray(v) && v.length === 0) ||
      (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0);
  }
  // Remove empty values (front matter: "" would count as "set" in Liquid)
  function prune(v) {
    if (Array.isArray(v)) {
      return v.map(prune).filter(function (x) { return !isEmpty(x); });
    }
    if (v && typeof v === 'object') {
      var o = {};
      Object.keys(v).forEach(function (k) {
        if (k.charAt(0) === '_') return;
        var p = prune(v[k]);
        if (!isEmpty(p)) o[k] = p;
      });
      return o;
    }
    if (typeof v === 'string') return v.replace(/\s+$/, '');
    return v;
  }
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v);
  }
  function slugify(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/^gbm\s+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'item';
  }

  // ── Markdown files with YAML front matter ──────────────────
  function parseMd(text) {
    var m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!m) return { front: {}, body: text };
    var front = jsyaml.load(m[1]) || {};
    return { front: front, body: m[2].replace(/^\s*\n/, '').replace(/\s+$/, '') };
  }
  function serializeMd(item) {
    var front = prune(item.front);
    var yaml = jsyaml.dump(front, { lineWidth: -1, noRefs: true, forceQuotes: true, quotingType: '"' });
    return '---\n' + yaml + '---\n\n' + (item.body || '').replace(/\s+$/, '') + '\n';
  }
  function mdKey(item) { return canon(prune(item.front)) + '\u0000' + (item.body || '').replace(/\s+$/, ''); }
  function serializeJson(v) { return JSON.stringify(v, null, 2) + '\n'; }

  // ── GitHub API ─────────────────────────────────────────────
  var token = null;
  function gh(method, path, body) {
    var rc = repoCfg();
    var url = API + path.replace('{repo}', 'repos/' + encodeURIComponent(rc.owner) + '/' + encodeURIComponent(rc.repo));
    return fetch(url, {
      method: method,
      headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    }).then(function (r) {
      if (r.status === 204) return null;
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error((j && j.message) || ('GitHub said ' + r.status)); e.status = r.status; throw e; }
        return j;
      });
    }, function () { throw new Error('Could not reach GitHub. Check the internet connection.'); });
  }
  function friendly(e) {
    if (e.status === 401) return 'GitHub did not accept the key. It may be mistyped or expired. Make a new key and connect again.';
    if (e.status === 404) return 'Repository not found for this key. Check the owner and name, and that the key was given access to this repository.';
    if (e.status === 403) return 'GitHub refused: the key does not have "Contents: Read and write" for this repository. (' + e.message + ')';
    if (e.status === 409 || e.status === 422) return 'GitHub refused the change: ' + e.message;
    return e.message || String(e);
  }

  // ── State ──────────────────────────────────────────────────
  var base = null;        // { commit, tree, entries: {path: sha} }
  var orig = null;        // what is on GitHub now
  var work = null;        // what the user is editing
  var images = [];        // image paths in the repo
  var uploads = {};       // path -> { b64, dataUrl } (not kept in drafts)
  var route = { page: 'home' };

  function emptyState() { var o = { data: {}, col: {} }; Object.keys(S.collections).forEach(function (c) { o.col[c] = {}; }); return o; }

  function load() {
    var rc = repoCfg();
    app.innerHTML = '';
    app.appendChild(h('div', { class: 'loading' }, h('div', { class: 'spinner' }), h('p', { text: 'Loading the site content from GitHub…' })));
    return gh('GET', '/{repo}').then(function (repo) {
      if (!repo.permissions || !repo.permissions.push) {
        var e = new Error('This key can read the repository but cannot publish. Give it "Contents: Read and write".'); throw e;
      }
      return gh('GET', '/{repo}/git/ref/heads/' + encodeURIComponent(rc.branch));
    }).then(function (ref) {
      return gh('GET', '/{repo}/git/commits/' + ref.object.sha).then(function (c) { return { commit: ref.object.sha, tree: c.tree.sha }; });
    }).then(function (b) {
      return gh('GET', '/{repo}/git/trees/' + b.tree + '?recursive=1').then(function (t) {
        b.entries = {};
        t.tree.forEach(function (e) { if (e.type === 'blob') b.entries[e.path] = e.sha; });
        return b;
      });
    }).then(function (b) {
      base = b;
      images = Object.keys(b.entries).filter(function (p) { return /^assets\/img\/.+\.(jpe?g|png|gif|webp|svg)$/i.test(p); }).sort();
      var wanted = Object.keys(b.entries).filter(function (p) {
        if (Object.keys(S.data).some(function (k) { return S.data[k].file === p; })) return true;
        return Object.keys(S.collections).some(function (c) { var d = S.collections[c].dir + '/'; return p.indexOf(d) === 0 && /\.md$/.test(p) && p.slice(d.length).indexOf('/') === -1; });
      });
      return Promise.all(wanted.map(function (p) {
        return gh('GET', '/{repo}/git/blobs/' + b.entries[p]).then(function (blob) { return [p, b64ToText(blob.content)]; });
      }));
    }).then(function (files) {
      var o = emptyState();
      var problems = [];
      files.forEach(function (f) {
        var p = f[0], text = f[1];
        try {
          var dk = Object.keys(S.data).filter(function (k) { return S.data[k].file === p; })[0];
          if (dk) { o.data[dk] = JSON.parse(text); return; }
          var ck = Object.keys(S.collections).filter(function (c) { return p.indexOf(S.collections[c].dir + '/') === 0; })[0];
          if (ck) o.col[ck][p] = parseMd(text);
        } catch (e) { problems.push(p + ': ' + e.message); }
      });
      Object.keys(S.data).forEach(function (k) { if (!o.data[k]) o.data[k] = S.data[k].root === 'repeat' ? [] : {}; });
      orig = o;
      work = clone(o);
      uploads = {};
      if (problems.length) toast('Some files could not be read and will not be edited: ' + problems.join('; '), 'error');
      offerDraft();
      if (!changes().length) store.del('draft');
      render();
    });
  }

  // ── Drafts (kept in this browser until published) ─────────
  var draftTimer = null;
  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(function () {
      if (changes().length) store.set('draft', JSON.stringify({ commit: base.commit, at: new Date().toISOString(), work: work }));
      else store.del('draft');
    }, 400);
  }
  function offerDraft() {
    var d; try { d = JSON.parse(store.get('draft') || 'null'); } catch (e) { d = null; }
    if (!d || !d.work) return;
    var when = new Date(d.at).toLocaleString();
    var same = d.commit === base.commit;
    if (confirm('You have unpublished changes from ' + when + '.' + (same ? '' : '\n\nThe site has been published since then, so check them before publishing.') + '\n\nOK = bring them back, Cancel = throw them away.')) {
      work = d.work;
      Object.keys(S.collections).forEach(function (c) { work.col[c] = work.col[c] || {}; });
    } else store.del('draft');
  }

  // ── Changes ────────────────────────────────────────────────
  function changes() {
    var out = [];
    Object.keys(S.data).forEach(function (k) {
      if (canon(prune(work.data[k])) !== canon(prune(orig.data[k]))) out.push({ path: S.data[k].file, kind: 'edit', label: S.data[k].title, text: serializeJson(work.data[k]) });
    });
    Object.keys(S.collections).forEach(function (c) {
      var w = work.col[c], o = orig.col[c], sc = S.collections[c];
      Object.keys(w).forEach(function (p) {
        var name = w[p].front[sc.nameKey] || p;
        if (!o[p]) out.push({ path: p, kind: 'new', label: sc.title + ': ' + name, text: serializeMd(w[p]) });
        else if (mdKey(w[p]) !== mdKey(o[p])) out.push({ path: p, kind: 'edit', label: sc.title + ': ' + name, text: serializeMd(w[p]) });
      });
      Object.keys(o).forEach(function (p) {
        if (!w[p]) out.push({ path: p, kind: 'delete', label: sc.title + ': ' + (o[p].front[sc.nameKey] || p) });
      });
    });
    Object.keys(uploads).forEach(function (p) {
      if (usedImages().indexOf(p) !== -1) out.push({ path: p, kind: 'upload', label: 'Photo: ' + p.split('/').pop(), b64: uploads[p].b64 });
    });
    return out;
  }
  function usedImages() { var s = JSON.stringify(work); return Object.keys(uploads).filter(function (p) { return s.indexOf('/' + p) !== -1; }); }
  function changed() { saveDraft(); updateBar(); }

  // ── Publish: blobs → tree → commit → move branch ───────────
  function publish(message) {
    var list = changes();
    if (!list.length) return Promise.resolve();
    var rc = repoCfg();
    return gh('GET', '/{repo}/git/ref/heads/' + encodeURIComponent(rc.branch)).then(function (ref) {
      var head = ref.object.sha;
      var check = head === base.commit ? Promise.resolve({ tree: base.tree }) :
        gh('GET', '/{repo}/git/commits/' + head).then(function (c) {
          return gh('GET', '/{repo}/git/trees/' + c.tree.sha + '?recursive=1').then(function (t) {
            var now = {}; t.tree.forEach(function (e) { if (e.type === 'blob') now[e.path] = e.sha; });
            var clash = list.filter(function (x) { return (now[x.path] || null) !== (base.entries[x.path] || null); });
            if (clash.length) {
              var e = new Error('Someone else changed ' + clash.map(function (x) { return x.path; }).join(', ') + ' since you opened the console. Your changes are kept: copy anything important, then press "Reload from GitHub".');
              e.status = 'clash'; throw e;
            }
            return { tree: c.tree.sha };
          });
        });
      return check.then(function (info) {
        return Promise.all(list.map(function (x) {
          if (x.kind === 'delete') return Promise.resolve({ path: x.path, mode: '100644', type: 'blob', sha: null });
          var body = x.kind === 'upload' ? { content: x.b64, encoding: 'base64' } : { content: x.text, encoding: 'utf-8' };
          return gh('POST', '/{repo}/git/blobs', body).then(function (b) { return { path: x.path, mode: '100644', type: 'blob', sha: b.sha }; });
        })).then(function (tree) {
          return gh('POST', '/{repo}/git/trees', { base_tree: info.tree, tree: tree });
        }).then(function (t) {
          return gh('POST', '/{repo}/git/commits', { message: message, tree: t.sha, parents: [head] });
        }).then(function (c) {
          return gh('PATCH', '/{repo}/git/refs/heads/' + encodeURIComponent(rc.branch), { sha: c.sha }).then(function () { return c.sha; });
        });
      });
    }).then(function () {
      clearTimeout(draftTimer);
      store.del('draft');
      return load();
    });
  }

  // ── Screens ────────────────────────────────────────────────
  function connectScreen(err) {
    var rc = repoCfg();
    app.innerHTML = '';
    var tok = h('input', { type: 'password', id: 'tok', autocomplete: 'off', placeholder: 'github_pat_…', spellcheck: 'false' });
    var own = h('input', { type: 'text', value: rc.owner }), rep = h('input', { type: 'text', value: rc.repo }), br = h('input', { type: 'text', value: rc.branch });
    var form = h('form', { class: 'connect-card', onsubmit: function (e) {
      e.preventDefault();
      var t = tok.value.trim();
      if (!t) { tok.focus(); return; }
      var custom = { owner: own.value.trim(), repo: rep.value.trim(), branch: br.value.trim() };
      if (custom.owner !== CFG.owner || custom.repo !== CFG.repo || custom.branch !== CFG.branch) store.set('repo', JSON.stringify(custom)); else store.del('repo');
      token = t;
      load().then(function () { store.set('token', t); }, function (e2) { token = null; connectScreen(friendly(e2)); });
    }},
      h('img', { src: '../assets/img/logo.jpeg', alt: '', class: 'connect-logo' }),
      h('h1', { text: 'GBM Console' }),
      h('p', { class: 'muted', text: 'Edit the Grace Bible Mission website. Changes go live about two minutes after you publish.' }),
      err ? h('div', { class: 'alert', role: 'alert', text: err }) : null,
      h('label', { for: 'tok', text: 'GitHub key' }), tok,
      h('p', { class: 'help' }, 'A fine-grained personal access token for ', h('b', { text: rc.owner + '/' + rc.repo }), ' with ', h('b', { text: 'Contents: Read and write' }), '. It stays in this browser only. See docs/SETUP.md.'),
      h('details', {}, h('summary', { text: 'Repository settings' }),
        h('div', { class: 'grid3' }, h('label', {}, 'Owner', own), h('label', {}, 'Repository', rep), h('label', {}, 'Branch', br))),
      h('button', { class: 'btn primary wide', type: 'submit', text: 'Connect' })
    );
    app.appendChild(h('div', { class: 'connect-wrap' }, form));
    tok.focus();
  }

  var NAV = [
    { group: 'Overview', items: [{ page: 'home', label: 'Home', icon: '📋' }] },
    { group: 'Pages', items: [{ page: 'data:home' }, { page: 'data:about' }] },
    { group: 'Every week', items: [{ page: 'data:weekly_schedule' }, { page: 'col:programmes' }] },
    { group: 'Church', items: [{ page: 'col:assemblies' }, { page: 'col:fellowships' }, { page: 'data:leadership' }] },
    { group: 'Website', items: [{ page: 'data:settings' }, { page: 'photos', label: 'Photos', icon: '🖼️' }] }
  ];
  function navInfo(it) {
    if (it.label) return it;
    var parts = it.page.split(':');
    var sc = parts[0] === 'data' ? S.data[parts[1]] : S.collections[parts[1]];
    return { page: it.page, label: sc.title, icon: sc.icon };
  }
  function go(page, extra) { route = Object.assign({ page: page }, extra || {}); render(); window.scrollTo(0, 0); }

  var bar = null;
  function updateBar() {
    if (!bar) return;
    var n = changes().length;
    bar.querySelector('.count').textContent = n ? n + ' unpublished change' + (n === 1 ? '' : 's') : 'All changes published';
    bar.querySelector('.publish').disabled = !n;
    bar.classList.toggle('dirty', !!n);
  }

  function render() {
    app.innerHTML = '';
    var rc = repoCfg();
    bar = h('div', { class: 'pubbar' },
      h('span', { class: 'count' }),
      h('button', { class: 'btn ghost small', onclick: function () { go('home'); }, text: 'Review' }),
      h('button', { class: 'btn primary publish', onclick: openPublish, text: 'Publish' }));
    var side = h('nav', { class: 'side', 'aria-label': 'Console sections' },
      h('div', { class: 'brand' }, h('img', { src: '../assets/img/logo.jpeg', alt: '' }), h('div', {}, h('strong', { text: 'GBM Console' }), h('span', { text: rc.owner + '/' + rc.repo }))),
      NAV.map(function (g) {
        return h('div', { class: 'navgroup' }, h('div', { class: 'navlabel', text: g.group }), g.items.map(function (it) {
          var i = navInfo(it);
          return h('button', { class: 'navitem' + (route.page === i.page ? ' active' : ''), onclick: function () { go(i.page); document.body.classList.remove('nav-open'); } }, h('span', { class: 'ico', text: i.icon }), i.label);
        }));
      }),
      h('div', { class: 'side-foot' },
        h('a', { href: CFG.siteUrl, target: '_blank', rel: 'noopener', text: 'View the website ↗' }),
        h('button', { class: 'linkish', onclick: function () { if (confirm('Remove the GitHub key from this browser?' + (changes().length ? '\n\nUnpublished changes stay saved in this browser.' : ''))) { store.del('token'); token = null; connectScreen(); } }, text: 'Disconnect' })));
    var main = h('main', { class: 'main', id: 'main' });
    var top = h('header', { class: 'topbar' },
      h('button', { class: 'menu-btn', 'aria-label': 'Menu', onclick: function () { document.body.classList.toggle('nav-open'); }, text: '☰' }),
      bar);
    app.appendChild(h('div', { class: 'shell' }, side, h('div', { class: 'content' }, top, main)));
    var parts = route.page.split(':');
    if (route.page === 'home') pageHome(main);
    else if (route.page === 'photos') pagePhotos(main);
    else if (parts[0] === 'data') pageData(main, parts[1]);
    else if (parts[0] === 'col' && route.item) pageItem(main, parts[1], route.item);
    else if (parts[0] === 'col') pageCollection(main, parts[1]);
    updateBar();
  }

  function pageHead(title, intro, extra) {
    return h('div', { class: 'page-head' }, h('div', {}, h('h1', { text: title }), intro ? h('p', { class: 'muted', text: intro }) : null), extra || null);
  }

  function pageHome(main) {
    var list = changes();
    main.appendChild(pageHead('Welcome', 'Choose what to edit on the left. Your edits are saved in this browser as you type; nothing changes on the website until you press Publish.'));
    var cards = h('div', { class: 'tiles' });
    NAV.slice(1).forEach(function (g) { g.items.forEach(function (it) {
      var i = navInfo(it), parts = i.page.split(':'), sub = '';
      if (parts[0] === 'col') sub = Object.keys(work.col[parts[1]]).length + ' pages';
      if (i.page === 'photos') sub = images.length + ' photos';
      cards.appendChild(h('button', { class: 'tile', onclick: function () { go(i.page); } }, h('span', { class: 'ico big', text: i.icon }), h('strong', { text: i.label }), sub ? h('span', { class: 'muted', text: sub }) : null));
    }); });
    main.appendChild(cards);
    var box = h('section', { class: 'panel' }, h('h2', { text: list.length ? 'Waiting to be published' : 'Everything is published' }));
    if (list.length) {
      box.appendChild(h('ul', { class: 'changes' }, list.map(function (x) {
        return h('li', {}, h('span', { class: 'tag ' + x.kind, text: { edit: 'Edited', new: 'New', delete: 'Deleted', upload: 'Photo' }[x.kind] }), x.label,
          x.kind !== 'upload' ? h('button', { class: 'linkish', onclick: function () { undo(x); }, text: 'Undo' }) : null);
      })));
      box.appendChild(h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: openPublish, text: 'Publish ' + list.length + ' change' + (list.length === 1 ? '' : 's') })));
    } else box.appendChild(h('p', { class: 'muted', text: 'The website matches what is in GitHub. Last publish: commit ' + base.commit.slice(0, 7) + '.' }));
    main.appendChild(box);
    main.appendChild(h('section', { class: 'panel subtle' }, h('h2', { text: 'Good to know' }), h('ul', { class: 'tips' },
      h('li', { text: 'After publishing, the website updates in about 2 minutes. Refresh the page to see it.' }),
      h('li', { text: 'Photos you upload are sent when you publish. Publish before closing the browser, or upload them again.' }),
      h('li', { text: 'Hymns are managed on hymns.gbmfamily.org, and the GBMSF pages on gbmsf.org. They each have their own console.' }),
      h('li', {}, 'Something wrong? Every publish is a commit, so it can be undone on GitHub. ', h('button', { class: 'linkish', onclick: function () { load().catch(function (e) { toast(friendly(e), 'error'); }); }, text: 'Reload from GitHub' }))
    )));
  }

  function undo(x) {
    Object.keys(S.data).forEach(function (k) { if (S.data[k].file === x.path) work.data[k] = clone(orig.data[k]); });
    Object.keys(S.collections).forEach(function (c) {
      if (x.path.indexOf(S.collections[c].dir + '/') === 0) {
        if (orig.col[c][x.path]) work.col[c][x.path] = clone(orig.col[c][x.path]); else delete work.col[c][x.path];
      }
    });
    changed(); render();
  }

  function pageData(main, key) {
    var sc = S.data[key];
    main.appendChild(pageHead(sc.title, sc.intro, viewLink(key === 'about' ? '/about/' : '/')));
    var form = h('div', { class: 'form' });
    if (sc.root === 'repeat') form.appendChild(repeatField({ k: '_root', l: sc.title, item: sc.item, fields: sc.fields }, { _root: work.data[key] }, function (v) { work.data[key] = v; }));
    else fields(form, sc.fields, work.data[key]);
    main.appendChild(form);
  }
  function viewLink(path) { return h('a', { class: 'btn ghost small', href: CFG.siteUrl + path, target: '_blank', rel: 'noopener', text: 'View on site ↗' }); }

  function pageCollection(main, c) {
    var sc = S.collections[c], items = work.col[c];
    main.appendChild(pageHead(sc.title, sc.intro, h('button', { class: 'btn primary', onclick: function () { newItem(c); }, text: '+ Add ' + sc.item })));
    var paths = Object.keys(items).sort(function (a, b) {
      var A = items[a].front, B = items[b].front;
      if (!!A.headquarters !== !!B.headquarters) return A.headquarters ? -1 : 1;
      return String(A[sc.nameKey] || a).localeCompare(String(B[sc.nameKey] || b));
    });
    var grid = h('div', { class: 'cards' });
    paths.forEach(function (p) {
      var f = items[p].front, status = !orig.col[c][p] ? 'new' : (mdKey(items[p]) !== mdKey(orig.col[c][p]) ? 'edit' : '');
      var img = f.banner || (f.pastor && f.pastor.photo) || '';
      grid.appendChild(h('button', { class: 'card', onclick: function () { go('col:' + c, { item: p }); } },
        thumb(img, f[sc.nameKey]),
        h('div', { class: 'card-body' },
          h('strong', { text: f[sc.nameKey] || '(no name)' }),
          h('span', { class: 'muted small', text: f.address || f.tagline || f.dates || p.split('/').pop() }),
          h('div', { class: 'badges' },
            f.headquarters ? h('span', { class: 'tag ok', text: 'Headquarters' }) : null,
            f.featured ? h('span', { class: 'tag ok', text: 'On home page' }) : null,
            f.external_url ? h('span', { class: 'tag', text: 'Own website' }) : null,
            status ? h('span', { class: 'tag ' + status, text: status === 'new' ? 'New' : 'Edited' }) : null))));
    });
    Object.keys(orig.col[c]).forEach(function (p) {
      if (!items[p]) grid.appendChild(h('div', { class: 'card deleted' }, h('div', { class: 'card-body' }, h('strong', { text: orig.col[c][p].front[sc.nameKey] || p }), h('span', { class: 'tag delete', text: 'Will be deleted' }),
        h('button', { class: 'linkish', onclick: function () { work.col[c][p] = clone(orig.col[c][p]); changed(); render(); }, text: 'Keep it' }))));
    });
    main.appendChild(grid);
  }

  function thumb(img, name) {
    var t = h('div', { class: 'thumb' }, img ? null : h('span', { text: String(name || '?').replace(/^GBM\s+/i, '').charAt(0) }));
    if (img) t.style.backgroundImage = 'url(' + JSON.stringify(imgSrc(img)) + ')';
    return t;
  }

  function newItem(c) {
    var sc = S.collections[c];
    var name = prompt('Name of the new ' + sc.item + ':');
    if (!name || !name.trim()) return;
    var slug = slugify(name), path = sc.dir + '/' + slug + '.md', n = 2;
    while (work.col[c][path] || orig.col[c][path] || base.entries[path]) { path = sc.dir + '/' + slug + '-' + n + '.md'; n++; }
    work.col[c][path] = { front: sc.blank(name.trim()), body: '' };
    changed();
    go('col:' + c, { item: path });
  }

  function pageItem(main, c, p) {
    var sc = S.collections[c], item = work.col[c][p];
    if (!item) { go('col:' + c); return; }
    var slug = p.split('/').pop().replace(/\.md$/, '');
    main.appendChild(h('button', { class: 'linkish back', onclick: function () { go('col:' + c); }, text: '← All ' + sc.title.toLowerCase() }));
    main.appendChild(pageHead(item.front[sc.nameKey] || '(no name)', p, orig.col[c][p] ? viewLink(sc.url.replace('{slug}', slug)) : null));
    var form = h('div', { class: 'form' });
    fields(form, sc.fields, item.front);
    form.appendChild(h('div', { class: 'field' }, h('label', { text: sc.bodyLabel }),
      markdownArea(item.body, function (v) { item.body = v; changed(); }),
      h('p', { class: 'help', text: 'Leave a blank line between paragraphs. **Two stars** for bold, [text](https://link) for a link.' })));
    form.appendChild(h('div', { class: 'danger-zone' },
      h('button', { class: 'btn danger', onclick: function () {
        if (!confirm('Delete "' + (item.front[sc.nameKey] || p) + '"? Its page will be removed from the website when you publish.')) return;
        delete work.col[c][p]; changed(); go('col:' + c);
      }, text: 'Delete this ' + sc.item })));
    main.appendChild(form);
  }

  function pagePhotos(main) {
    main.appendChild(pageHead('Photos', 'Photos already on the website. Upload new ones from any photo field; they are sent when you publish.'));
    var grid = h('div', { class: 'photos' });
    images.concat(Object.keys(uploads)).forEach(function (p) {
      grid.appendChild(h('figure', {}, h('img', { src: imgSrc('/' + p), alt: '', loading: 'lazy' }), h('figcaption', { text: p.replace('assets/img/', '') + (uploads[p] ? ' (not yet published)' : '') })));
    });
    main.appendChild(grid);
  }

  // ── Form fields ────────────────────────────────────────────
  function fields(container, defs, obj) {
    defs.forEach(function (f) { container.appendChild(field(f, obj)); });
  }
  function field(f, obj) {
    if (f.t === 'group') {
      if (!obj[f.k] || typeof obj[f.k] !== 'object') obj[f.k] = {};
      var fs = h('fieldset', { class: 'group' }, h('legend', { text: f.l }), f.h ? h('p', { class: 'help', text: f.h }) : null);
      var inner = h('div', { class: 'group-body' });
      fields(inner, f.fields, obj[f.k]);
      fs.appendChild(inner);
      return fs;
    }
    if (f.t === 'repeat') return repeatField(f, obj, function (v) { obj[f.k] = v; });
    if (f.t === 'list') return listField(f, obj);
    var id = 'f' + Math.random().toString(36).slice(2, 9);
    var wrap = h('div', { class: 'field' + (f.t === 'bool' ? ' bool' : '') });
    var val = obj[f.k];
    function set(v) { obj[f.k] = v; changed(); }
    if (f.t === 'bool') {
      wrap.appendChild(h('label', { class: 'switch', for: id }, h('input', { type: 'checkbox', id: id, checked: !!val, onchange: function (e) { set(e.target.checked); } }), h('span', { class: 'knob' }), f.l));
    } else {
      wrap.appendChild(h('label', { for: id, text: f.l + (f.req ? ' *' : '') }));
      if (f.t === 'textarea') wrap.appendChild(h('textarea', { id: id, rows: 3, value: val == null ? '' : String(val), oninput: function (e) { set(e.target.value); } }));
      else if (f.t === 'markdown') wrap.appendChild(markdownArea(val, set, id));
      else if (f.t === 'html') wrap.appendChild(h('textarea', { id: id, rows: 3, class: 'mono', value: val == null ? '' : String(val), spellcheck: 'false', oninput: function (e) {
        var v = e.target.value.trim(); set(v); e.target.classList.toggle('bad', !!v && !/^<iframe[\s\S]*<\/iframe>$/i.test(v));
      } }));
      else if (f.t === 'image') wrap.appendChild(imageField(id, val, set));
      else wrap.appendChild(h('input', { id: id, type: f.t === 'url' ? 'url' : 'text', value: val == null ? '' : String(val), placeholder: f.t === 'url' ? 'https://' : '', oninput: function (e) { set(e.target.value); } }));
    }
    if (f.h) wrap.appendChild(h('p', { class: 'help', text: f.h }));
    return wrap;
  }
  function markdownArea(val, set, id) {
    var ta = h('textarea', { id: id, rows: 8, class: 'tall', value: val || '', oninput: function (e) { set(e.target.value); autosize(e.target); } });
    setTimeout(function () { autosize(ta); }, 0);
    return ta;
  }
  function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 4, 700) + 'px'; }

  function listField(f, obj) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = obj[f.k] ? [String(obj[f.k])] : [];
    var arr = obj[f.k];
    var fs = h('fieldset', { class: 'group' }, h('legend', { text: f.l }), f.h ? h('p', { class: 'help', text: f.h }) : null);
    var listEl = h('div', { class: 'list' });
    function draw() {
      listEl.innerHTML = '';
      arr.forEach(function (v, i) {
        var input = f.long ? h('textarea', { rows: 2, value: v || '', oninput: function (e) { arr[i] = e.target.value; changed(); } }) : h('input', { type: 'text', value: v || '', oninput: function (e) { arr[i] = e.target.value; changed(); } });
        listEl.appendChild(h('div', { class: 'list-row' }, input, moveBtns(arr, i, draw)));
      });
      listEl.appendChild(h('button', { class: 'btn ghost small', onclick: function () { arr.push(''); changed(); draw(); var ins = listEl.querySelectorAll('input,textarea'); if (ins.length) ins[ins.length - 1].focus(); }, text: '+ Add ' + (f.item || 'line').toLowerCase() }));
    }
    draw();
    fs.appendChild(listEl);
    return fs;
  }
  function moveBtns(arr, i, redraw) {
    return h('div', { class: 'row-tools' },
      h('button', { class: 'icon-btn', title: 'Move up', 'aria-label': 'Move up', disabled: i === 0, onclick: function () { var t = arr[i - 1]; arr[i - 1] = arr[i]; arr[i] = t; changed(); redraw(); }, text: '↑' }),
      h('button', { class: 'icon-btn', title: 'Move down', 'aria-label': 'Move down', disabled: i === arr.length - 1, onclick: function () { var t = arr[i + 1]; arr[i + 1] = arr[i]; arr[i] = t; changed(); redraw(); }, text: '↓' }),
      h('button', { class: 'icon-btn del', title: 'Remove', 'aria-label': 'Remove', onclick: function () { if (!confirm('Remove this?')) return; arr.splice(i, 1); changed(); redraw(); }, text: '✕' }));
  }
  function repeatField(f, obj, setArr) {
    if (!Array.isArray(obj[f.k])) { obj[f.k] = []; setArr(obj[f.k]); }
    var arr = obj[f.k];
    var fs = h('fieldset', { class: 'group repeat' }, h('legend', { text: f.l }), f.h ? h('p', { class: 'help', text: f.h }) : null);
    var listEl = h('div', { class: 'repeat-list' });
    function title(it, i) { var first = f.fields[0].k; return (it && (it[first] || it.name || it.title)) || (f.item + ' ' + (i + 1)); }
    function draw() {
      listEl.innerHTML = '';
      arr.forEach(function (it, i) {
        if (!it || typeof it !== 'object') arr[i] = it = {};
        var body = h('div', { class: 'repeat-body' });
        fields(body, f.fields, it);
        var det = h('details', { class: 'repeat-item', open: arr.length <= 3 || it._open },
          h('summary', {}, h('span', { class: 'repeat-title', text: title(it, i) }), moveBtns(arr, i, draw)), body);
        det.addEventListener('toggle', function () { Object.defineProperty(it, '_open', { value: det.open, enumerable: false, configurable: true, writable: true }); });
        listEl.appendChild(det);
      });
      listEl.appendChild(h('button', { class: 'btn ghost small', onclick: function () { var it = {}; Object.defineProperty(it, '_open', { value: true, enumerable: false, configurable: true, writable: true }); arr.push(it); changed(); draw(); }, text: '+ Add ' + (f.item || 'item').toLowerCase() }));
    }
    draw();
    fs.appendChild(listEl);
    return fs;
  }

  function imgSrc(p) {
    if (!p) return '';
    var rel = String(p).replace(/^\//, '');
    if (uploads[rel]) return uploads[rel].dataUrl;
    if (/^https?:/.test(p)) return p;
    var rc = repoCfg();
    if (base && base.entries[rel]) return 'https://raw.githubusercontent.com/' + rc.owner + '/' + rc.repo + '/' + base.commit + '/' + rel.split('/').map(encodeURIComponent).join('/');
    return '..' + (p.charAt(0) === '/' ? p : '/' + p);
  }
  function imageField(id, val, set) {
    var listId = id + '-list';
    var prev = h('div', { class: 'img-prev' });
    var input = h('input', { id: id, type: 'text', list: listId, value: val || '', placeholder: '/assets/img/…', oninput: function (e) { set(e.target.value.trim()); draw(); } });
    function draw() { var v = input.value.trim(); prev.innerHTML = ''; if (v) { var im = h('img', { src: imgSrc(v), alt: '' }); im.addEventListener('error', function () { var local = '..' + (v.charAt(0) === '/' ? v : '/' + v); if (im.getAttribute('src') !== local) im.src = local; }, { once: true }); prev.appendChild(im); } prev.classList.toggle('empty', !v); }
    var file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'hidden', onchange: function (e) {
      var f = e.target.files[0]; if (!f) return;
      shrink(f).then(function (r) {
        var name = slugify(f.name.replace(/\.[^.]+$/, '')) + '-' + Date.now().toString(36) + '.' + r.ext;
        var path = CFG.uploadDir + '/' + name;
        uploads[path] = { b64: r.b64, dataUrl: r.dataUrl };
        input.value = '/' + path; set(input.value); draw();
        toast('Photo ready. It will be uploaded when you publish.');
      }, function () { toast('That photo could not be read.', 'error'); });
    }});
    var dl = h('datalist', { id: listId }, images.map(function (p) { return h('option', { value: '/' + p }); }));
    draw();
    return h('div', { class: 'img-field' }, prev, h('div', { class: 'img-controls' }, input, dl,
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost small', type: 'button', onclick: function () { file.click(); }, text: 'Upload photo' }),
        h('button', { class: 'btn ghost small', type: 'button', onclick: function () { input.value = ''; set(''); draw(); }, text: 'Clear' })), file));
  }
  // Resize big photos to at most 1600px wide (JPEG) so pages stay fast
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = reject;
      fr.onload = function () {
        var img = new Image();
        img.onerror = reject;
        img.onload = function () {
          var max = 1600, w = img.naturalWidth, hgt = img.naturalHeight;
          var keepPng = file.type === 'image/png' && w <= max;
          if (keepPng || (w <= max && file.size < 400000 && file.type === 'image/jpeg')) {
            var d = fr.result; resolve({ dataUrl: d, b64: d.split(',')[1], ext: keepPng ? 'png' : 'jpg' }); return;
          }
          var s = Math.min(1, max / w), cv = document.createElement('canvas');
          cv.width = Math.round(w * s); cv.height = Math.round(hgt * s);
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
          var out = cv.toDataURL('image/jpeg', 0.85);
          resolve({ dataUrl: out, b64: out.split(',')[1], ext: 'jpg' });
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  // ── Publish dialog ─────────────────────────────────────────
  function openPublish() {
    var list = changes();
    if (!list.length) return;
    var msg = h('input', { type: 'text', value: list.length === 1 ? 'Update ' + list[0].label : 'Update ' + list.length + ' items from the console' });
    var dlg = h('div', { class: 'modal-back', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Publish' },
      h('div', { class: 'modal' },
        h('h2', { text: 'Publish to the website' }),
        h('ul', { class: 'changes' }, list.map(function (x) { return h('li', {}, h('span', { class: 'tag ' + x.kind, text: { edit: 'Edited', new: 'New', delete: 'Deleted', upload: 'Photo' }[x.kind] }), x.label); })),
        h('label', { text: 'Short note (saved in the history)' }), msg,
        h('div', { class: 'row end' },
          h('button', { class: 'btn ghost', onclick: function () { dlg.remove(); }, text: 'Cancel' }),
          h('button', { class: 'btn primary', onclick: function (e) {
            var b = e.target; b.disabled = true; b.textContent = 'Publishing…';
            publish(msg.value.trim() || 'Update from the console').then(function () {
              dlg.remove(); toast('Published. The website updates in about 2 minutes.', 'ok');
            }, function (err) {
              b.disabled = false; b.textContent = 'Try again';
              toast(err.status === 'clash' ? err.message : friendly(err), 'error');
            });
          }, text: 'Publish now' }))));
    document.body.appendChild(dlg);
    msg.focus();
  }

  window.addEventListener('beforeunload', function (e) {
    if (work && Object.keys(uploads).length && changes().some(function (x) { return x.kind === 'upload'; })) { e.preventDefault(); e.returnValue = ''; }
  });

  // ── Start ──────────────────────────────────────────────────
  if (!window.jsyaml) { app.textContent = 'The console could not load (js-yaml missing).'; return; }
  token = store.get('token');
  if (token) load().catch(function (e) {
    if (e.status === 401) { store.del('token'); token = null; }
    connectScreen(friendly(e));
  });
  else connectScreen();
})();
