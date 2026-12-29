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
    if (/workflow/i.test(e.message || '')) return 'GitHub refused because this update changes the build settings (.github/workflows). Edit the key at github.com/settings/personal-access-tokens, add "Workflows: Read and write" for this repository, then try again.';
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
  var siteVersion = { version: '0.0.0', installed: [] };
  var emptyRepo = false;
  var pendingUpdate = null; // { pkg, rows, fileName }

  function emptyState() { var o = { data: {}, col: {} }; Object.keys(S.collections).forEach(function (c) { o.col[c] = {}; }); return o; }

  function load() {
    var rc = repoCfg();
    app.innerHTML = '';
    app.appendChild(h('div', { class: 'loading' }, h('div', { class: 'spinner' }), h('p', { text: 'Loading the site content from GitHub…' })));
    return gh('GET', '/{repo}').then(function (repo) {
      if (!repo.permissions || !repo.permissions.push) {
        var e = new Error('This key can read the repository but cannot publish. Give it "Contents: Read and write".'); throw e;
      }
      return gh('GET', '/{repo}/git/ref/heads/' + encodeURIComponent(rc.branch)).catch(function (e) {
        if (e.status !== 404 && e.status !== 409) throw e;
        // Empty repository: make a first commit so there is something to build on
        return gh('PUT', '/{repo}/contents/site-version.json', {
          message: 'Start the site', branch: rc.branch,
          content: btoa(serializeJson({ version: '0.0.0', installed: [] }))
        }).then(function () { emptyRepo = true; return gh('GET', '/{repo}/git/ref/heads/' + encodeURIComponent(rc.branch)); });
      });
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
        if (p === 'site-version.json') return true;
        if (Object.keys(S.data).some(function (k) { return S.data[k].file === p; })) return true;
        return Object.keys(S.collections).some(function (c) { var d = S.collections[c].dir + '/'; return p.indexOf(d) === 0 && /\.md$/.test(p) && p.slice(d.length).indexOf('/') === -1; });
      });
      return Promise.all(wanted.map(function (p) {
        return gh('GET', '/{repo}/git/blobs/' + b.entries[p]).then(function (blob) { return [p, b64ToText(blob.content)]; });
      }));
    }).then(function (files) {
      siteVersion = { version: '0.0.0', installed: [] };
      var o = emptyState();
      var problems = [];
      files.forEach(function (f) {
        var p = f[0], text = f[1];
        try {
          if (p === 'site-version.json') { siteVersion = JSON.parse(text); return; }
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
      if (emptyRepo || !Object.keys(o.col.assemblies).length && !siteVersion.installed.length) route = { page: 'updates' };
      emptyRepo = false;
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
  function changed() { saveDraft(); updateBar(); if (refreshPost) refreshPost(); }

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
    { group: 'Blog', items: [{ page: 'col:posts' }] },
    { group: 'Programmes', items: [{ page: 'data:weekly_schedule' }, { page: 'col:programmes' }, { page: 'data:calendar' }] },
    { group: 'Church', items: [{ page: 'col:assemblies' }, { page: 'col:fellowships' }, { page: 'data:leadership' }, { page: 'col:people' }] },
    { group: 'Website', items: [{ page: 'data:settings' }, { page: 'photos', label: 'Photos', icon: '🖼️' }, { page: 'updates', label: 'Updates', icon: '⬆️' }] }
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
    var list = changes(), n = list.length, quiet = onlyDrafts(list);
    bar.querySelector('.count').textContent = n ? n + (quiet ? ' unsaved draft change' : ' unpublished change') + (n === 1 ? '' : 's') : 'All changes published';
    bar.querySelector('.publish').textContent = quiet ? 'Save draft' : 'Publish';
    bar.querySelector('.publish').disabled = !n;
    bar.classList.toggle('dirty', !!n);
  }

  function render() {
    refreshPost = null;
    app.innerHTML = '';
    var rc = repoCfg();
    bar = h('div', { class: 'pubbar' },
      h('span', { class: 'count' }),
      h('button', { class: 'btn ghost small', onclick: function () { go('home'); }, text: 'Review' }),
      h('button', { class: 'btn primary publish', onclick: function () { openPublish(); }, text: 'Publish' }));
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
    else if (route.page === 'updates') pageUpdates(main);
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
      if (parts[0] === 'col') sub = parts[1] === 'posts' ? postCounts() : Object.keys(work.col[parts[1]]).length + ' pages';
      if (i.page === 'photos') sub = images.length + ' photos';
      if (i.page === 'updates') sub = 'Version ' + siteVersion.version;
      cards.appendChild(h('button', { class: 'tile', onclick: function () { go(i.page); } }, h('span', { class: 'ico big', text: i.icon }), h('strong', { text: i.label }), sub ? h('span', { class: 'muted', text: sub }) : null));
    }); });
    main.appendChild(cards);
    var box = h('section', { class: 'panel' }, h('h2', { text: list.length ? 'Waiting to be published' : 'Everything is published' }));
    if (list.length) {
      box.appendChild(h('ul', { class: 'changes' }, list.map(function (x) {
        return h('li', {}, h('span', { class: 'tag ' + x.kind, text: { edit: 'Edited', new: 'New', delete: 'Deleted', upload: 'Photo' }[x.kind] }), x.label, effectTag(x),
          x.kind !== 'upload' ? h('button', { class: 'linkish', onclick: function () { undo(x); }, text: 'Undo' }) : null);
      })));
      box.appendChild(h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: function () { openPublish(); }, text: onlyDrafts(list) ? 'Save drafts' : 'Publish ' + list.length + ' change' + (list.length === 1 ? '' : 's') })));
    } else box.appendChild(h('p', { class: 'muted', text: 'The website matches what is in GitHub. Last publish: commit ' + base.commit.slice(0, 7) + '.' }));
    main.appendChild(box);
    main.appendChild(h('section', { class: 'panel subtle' }, h('h2', { text: 'Good to know' }), h('ul', { class: 'tips' },
      h('li', { text: 'After publishing, the website updates in about 2 minutes. Refresh the page to see it.' }),
      h('li', { text: 'Photos you upload are sent when you publish. Publish before closing the browser, or upload them again.' }),
      h('li', { text: 'Hymns are managed on hymns.gbmfamily.org, the devotions on dailygrace.gbmfamily.org, and the GBMSF pages on gbmsf.org. They each have their own console.' }),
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
    main.appendChild(pageHead(sc.title, sc.intro, viewLink(key === 'about' ? '/about/' : key === 'calendar' ? '/calendar/' : '/')));
    var form = h('div', { class: 'form' });
    if (sc.root === 'repeat') form.appendChild(repeatField({ k: '_root', l: sc.title, item: sc.item, fields: sc.fields, title: sc.itemTitle }, { _root: work.data[key] }, function (v) { work.data[key] = v; }));
    else fields(form, sc.fields, work.data[key]);
    main.appendChild(form);
  }
  function viewLink(path) { return h('a', { class: 'btn ghost small', href: CFG.siteUrl + path, target: '_blank', rel: 'noopener', text: 'View on site ↗' }); }

  function pageCollection(main, c) {
    var sc = S.collections[c], items = work.col[c];
    main.appendChild(pageHead(sc.title, sc.intro, h('button', { class: 'btn primary', onclick: function () { newItem(c); }, text: '+ Add ' + sc.item })));
    var model = c === 'people' ? peopleModel() : null;
    if (c === 'people') main.appendChild(peopleListTools(model));
    var paths = Object.keys(items).sort(function (a, b) {
      var A = items[a].front, B = items[b].front;
      if (!!A.headquarters !== !!B.headquarters) return A.headquarters ? -1 : 1;
      if (c === 'posts') { if (isLive(A) !== isLive(B)) return isLive(A) ? 1 : -1; var da = postDate(a, A), db = postDate(b, B); if (da !== db) return da < db ? 1 : -1; }
      if (c === 'programmes') { var wa = whenSort(A), wb = whenSort(B); if (wa !== wb) return wa < wb ? 1 : -1; }
      return String(A[sc.nameKey] || a).localeCompare(String(B[sc.nameKey] || b));
    });
    var grid = h('div', { class: 'cards' });
    paths.forEach(function (p) {
      var f = items[p].front, status = !orig.col[c][p] ? 'new' : (mdKey(items[p]) !== mdKey(orig.col[c][p]) ? 'edit' : '');
      var img = f.banner || f.photo || (c === 'posts' && f.image) || (f.pastor && (f.pastor.photo || (f.pastor.person && (personFront(f.pastor.person) || {}).photo))) || '';
      var pm = model ? model.people[slugOf(p)] : null;
      grid.appendChild(h('button', { class: 'card', 'data-search': pm ? pm.search + ' ' + String(f.name || '').toLowerCase() : null, onclick: function () { go('col:' + c, { item: p }); } },
        thumb(img, f[sc.nameKey]),
        h('div', { class: 'card-body' },
          h('strong', { text: f[sc.nameKey] || '(no name)' }),
          h('span', { class: 'muted small', text: pm ? (pm.primary || (pm.assembly ? 'Worships at ' + pm.assembly.short : 'No position yet')) : c === 'posts' ? [f.topic, isLive(f) ? longDate(postDate(p, f)) : ''].filter(Boolean).join(' · ') || 'No topic yet' : f.address || f.tagline || whenText(f) || f.dates || p.split('/').pop() }),
          h('div', { class: 'badges' },
            c === 'posts' ? postTag(p) : null,
            f.headquarters ? h('span', { class: 'tag ok', text: 'Headquarters' }) : null,
            f.major ? h('span', { class: 'tag major', text: 'Major' }) : null,
            f.featured ? h('span', { class: 'tag ok', text: 'On home page' }) : null,
            f.external_url ? h('span', { class: 'tag', text: 'Own website' }) : null,
            pm && pm.pastor ? h('span', { class: 'tag', text: 'Pastor' }) : null,
            pm && pm.status !== 'active' ? h('span', { class: 'tag st-content', text: pm.status === 'late' ? 'Late' : 'Retired' }) : null,
            status ? h('span', { class: 'tag ' + status, text: status === 'new' ? 'New' : 'Edited' }) : null))));
    });
    Object.keys(orig.col[c]).forEach(function (p) {
      if (!items[p]) grid.appendChild(h('div', { class: 'card deleted' }, h('div', { class: 'card-body' }, h('strong', { text: orig.col[c][p].front[sc.nameKey] || p }), h('span', { class: 'tag delete', text: 'Will be deleted' }),
        h('button', { class: 'linkish', onclick: function () { work.col[c][p] = clone(orig.col[c][p]); changed(); render(); }, text: 'Keep it' }))));
    });
    main.appendChild(grid);
  }

  function whenSort(f) { var w = Array.isArray(f.when) ? f.when.filter(function (x) { return x && x.start; }).map(function (x) { return String(CalCore ? CalCore.toISO(x.start) : x.start); }).sort() : []; return w[0] ? '1' + w[0] : '0'; }
  function whenText(f) {
    if (!CalCore || !Array.isArray(f.when) || !f.when.length) return '';
    var w = f.when.filter(function (x) { return x && x.start; }).map(function (x) { return CalCore.toISO(x.start); }).sort();
    if (!w.length) return '';
    return (f.when.length > 1 ? f.when.length + ' dates from ' : '') + CalCore.rangeLabel(w[0], w[0]);
  }
  function thumb(img, name) {
    var t = h('div', { class: 'thumb' }, img ? null : h('span', { text: String(name || '?').replace(/^GBM\s+/i, '').charAt(0) }));
    if (img) t.style.backgroundImage = 'url(' + JSON.stringify(imgSrc(img)) + ')';
    return t;
  }

  function newItem(c) {
    var sc = S.collections[c];
    var name = prompt((c === 'posts' ? 'Title of the new ' : 'Name of the new ') + sc.item + ':');
    if (!name || !name.trim()) return;
    var slug = slugify(name), path = sc.dir + '/' + slug + '.md', n = 2;
    if (c === 'posts') path = newPostPath(slug);
    else while (work.col[c][path] || orig.col[c][path] || base.entries[path]) { path = sc.dir + '/' + slug + '-' + n + '.md'; n++; }
    work.col[c][path] = { front: sc.blank(name.trim()), body: '' };
    changed();
    go('col:' + c, { item: path });
  }

  function pageItem(main, c, p) {
    var sc = S.collections[c], item = work.col[c][p];
    if (!item) { go('col:' + c); return; }
    var slug = c === 'posts' ? postSlug(p, item.front) : p.split('/').pop().replace(/\.md$/, '');
    main.appendChild(h('button', { class: 'linkish back', onclick: function () { go('col:' + c); }, text: c === 'posts' ? '← All posts' : '← All ' + sc.title.toLowerCase() }));
    main.appendChild(pageHead(item.front[sc.nameKey] || '(no name)', p, orig.col[c][p] && (c !== 'posts' || isLive(orig.col[c][p].front)) ? viewLink(sc.url.replace('{slug}', slug)) : null));
    var form = h('div', { class: 'form' });
    var cut = c === 'programmes' && CalCore ? sc.fields.map(function (f) { return f.k; }).indexOf('banner') : -1;
    if (cut > 0) {
      fields(form, sc.fields.slice(0, cut), item.front);
      form.appendChild(calendarPreview(item, p));
      fields(form, sc.fields.slice(cut), item.front);
    } else fields(form, sc.fields, item.front);
    if (c === 'posts') main.appendChild(postPanel(item, p));
    if (c === 'people') main.appendChild(personPanel(slug));
    if (c === 'assemblies') form.appendChild(assemblyPeoplePanel(slug));
    if (c === 'fellowships') form.appendChild(fellowshipPeoplePanel(slug));
    form.appendChild(h('div', { class: 'field' }, h('label', { text: sc.bodyLabel }),
      c === 'posts' ? postEditor(item) : markdownArea(item.body, function (v) { item.body = v; changed(); }),
      h('p', { class: 'help', text: (c === 'posts' ? 'Use the buttons above, or type: ## for a heading, > for a scripture. ' : '') + 'Leave a blank line between paragraphs. **Two stars** for bold, [text](https://link) for a link.' })));
    if (sc.moreFields) fields(form, sc.moreFields, item.front);
    form.appendChild(h('div', { class: 'danger-zone' },
      h('button', { class: 'btn danger', onclick: function () {
        var refs = c === 'people' ? PeopleCore.references(slug, peopleInput()).concat(Object.keys(work.col.posts).filter(function (q) { return work.col.posts[q].front.by === slug; }).map(function (q) { return 'the blog post "' + work.col.posts[q].front.title + '"'; })) : [];
        if (!confirm('Delete "' + (item.front[sc.nameKey] || p) + '"? Its page will be removed from the website when you publish.' + (refs.length ? '\n\nThey are also taken off: ' + refs.join(', ') + '.' : '') + (c === 'posts' && !isLive((orig.col[c][p] || item).front) ? '\n\nThis draft was never on the website. Its words will be gone.' : ''))) return;
        if (c === 'people') unlinkPerson(slug);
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
    defs.forEach(function (f) {
      if (f.show && !f.show(obj)) return;
      container.appendChild(field(f, obj));
    });
  }
  // Re-draw the page after a choice that shows or hides other fields
  function redraw() {
    var y = window.scrollY;
    render();
    window.scrollTo(0, y);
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
    if (f.t === 'assemblies') return assembliesField(f, obj);
    if (f.t === 'person') return personField(f, obj);
    var id = 'f' + Math.random().toString(36).slice(2, 9);
    var wrap = h('div', { class: 'field' + (f.t === 'bool' ? ' bool' : '') });
    var val = obj[f.k];
    function set(v) { obj[f.k] = v; changed(); if (f.rerender) redraw(); }
    if (f.t === 'bool') {
      wrap.appendChild(h('label', { class: 'switch', for: id }, h('input', { type: 'checkbox', id: id, checked: !!val, onchange: function (e) { set(e.target.checked); } }), h('span', { class: 'knob' }), f.l));
    } else {
      wrap.appendChild(h('label', { for: id, text: f.l + (f.req ? ' *' : '') }));
      if (f.t === 'textarea') wrap.appendChild(h('textarea', { id: id, rows: 3, value: val == null ? '' : String(val), oninput: function (e) { set(e.target.value); } }));
      else if (f.t === 'markdown') wrap.appendChild(markdownArea(val, set, id));
      else if (f.t === 'html') wrap.appendChild(h('textarea', { id: id, rows: 3, class: 'mono', value: val == null ? '' : String(val), spellcheck: 'false', oninput: function (e) {
        var v = e.target.value.trim(); set(v); e.target.classList.toggle('bad', !!v && !/^<iframe[\s\S]*<\/iframe>$/i.test(v));
      } }));
      else if (f.t === 'slug') wrap.appendChild(slugField(id, obj));
      else if (f.t === 'image') wrap.appendChild(imageField(id, val, set));
      else if (f.t === 'select') {
        var opts = typeof f.options === 'function' ? f.options() : f.options;
        if (val == null || val === '') val = f.dflt != null ? f.dflt : '';
        var sel = h('select', { id: id, onchange: function (e) { set(e.target.value); } }, opts.map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
        if (val !== '' && !opts.some(function (o) { return o[0] === val; })) sel.appendChild(h('option', { value: val, text: val + ' (not in the list)' }));
        sel.value = val;
        wrap.appendChild(sel);
      }
      else if (f.t === 'date') wrap.appendChild(h('input', { id: id, type: 'date', value: val == null ? '' : CalCore.toISO(val), onchange: function (e) {
        set(e.target.value);
        if (f.k === 'start' && e.target.value && (!obj.end || obj.end < e.target.value)) { obj.end = e.target.value; redraw(); }
      } }));
      else if (f.t === 'time') wrap.appendChild(h('input', { id: id, type: 'time', value: val == null ? '' : CalCore.toTime(val), onchange: function (e) { set(e.target.value); } }));
      else if (f.t === 'location') wrap.appendChild(locationField(id, f, val, set));
      else if (f.t === 'place') wrap.appendChild(placeField(id, val, set));
      else if (f.t === 'assembly') wrap.appendChild(h('select', { id: id, onchange: function (e) { set(e.target.value); } }, h('option', { value: '', text: 'Not set' }),
        assemblyList().map(function (a) { return h('option', { value: a.slug, text: a.name, selected: a.slug === val }); }),
        val && !assemblyList().some(function (a) { return a.slug === val; }) ? h('option', { value: val, text: val + ' (no longer exists: choose again)', selected: true }) : null));
      else if (f.t === 'year') wrap.appendChild(h('input', { id: id, type: 'text', inputmode: 'numeric', maxlength: 4, class: 'year-input', placeholder: 'e.g. ' + new Date().getFullYear(), value: val == null ? '' : String(val), oninput: function (e) {
        var v = e.target.value.replace(/\D/g, '').slice(0, 4); if (v !== e.target.value) e.target.value = v;
        obj[f.k] = v.length === 4 ? Number(v) : v; changed(); e.target.classList.toggle('bad', !!v && v.length !== 4);
      } }));
      else if (f.t === 'suggest') {
        var dlId = id + '-dl';
        wrap.appendChild(h('input', { id: id, type: 'text', list: dlId, value: val == null ? '' : String(val), oninput: function (e) { set(e.target.value); } }));
        wrap.appendChild(h('datalist', { id: dlId }, suggestions(f).map(function (v) { return h('option', { value: v }); })));
      }
      else if (f.idKey) wrap.appendChild(h('input', { id: id, type: 'text', value: val == null ? '' : String(val), oninput: function (e) {
        // A saved location or group keeps the code it got from its first name,
        // so programmes that use it still find it after a rename.
        if (!obj[f.idKey] || obj._autoId) { obj[f.idKey] = CalCore.slugify(e.target.value); Object.defineProperty(obj, '_autoId', { value: true, enumerable: false, configurable: true, writable: true }); }
        set(e.target.value);
      } }));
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
    function title(it, i) { if (f.title) return f.title(it, i); var first = f.fields[0].k; return (it && (it[first] || it.name || it.title)) || (f.item + ' ' + (i + 1)); }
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

  // ── People (release 1.3.0) ─────────────────────────────────
  // Who leads a place now is chosen on the place (assembly pastor,
  // fellowship leaders, National leadership); everything else lives on
  // the person. assets/js/people-core.js connects them, here and on the site.
  var PeopleCore = window.GBMPeople;
  var HONOR = { pastor: 'Pastor', pst: 'Pastor', rev: 'Rev.', reverend: 'Rev.', dr: 'Dr.', dcn: 'Deacon', deacon: 'Deacon', dcns: 'Deaconess', deaconess: 'Deaconess', bro: 'Bro.', brother: 'Bro.', sis: 'Sis.', sister: 'Sis.', elder: 'Elder', evang: 'Evangelist', evangelist: 'Evangelist', mr: 'Mr.', mrs: 'Mrs.', miss: 'Miss', prof: 'Prof.' };
  function slugOf(p) { return String(p || '').split('/').pop().replace(/\.md$/, ''); }
  function peopleInput() {
    function col(c) { return Object.keys(work.col[c] || {}).map(function (p) { return { slug: slugOf(p), front: work.col[c][p].front || {}, body: work.col[c][p].body || '' }; }); }
    return { people: col('people'), assemblies: col('assemblies'), fellowships: col('fellowships'), leadership: Array.isArray(work.data.leadership) ? work.data.leadership : [] };
  }
  function peopleModel() { return PeopleCore.build(peopleInput()); }
  function personPath(slug) { return S.collections.people.dir + '/' + slug + '.md'; }
  function personFront(slug) { var it = work && work.col.people && work.col.people[personPath(slug)]; return it ? it.front || (it.front = {}) : null; }
  function personName(slug) { var f = personFront(slug); return f ? PeopleCore.display({ name: f.name || slug, title: f.honorific }) : slug + ' (not in People)'; }
  function placeName(at) {
    at = String(at || '');
    if (at.toLowerCase() === 'national') return 'National';
    var m = at.match(/^(assembly|fellowship):(.+)$/);
    if (!m) return at;
    var it = work.col[m[1] === 'assembly' ? 'assemblies' : 'fellowships'][(m[1] === 'assembly' ? '_assemblies/' : '_fellowships/') + m[2] + '.md'];
    return it ? String(it.front.name || m[2]).replace(/^GBM\s+/i, '') : m[2] + ' (no longer exists)';
  }
  function roleWords() {
    var out = [];
    Object.keys(work.col.people || {}).forEach(function (p) { (work.col.people[p].front.roles || []).forEach(function (r) { if (r && r.title) out.push(String(r.title)); }); });
    Object.keys(work.col.fellowships || {}).forEach(function (p) { (work.col.fellowships[p].front.leadership || []).forEach(function (r) { if (r && r.role) out.push(String(r.role)); }); });
    return out;
  }
  function peopleList() {
    return Object.keys(work.col.people || {}).map(function (p) { var f = work.col.people[p].front || {}; return { slug: slugOf(p), f: f, name: String(f.name || slugOf(p)) }; })
      .sort(function (a, b) { return PeopleCore.norm(a.name).localeCompare(PeopleCore.norm(b.name)); });
  }
  // A new person from a typed name ("Pst. Adeniyi" → title Pastor, name Adeniyi)
  function createPerson(typed, extra) {
    var words = String(typed || '').trim().split(/\s+/), honorific = '';
    var first = (words[0] || '').toLowerCase().replace(/\./g, '');
    if (words.length > 1 && HONOR[first]) { honorific = HONOR[first]; words.shift(); }
    var name = words.join(' ');
    if (!name) return '';
    var slug = slugify(name), path = personPath(slug), n = 2;
    while (work.col.people[path] || orig.col.people[path] || base.entries[path]) { path = personPath(slug + '-' + n); n++; }
    var front = { name: name, status: 'active' };
    if (honorific) front.honorific = honorific;
    if (/^(Pastor|Rev\.)$/.test(honorific)) front.pastor = true;
    if (extra && extra.photo) front.photo = extra.photo;
    if (extra && extra.phone) front.phone = String(extra.phone);
    work.col.people[path] = { front: front, body: '' };
    toast((honorific ? honorific + ' ' : '') + name + ' added to People. Add their photo and profile there.');
    return slugOf(path);
  }
  // Someone leaves a place: keep it in their timeline as a past position
  function handover(kind, obj, old, now) {
    var f = personFront(old); if (!f) return;
    var year = new Date().getFullYear();
    var at = kind === 'national' ? 'national' : kind + ':' + slugOf(route.item);
    var title = kind === 'assembly' ? 'Assembly Pastor' : kind === 'fellowship' ? (obj.role || 'Leader') : (obj.title || 'National leadership');
    var span = obj.since ? obj.since + '–' + year : 'until ' + year;
    if (!confirm(personName(old) + ' is no longer ' + title + (kind === 'national' ? '' : ' of ' + placeName(at)) + '?\n\nOK = add "' + title + ', ' + placeName(at) + ', ' + span + '" to their past positions (it shows in their timeline and as a past leader).\nCancel = just change it (use this to correct a mistake).')) return;
    if (!Array.isArray(f.roles)) f.roles = [];
    var r = { title: title, at: at, to: year };
    if (obj.since) r.from = obj.since;
    f.roles.push(r);
    if (now) obj.since = year; else delete obj.since;
    toast('Added to ' + personName(old) + '\'s past positions. Check the years on their page in People.');
  }
  function personField(f, obj) {
    var id = 'f' + Math.random().toString(36).slice(2, 9);
    var val = String(obj[f.k] || '');
    var wrap = h('div', { class: 'field person-field' }, h('label', { for: id, text: f.l }));
    var list = peopleList();
    function opts(filter) { return list.filter(filter).map(function (x) { return h('option', { value: x.slug, text: PeopleCore.display({ name: x.name, title: x.f.honorific }) }); }); }
    var act = function (x) { return (x.f.status || 'active') === 'active'; };
    var sel = h('select', { id: id },
      h('option', { value: '', text: f.none || 'Choose a person…' }),
      h('optgroup', { label: 'Pastors' }, opts(function (x) { return act(x) && x.f.pastor; })),
      h('optgroup', { label: 'Others' }, opts(function (x) { return act(x) && !x.f.pastor; })),
      h('optgroup', { label: 'Retired' }, opts(function (x) { return x.f.status === 'retired'; })),
      h('optgroup', { label: 'Late' }, opts(function (x) { return x.f.status === 'late'; })),
      h('option', { value: '__new', text: '+ Add a new person…' }));
    if (val && !personFront(val)) sel.appendChild(h('option', { value: val, text: val + ' (not in People: choose again)' }));
    sel.value = val;
    function change(v) {
      var old = String(obj[f.k] || '');
      if (old && old !== v && f.handover && personFront(old)) handover(f.handover, obj, old, v);
      if (v) { obj[f.k] = v; delete obj.name; delete obj.photo; if (f.handover !== 'fellowship') delete obj.phone; }
      else delete obj[f.k];
      changed(); redraw();
    }
    sel.addEventListener('change', function () {
      var v = sel.value;
      if (v === '__new') {
        var typed = prompt('Name of the new person, e.g. Pastor Kayode Olarinre:', obj.name && !PeopleCore.isPlaceholder(obj.name) ? obj.name : '');
        if (!typed || !typed.trim()) { sel.value = val; return; }
        v = createPerson(typed, obj);
        if (!v) { sel.value = val; return; }
      }
      change(v);
    });
    wrap.appendChild(sel);
    if (!val && obj.name && !PeopleCore.isPlaceholder(obj.name)) {
      var m = peopleModel().match(obj.name);
      wrap.appendChild(h('div', { class: 'person-legacy' },
        h('span', {}, 'Typed as “' + obj.name + '”, so it does not link to a page. '),
        m ? h('button', { type: 'button', class: 'btn ghost small', onclick: function () { change(m); }, text: 'Link to ' + personName(m) })
          : h('button', { type: 'button', class: 'btn ghost small', onclick: function () { var s = createPerson(obj.name, obj); if (s) change(s); }, text: 'Make “' + obj.name + '” a person' })));
    }
    var pf = val && personFront(val);
    if (pf) {
      var st = pf.status || 'active';
      wrap.appendChild(h('div', { class: 'person-picked' },
        st === 'late' ? h('span', { class: 'tag delete', text: 'Marked late: not shown here on the website' }) : st === 'retired' ? h('span', { class: 'tag st-content', text: 'Retired' }) : null,
        h('button', { type: 'button', class: 'linkish', onclick: function () { go('col:people', { item: personPath(val) }); }, text: 'Open ' + personName(val) + ' in People →' })));
    }
    if (f.h) wrap.appendChild(h('p', { class: 'help', text: f.h }));
    return wrap;
  }
  function placeField(id, val, set) {
    val = val == null ? '' : String(val);
    var asm = assemblyList(), fel = Object.keys(work.col.fellowships || {}).map(function (p) { return { slug: slugOf(p), name: String(work.col.fellowships[p].front.name || slugOf(p)) }; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    var isRef = val === '' || /^(assembly|fellowship):/.test(val) || val.toLowerCase() === 'national';
    var sel = h('select', { id: id },
      h('option', { value: '', text: 'Choose where…' }),
      h('option', { value: 'national', text: 'National (the whole mission)' }),
      h('optgroup', { label: 'Assemblies' }, asm.map(function (a) { return h('option', { value: 'assembly:' + a.slug, text: a.name }); })),
      h('optgroup', { label: 'Fellowships' }, fel.map(function (x) { return h('option', { value: 'fellowship:' + x.slug, text: x.name }); })),
      h('option', { value: '__other', text: 'Somewhere else: type it…' }));
    if (isRef && val && !sel.querySelector('option[value="' + val.replace(/"/g, '') + '"]')) sel.appendChild(h('option', { value: val, text: val + ' (no longer exists: choose again)' }));
    sel.value = isRef ? (val.toLowerCase() === 'national' ? 'national' : val) : '__other';
    var other = h('input', { type: 'text', class: isRef ? 'hidden' : '', placeholder: 'e.g. Building Committee, or a church before GBM', value: isRef ? '' : val, oninput: function (e) { set(e.target.value); } });
    sel.addEventListener('change', function () {
      if (sel.value === '__other') { other.classList.remove('hidden'); set(other.value || ''); other.focus(); }
      else { other.classList.add('hidden'); set(sel.value); }
    });
    return h('div', { class: 'loc-field' }, sel, other);
  }
  function personLine(ref, text) {
    var go_ = ref && ref.slug ? function () { go('col:people', { item: personPath(ref.slug) }); } : null;
    return h(go_ ? 'button' : 'div', { type: go_ ? 'button' : null, class: 'pp-line', onclick: go_ }, h('strong', { text: ref ? ref.display : '' }), text ? h('span', { class: 'muted small', text: text }) : null, go_ ? h('span', { class: 'go', text: '→' }) : null);
  }
  function yrs(r) { return r.from ? r.from + (r.to && r.to !== r.from ? '–' + r.to : '') : r.to ? 'until ' + r.to : ''; }
  function personPanel(slug) {
    var m = peopleModel(), p = m.people[slug];
    var box = h('section', { class: 'panel people-panel' }, h('h2', { text: 'On the website' }));
    if (!p) return box;
    box.appendChild(h('p', {}, h('strong', { text: p.display }), p.primary ? ' · ' + p.primary : '', p.status_label ? ' · ' + p.status_label : ''));
    var src = { national: ['National leadership', function () { go('data:leadership'); }], assembly: ['Assemblies', null], fellowship: ['Fellowships', null], person: ['Other positions, below', null] };
    if (p.current.length) {
      box.appendChild(h('h3', { text: 'Serving now' }));
      box.appendChild(h('ul', { class: 'pp-now' }, p.current.map(function (c) {
        var where = c.place && c.place.kind !== 'national' ? ', ' + c.place.short : '';
        var s = src[c.source] || src.person, open = s[1];
        if (c.source === 'assembly') open = function () { go('col:assemblies', { item: '_assemblies/' + c.place.slug + '.md' }); };
        if (c.source === 'fellowship') open = function () { go('col:fellowships', { item: '_fellowships/' + c.place.slug + '.md' }); };
        return h('li', {}, h('span', { text: c.title + where + (c.from ? ' (since ' + c.from + ')' : '') }), ' ',
          open ? h('button', { type: 'button', class: 'linkish small', onclick: open, text: 'set in ' + s[0] }) : h('span', { class: 'muted small', text: 'set in ' + s[0] }));
      })));
    } else box.appendChild(h('p', { class: 'muted', text: 'No current position. Choose them on an assembly, a fellowship or National leadership, or add one below with "Still serving".' }));
    box.appendChild(h('p', { class: 'muted small', text: p.assembly ? 'Worships at ' + p.assembly.name + (p.assembly.derived ? ' (the assembly they pastor)' : '') + '.' : 'No assembly set.' }));
    m.warnings.filter(function (w) { return w.indexOf(p.display) >= 0; }).forEach(function (w) { box.appendChild(h('p', { class: 'warn', text: w })); });
    return box;
  }
  function assemblyPeoplePanel(slug) {
    var m = peopleModel(), a = m.assemblies[slug];
    var box = h('fieldset', { class: 'group people-panel' }, h('legend', { text: 'People in this assembly' }),
      h('p', { class: 'help', text: 'Everyone whose "Assembly they worship in" is this assembly, and past leaders from their "Other positions". Change these on each person\'s page in People.' }));
    if (!a) { box.appendChild(h('p', { class: 'muted', text: 'Publish this new assembly first.' })); return box; }
    if (a.pastors.length) { box.appendChild(h('h3', { text: a.pastor ? 'Other pastors' : 'Pastors' })); a.pastors.forEach(function (r) { box.appendChild(personLine(r.person, r.duties.map(function (d) { return d.title + (d.place && d.place.kind !== 'national' ? ', ' + d.place.short : ''); }).join(' · ') || (r.person.status === 'retired' ? 'Retired' : 'Pastor in this assembly'))); }); }
    if (a.leaders.length) { box.appendChild(h('h3', { text: 'Leaders from this assembly' })); a.leaders.forEach(function (r) { box.appendChild(personLine(r.person, r.duties.map(function (d) { return d.title + (d.place && d.place.kind !== 'national' ? ', ' + d.place.short : ''); }).join(' · '))); }); }
    if (a.past.length) { box.appendChild(h('h3', { text: 'Past leaders' })); a.past.forEach(function (r) { box.appendChild(personLine(r.person, r.title + (yrs(r) ? ' · ' + yrs(r) : ''))); }); }
    if (!a.pastors.length && !a.leaders.length && !a.past.length) box.appendChild(h('p', { class: 'muted', text: 'No one yet.' }));
    var here = {}; a.pastors.concat(a.leaders).forEach(function (r) { if (r.person.slug) here[r.person.slug] = 1; }); if (a.pastor && a.pastor.slug) here[a.pastor.slug] = 1;
    var others = peopleList().filter(function (x) { return !here[x.slug] && x.f.status !== 'late'; });
    if (others.length) box.appendChild(h('select', { class: 'small-select', onchange: function (e) {
      var f = personFront(e.target.value); if (!f) return;
      if (f.assembly && f.assembly !== slug && !confirm(personName(e.target.value) + ' worships at ' + placeName('assembly:' + f.assembly) + ' now. Move them here?')) { e.target.value = ''; return; }
      f.assembly = slug; changed(); redraw();
    } }, h('option', { value: '', text: '+ Someone who worships here…' }), others.map(function (x) { return h('option', { value: x.slug, text: PeopleCore.display({ name: x.name, title: x.f.honorific }) }); })));
    return box;
  }
  function fellowshipPeoplePanel(slug) {
    var m = peopleModel(), fl = m.fellowships[slug];
    var box = h('fieldset', { class: 'group people-panel' }, h('legend', { text: 'Past leaders' }),
      h('p', { class: 'help', text: 'From each person\'s "Other positions" in People. When you change a leader above, the console offers to add the one stepping down here.' }));
    if (fl && fl.past.length) fl.past.forEach(function (r) { box.appendChild(personLine(r.person, r.title + (yrs(r) ? ' · ' + yrs(r) : ''))); });
    else box.appendChild(h('p', { class: 'muted', text: 'None recorded yet.' }));
    return box;
  }
  function peopleListTools(model) {
    var wrap = h('div', { class: 'people-tools' });
    var input = h('input', { type: 'search', class: 'people-search', placeholder: 'Search people by name, role or assembly', oninput: function () {
      var words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      [].forEach.call(document.querySelectorAll('.cards .card[data-search]'), function (c) { var t = c.getAttribute('data-search'); c.classList.toggle('hidden', !words.every(function (w) { return t.indexOf(w) >= 0; })); });
    } });
    wrap.appendChild(input);
    if (model.warnings.length) wrap.appendChild(h('div', { class: 'panel warn-panel' }, h('strong', { text: 'Worth checking' }), h('ul', {}, model.warnings.map(function (w) { return h('li', { text: w }); }))));
    return wrap;
  }
  // A deleted person leaves every place that chose them
  function unlinkPerson(slug) {
    Object.keys(work.col.assemblies).forEach(function (p) { var f = work.col.assemblies[p].front; if (f.pastor && f.pastor.person === slug) { delete f.pastor.person; delete f.pastor.since; } });
    Object.keys(work.col.fellowships).forEach(function (p) { var f = work.col.fellowships[p].front; if (Array.isArray(f.leadership)) f.leadership = f.leadership.filter(function (e) { return !e || e.person !== slug; }); });
    if (Array.isArray(work.data.leadership)) work.data.leadership = work.data.leadership.filter(function (e) { return !e || e.person !== slug; });
    Object.keys(work.col.posts).forEach(function (p) { if (work.col.posts[p].front.by === slug) delete work.col.posts[p].front.by; });
  }

  // ── Blog ───────────────────────────────────────────────────
  // A draft has "published: false" in its file, and Jekyll leaves such a file
  // out of the whole website. Without that line a post is live.
  var refreshPost = null; // redraws the status box of the open post
  function isLive(front) { return !!front && front.published !== false; }
  function postSlug(p, front) { return (front && front.slug) || slugOf(p).replace(/^\d{4}-\d\d-\d\d-/, ''); }
  function postDate(p, front) { return String((front && front.date) || slugOf(p)).slice(0, 10); }
  function longDate(ymd) { var d = ymd.split('-').map(Number); return new Date(Date.UTC(d[0], d[1] - 1, d[2])).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); }
  function todayLagos() { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function postTopics() { return Object.keys(work.col.posts).map(function (p) { return work.col.posts[p].front.topic; }); }
  function slugTaken(slug, except) {
    return [work.col.posts, orig.col.posts].some(function (set) { return Object.keys(set).some(function (p) { return p !== except && postSlug(p, set[p].front) === slug; }); });
  }
  function newPostPath(slug) {
    var s = slug, n = 2;
    while (slugTaken(s)) s = slug + '-' + n++;
    return S.collections.posts.dir + '/' + todayLagos() + '-' + s + '.md';
  }
  function postReady(item) { return !!(item && String(item.front.title || '').trim() && String(item.body || '').trim()); }
  function postCounts() {
    var all = Object.keys(work.col.posts), live = all.filter(function (p) { return isLive(work.col.posts[p].front); }).length;
    return live + ' on the website, ' + (all.length - live) + (all.length - live === 1 ? ' draft' : ' drafts');
  }
  // What publishing a change would do to the website: '' for anything that is not a post
  function postEffect(x) {
    if (x.path.indexOf(S.collections.posts.dir + '/') !== 0) return '';
    var was = orig.col.posts[x.path] && isLive(orig.col.posts[x.path].front), now = work.col.posts[x.path] && isLive(work.col.posts[x.path].front);
    return now && !was ? 'goes on the website' : was && !now ? 'comes off the website' : now ? 'on the website' : 'draft, stays off the website';
  }
  function onlyDrafts(list) { // a new picture is there because something in the list uses it
    var drafts = list.filter(function (x) { return /^draft/.test(postEffect(x)); }).length;
    return drafts > 0 && list.every(function (x) { return x.kind === 'upload' || /^draft/.test(postEffect(x)); });
  }
  function effectTag(x) { var e = postEffect(x); return e ? h('span', { class: 'tag post-' + (/^draft|^comes/.test(e) ? 'draft' : 'live'), text: e }) : null; }
  function postTag(p) {
    var was = orig.col.posts[p] && isLive(orig.col.posts[p].front), now = isLive(work.col.posts[p].front);
    return h('span', { class: 'tag post-' + (was ? 'live' : 'draft'), text: was ? (now ? 'On the website' : 'Coming off') : now ? 'Going on the website' : 'Draft' });
  }
  function postPanel(item, p) {
    var box = h('section', { class: 'panel post-status' });
    function setLive(on) {
      var before = clone(item.front);
      if (on) { item.front.published = true; if (!item.front.date) item.front.date = todayLagos(); } else item.front.published = false;
      changed();
      openPublish(function () { item.front.published = before.published; if (before.date) item.front.date = before.date; else delete item.front.date; changed(); render(); });
    }
    function btn(cls, text, fn) { return h('button', { type: 'button', class: 'btn ' + cls, onclick: fn, text: text }); }
    function draw() {
      var o = orig.col.posts[p], was = !!o && isLive(o.front), now = isLive(item.front), dirty = !o || mdKey(o) !== mdKey(item);
      box.className = 'panel post-status ' + (was ? 'is-live' : 'is-draft');
      box.innerHTML = '';
      box.appendChild(h('h2', { text: was ? (now ? 'On the website' : 'Coming off the website') : now ? 'Ready to go on the website' : 'Draft' }));
      box.appendChild(h('p', { class: 'muted', text: was
        ? (now ? (dirty ? 'You have made changes. Visitors still see the earlier version until you publish them.' : 'Everyone can read this post.') : 'It comes off when you press Publish.')
        : now ? 'It goes on the website when you press Publish at the top.'
        : 'Not on the website: it is not on the blog page, in Google, or at any address there.' + (dirty ? ' Your latest words are kept in this browser; save the draft to keep them safely.' : ' All your words are saved.') }));
      box.appendChild(h('div', { class: 'row' },
        btn('ghost', 'Preview', function () { previewPost(item); }),
        was && now && dirty ? btn('primary', 'Publish changes', function () { openPublish(); }) : null,
        !was && !now && dirty ? btn('ghost', 'Save draft', function () { openPublish(); }) : null,
        !was && !now ? btn('primary', 'Publish this post…', function () {
          if (!postReady(item)) { toast('Give the post a title and write something first.', 'error'); return; }
          if (!item.front.description && !confirm('This post has no short summary. Google and WhatsApp will use its first lines instead.\n\nPublish anyway?')) return;
          setLive(true);
        }) : null,
        was !== now ? btn('ghost', was ? 'Keep it on the website' : 'Keep as a draft', function () { item.front.published = was; changed(); render(); }) : null,
        was && now ? btn('danger', 'Take off the website…', function () { setLive(false); }) : null));
      if (!was) box.appendChild(h('p', { class: 'help', text: 'Saved drafts and their pictures are stored with the website\'s files on GitHub, where someone who goes looking could find them. Keep anything private out of a draft.' }));
    }
    draw();
    refreshPost = draw;
    return box;
  }
  function slugField(id, front) {
    var p = route.item, auto = slugOf(p).replace(/^\d{4}-\d\d-\d\d-/, ''), o = orig.col.posts[p];
    var locked = !!o && (isLive(o.front) || !!o.front.date);
    var line = h('p', { class: 'help' });
    function say() { line.textContent = CFG.siteUrl + '/blog/' + postSlug(p, front) + '/'; }
    var input = h('input', { id: id, type: 'text', value: postSlug(p, front), disabled: locked, onchange: function (e) {
      var v = e.target.value.trim() ? slugify(e.target.value) : auto;
      if (slugTaken(v, p)) { toast('Another post already uses that address.', 'error'); v = postSlug(p, front); }
      if (v === auto) delete front.slug; else front.slug = v;
      e.target.value = v; say(); changed();
    } });
    say();
    return h('div', {}, input, line);
  }
  // Writing box with buttons for the few things a post needs
  function postEditor(item) {
    var ta = markdownArea(item.body, function (v) { item.body = v; changed(); });
    ta.rows = 18; ta.classList.add('post-text');
    function put(text, from, to) { // insert over the selection; from/to select part of what was inserted
      var a = ta.selectionStart, b = ta.selectionEnd;
      ta.value = ta.value.slice(0, a) + text + ta.value.slice(b);
      ta.focus(); ta.setSelectionRange(a + from, a + to);
      ta.dispatchEvent(new Event('input'));
    }
    function sel(d) { return ta.value.slice(ta.selectionStart, ta.selectionEnd) || d; }
    function around(mark, d) { var t = sel(d); put(mark + t + mark, mark.length, mark.length + t.length); }
    function block(make) { // on its own, with a blank line before and after
      var before = ta.value.slice(0, ta.selectionStart), after = ta.value.slice(ta.selectionEnd);
      var pre = !before || /\n\n$/.test(before) ? '' : /\n$/.test(before) ? '\n' : '\n\n', post = !after || /^\n\n/.test(after) ? '' : /^\n/.test(after) ? '\n' : '\n\n';
      var m = make(); put(pre + m[0] + post, pre.length + m[1], pre.length + m[2]);
    }
    var file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'hidden', onchange: function (e) {
      var f = e.target.files[0]; if (!f) return; e.target.value = '';
      shrink(f).then(function (r) {
        var path = CFG.uploadDir + '/' + slugify(f.name.replace(/\.[^.]+$/, '')) + '-' + Date.now().toString(36) + '.' + r.ext;
        uploads[path] = { b64: r.b64, dataUrl: r.dataUrl };
        block(function () { return ['![What the picture shows](/' + path + ')', 2, 24]; });
        toast('Picture added. Type what it shows; it is uploaded when you save or publish.');
      }, function () { toast('That photo could not be read.', 'error'); });
    } });
    function tool(label, title, fn) { return h('button', { type: 'button', class: 'btn ghost small', title: title, onclick: fn, text: label }); }
    return h('div', { class: 'post-editor' }, h('div', { class: 'post-tools', role: 'toolbar', 'aria-label': 'Formatting' },
      tool('Heading', 'Start a new part of the post', function () { block(function () { var t = sel('Heading').replace(/^#+\s*/, ''); return ['## ' + t, 3, 3 + t.length]; }); }),
      tool('Bold', 'Make the chosen words bold', function () { around('**', 'bold words'); }),
      tool('Italic', 'Make the chosen words italic', function () { around('*', 'italic words'); }),
      tool('Scripture', 'A verse with its reference', function () { block(function () { var t = sel('Type the verse here').trim().replace(/\s*\n\s*/g, ' '); return ['> ' + t + '\n>\n> John 3:16 (KJV)', 2 + t.length + 5, 2 + t.length + 5 + 15]; }); }),
      tool('List', 'A list with dots', function () { block(function () { var t = '- ' + sel('First point').split(/\n+/).filter(Boolean).join('\n- '); return [t, 2, t.length]; }); }),
      tool('Link', 'Link the chosen words', function () { var t = sel('words to click'); put('[' + t + '](https://)', t.length + 3, t.length + 11); }),
      tool('Picture', 'Add a picture', function () { file.click(); }), file), ta);
  }
  function previewPost(item) {
    var frame = h('iframe', { src: 'post-preview.html', title: 'Preview of the post' });
    var stage = h('div', { class: 'preview-stage phone' }, frame);
    frame.addEventListener('load', function () {
      var pics = {};
      (JSON.stringify(item).match(/\/assets\/img\/[^"')\s\\]+/g) || []).forEach(function (p) { pics[p] = imgSrc(p); });
      frame.contentWindow.postMessage({ kind: 'gbm-post', front: clone(item.front), body: item.body || '', writer: item.front.by ? personName(item.front.by) : '', siteName: 'Grace Bible Mission', images: pics }, '*');
    });
    var phone = h('button', { type: 'button', class: 'btn small primary', onclick: function () { size('phone'); }, text: 'Phone' });
    var wide = h('button', { type: 'button', class: 'btn small ghost', onclick: function () { size('wide'); }, text: 'Computer' });
    function size(k) { stage.className = 'preview-stage ' + k; phone.className = 'btn small ' + (k === 'phone' ? 'primary' : 'ghost'); wide.className = 'btn small ' + (k === 'wide' ? 'primary' : 'ghost'); }
    function close() { dlg.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') close(); }
    var shut = h('button', { type: 'button', class: 'btn small ghost', onclick: close, text: 'Close' });
    var dlg = h('div', { class: 'preview-back', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Preview' },
      h('div', { class: 'preview-bar' }, h('strong', { text: 'Preview' }), h('span', { class: 'preview-sizes' }, phone, wide), shut), stage);
    document.addEventListener('keydown', esc);
    document.body.appendChild(dlg);
    shut.focus();
  }

  // ── Calendar fields ────────────────────────────────────────
  var CalCore = window.GBMCalendar;
  window.GBM_CONSOLE_STATE = function () { return work ? { groups: savedGroups(), locations: savedLocations(), personName: personName, placeName: placeName, roleWords: roleWords, postTopics: postTopics } : {}; };
  function assemblyList() {
    return Object.keys(work.col.assemblies || {}).map(function (p) {
      var f = work.col.assemblies[p].front || {};
      return { slug: p.split('/').pop().replace(/\.md$/, ''), name: String(f.name || p), headquarters: !!f.headquarters };
    }).sort(function (a, b) { if (a.headquarters !== b.headquarters) return a.headquarters ? -1 : 1; return a.name.localeCompare(b.name); });
  }
  function calSettings() { var c = work.data.calendar; return c && typeof c === 'object' ? c : {}; }
  function savedLocations() { return (calSettings().locations || []).filter(function (l) { return l && l.name; }).map(function (l) { return { id: l.id || CalCore.slugify(l.name), name: l.name, address: l.address || '' }; }); }
  function savedGroups() { return (calSettings().assembly_groups || []).filter(function (g) { return g && g.name; }).map(function (g) { return { id: g.id || CalCore.slugify(g.name), name: g.name, assemblies: g.assemblies || [] }; }); }
  function suggestions(f) {
    var seen = {}, out = [];
    (f.suggest || []).concat(f.more ? f.more() : Object.keys(work.col.programmes || {}).map(function (p) { return work.col.programmes[p].front[f.k]; })).forEach(function (v) {
      if (v && typeof v === 'string' && !seen[v.toLowerCase()]) { seen[v.toLowerCase()] = 1; out.push(v); }
    });
    return out;
  }
  function locationField(id, f, val, set) {
    val = val == null ? '' : String(val);
    var asm = assemblyList(), locs = savedLocations();
    var isRef = val === '' || /^assembly:/.test(val) || /^place:/.test(val);
    var sel = h('select', { id: id },
      h('option', { value: '', text: f.none || 'Not decided yet (venue to be announced)' }),
      h('optgroup', { label: 'Our assemblies' }, asm.map(function (a) { return h('option', { value: 'assembly:' + a.slug, text: a.name + (a.headquarters ? ' (headquarters)' : '') }); })),
      locs.length ? h('optgroup', { label: 'Saved locations' }, locs.map(function (l) { return h('option', { value: 'place:' + l.id, text: l.name + (l.address ? ' · ' + l.address : '') }); })) : null,
      h('option', { value: '__other', text: 'Another place: type it…' }));
    if (isRef && val && !sel.querySelector('option[value="' + val.replace(/"/g, '') + '"]')) sel.appendChild(h('option', { value: val, text: val + ' (no longer exists: choose again)' }));
    sel.value = isRef ? val : '__other';
    var other = h('input', { type: 'text', placeholder: 'Name and town of the place, e.g. Osun State Stadium, Osogbo', value: isRef ? '' : val, oninput: function (e) { set(e.target.value); } });
    var otherWrap = h('div', { class: 'loc-other' + (isRef ? ' hidden' : '') }, other,
      h('p', { class: 'help' }, 'Used often? Add it under ', h('button', { type: 'button', class: 'linkish', onclick: function () { go('data:calendar'); }, text: 'Calendar settings → Saved locations' }), ' so it can be picked from the list.'));
    sel.addEventListener('change', function () {
      if (sel.value === '__other') { otherWrap.classList.remove('hidden'); set(other.value || ''); other.focus(); }
      else { otherWrap.classList.add('hidden'); set(sel.value); }
    });
    return h('div', { class: 'loc-field' }, sel, otherWrap);
  }
  function assembliesField(f, obj) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = obj[f.k] ? [String(obj[f.k])] : [];
    var arr = obj[f.k], asm = assemblyList();
    var fs = h('fieldset', { class: 'group asm-pick' }, h('legend', { text: f.l }), f.h ? h('p', { class: 'help', text: f.h }) : null);
    var grid = h('div', { class: 'asm-grid' });
    function draw() {
      grid.innerHTML = '';
      asm.forEach(function (a) {
        grid.appendChild(h('label', { class: 'asm-opt' + (arr.indexOf(a.slug) >= 0 ? ' on' : '') }, h('input', { type: 'checkbox', checked: arr.indexOf(a.slug) >= 0, onchange: function (e) {
          var i = arr.indexOf(a.slug);
          if (e.target.checked && i < 0) arr.push(a.slug); if (!e.target.checked && i >= 0) arr.splice(i, 1);
          changed(); draw(); if (f.rerender) redraw();
        } }), a.name.replace(/^GBM\s+/i, '')));
      });
      arr.filter(function (s) { return !asm.some(function (a) { return a.slug === s; }); }).forEach(function (s) {
        grid.appendChild(h('label', { class: 'asm-opt missing' }, h('input', { type: 'checkbox', checked: true, onchange: function () { arr.splice(arr.indexOf(s), 1); changed(); draw(); } }), s + ' (deleted assembly)'));
      });
    }
    draw();
    var groups = savedGroups();
    var tools = h('div', { class: 'row asm-tools' },
      h('button', { type: 'button', class: 'btn ghost small', onclick: function () { arr.length = 0; asm.forEach(function (a) { arr.push(a.slug); }); changed(); draw(); if (f.rerender) redraw(); }, text: 'Tick all' }),
      h('button', { type: 'button', class: 'btn ghost small', onclick: function () { arr.length = 0; changed(); draw(); if (f.rerender) redraw(); }, text: 'Clear' }),
      groups.length ? h('select', { class: 'small-select', onchange: function (e) {
        var g = groups.filter(function (x) { return x.id === e.target.value; })[0]; e.target.value = '';
        if (!g) return; g.assemblies.forEach(function (s) { if (arr.indexOf(s) < 0) arr.push(s); }); changed(); draw(); if (f.rerender) redraw();
      } }, h('option', { value: '', text: 'Add a saved group…' }), groups.map(function (g) { return h('option', { value: g.id, text: g.name + ' (' + g.assemblies.length + ')' }); })) : null);
    fs.appendChild(tools);
    fs.appendChild(grid);
    return fs;
  }
  // Where each assembly goes, worked out exactly as the website will
  function calendarPreview(item, path) {
    var slug = path.split('/').pop().replace(/\.md$/, '');
    var asm = Object.keys(work.col.assemblies).map(function (p) { var f = work.col.assemblies[p].front || {}; return { slug: p.split('/').pop().replace(/\.md$/, ''), name: String(f.name || p), address: String(f.address || ''), headquarters: !!f.headquarters }; });
    var ctx = CalCore.context(asm, calSettings(), CFG.siteUrl);
    var prog = CalCore.normalize(prune(item.front), slug);
    var box = h('section', { class: 'panel cal-preview' }, h('h2', { text: 'How it shows on the calendar' }));
    if (!prog.when.length) { box.appendChild(h('p', { class: 'warn', text: 'No dates yet, so this programme is not on the calendar. Add at least one date above.' })); return box; }
    box.appendChild(h('p', {}, h('strong', { text: prog.when.map(function (w) { return CalCore.rangeLabel(w.start, w.end); }).join(' · ') })));
    var feeds = prog.scope === 'assemblies' ? 'Only in the calendars of the assemblies ticked above (not in the national calendar).' : 'In the national calendar and in every assembly\'s calendar.';
    box.appendChild(h('p', { class: 'muted', text: CalCore.SCOPES[prog.scope] + '. ' + feeds }));
    var rows = CalCore.participants(prog, ctx).map(function (s) {
      var w = CalCore.whereFor(prog, s, ctx);
      return h('tr', {}, h('td', { text: ctx.assemblies[s].name.replace(/^GBM\s+/i, '') }), h('td', { text: w.group || '' }),
        h('td', { class: w.place ? '' : 'warn', text: w.place ? CalCore.placeText(w.place) : 'Venue to be announced' }));
    });
    box.appendChild(h('table', { class: 'cal-table' }, h('thead', {}, h('tr', {}, h('th', { text: 'Assembly' }), h('th', { text: 'Group' }), h('th', { text: 'Meets at' }))), h('tbody', {}, rows)));
    box.appendChild(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn ghost small', onclick: redraw, text: 'Refresh' })));
    return box;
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

  // ── Updates: install code changes from a .gbm file ─────────
  function bytesOf(f) {
    if (f.encoding === 'base64') {
      var bin = atob(String(f.content).replace(/\s/g, '')), u = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return u;
    }
    return new TextEncoder().encode(f.content);
  }
  function blobSha(bytes) { // same as `git hash-object`
    var head = new TextEncoder().encode('blob ' + bytes.length + '\0');
    var all = new Uint8Array(head.length + bytes.length); all.set(head); all.set(bytes, head.length);
    return crypto.subtle.digest('SHA-1', all).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  function cmpVer(a, b) {
    a = String(a || '0').split('.').map(Number); b = String(b || '0').split('.').map(Number);
    for (var i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0);
    return 0;
  }
  function isContentPath(p) { return (CFG.contentPaths || []).some(function (r) { return r.test(p); }); }
  var STATUS = {
    'new': { label: 'New', tick: true },
    same: { label: 'Already up to date', tick: false, lock: true },
    update: { label: 'Update', tick: true },
    conflict: { label: 'You changed this since', tick: false },
    content: { label: 'Your content: kept', tick: false },
    remove: { label: 'Remove', tick: true }
  };

  function readUpdateFile(file) {
    return file.text().then(function (txt) {
      var pkg;
      try { pkg = JSON.parse(txt); } catch (e) { throw new Error('This is not an update file (it could not be read).'); }
      if (!pkg || pkg.format !== CFG.updateFormat || !pkg.files || typeof pkg.files !== 'object') {
        if (pkg && /gbmsf/.test(pkg.format || '')) throw new Error('This is a GBMSF update. Install it in the GBMSF console at gbmsf.org/admin/, not here.');
        throw new Error('This is not a gbmfamily.org update file.');
      }
      if (!/^\d+\.\d+\.\d+$/.test(pkg.version || '')) throw new Error('The update file has no valid version number.');
      return analyseUpdate(pkg).then(function (rows) { pendingUpdate = { pkg: pkg, rows: rows, fileName: file.name }; });
    });
  }
  function analyseUpdate(pkg) {
    var paths = Object.keys(pkg.files).sort();
    return Promise.all(paths.map(function (p) {
      var f = pkg.files[p];
      return blobSha(bytesOf(f)).then(function (sha) {
        var cur = base.entries[p];
        var st = cur === undefined ? 'new' : cur === sha ? 'same' : (f.base && cur !== f.base ? 'conflict' : 'update');
        // Never replace the owner's content silently: an existing content file that
        // the update did not start from is kept unless they tick it.
        if (st === 'update' && isContentPath(p) && (!f.base || cur !== f.base)) st = 'content';
        return { path: p, status: st, tick: STATUS[st].tick };
      });
    })).then(function (rows) {
      (pkg['delete'] || []).forEach(function (p) {
        if (base.entries[p] !== undefined && !pkg.files[p]) rows.push({ path: p, status: 'remove', tick: !isContentPath(p) });
      });
      return rows;
    });
  }
  function versionChecks(pkg) {
    var installed = siteVersion.installed && siteVersion.installed.length > 0;
    return {
      older: installed && !pkg.full && cmpVer(pkg.version, siteVersion.version) <= 0,
      needs: pkg.requires && cmpVer(siteVersion.version, pkg.requires) < 0 && !(pkg.full)
    };
  }
  function installUpdate(u) {
    var rc = repoCfg(), pkg = u.pkg;
    var picked = u.rows.filter(function (r) { return r.tick && r.status !== 'same'; });
    return gh('GET', '/{repo}/git/ref/heads/' + encodeURIComponent(rc.branch)).then(function (ref) {
      var head = ref.object.sha;
      return gh('GET', '/{repo}/git/commits/' + head).then(function (c) {
        var tree = [], queue = picked.slice(), done = 0;
        var nv = cmpVer(pkg.version, siteVersion.version) > 0 ? pkg.version : siteVersion.version;
        var sv = { version: nv, installed: (siteVersion.installed || []).concat([{ version: pkg.version, title: pkg.title || '', installedAt: new Date().toISOString(), files: picked.length }]) };
        function worker() {
          var r = queue.shift();
          if (!r) return Promise.resolve();
          if (r.status === 'remove') { tree.push({ path: r.path, mode: '100644', type: 'blob', sha: null }); return worker(); }
          var f = pkg.files[r.path];
          return gh('POST', '/{repo}/git/blobs', { content: f.content, encoding: f.encoding === 'base64' ? 'base64' : 'utf-8' }).then(function (b) {
            tree.push({ path: r.path, mode: f.mode || '100644', type: 'blob', sha: b.sha });
            done++; progress(done, picked.length);
            return worker();
          });
        }
        var workers = []; for (var i = 0; i < 4; i++) workers.push(worker());
        return Promise.all(workers).then(function () {
          return gh('POST', '/{repo}/git/blobs', { content: serializeJson(sv), encoding: 'utf-8' });
        }).then(function (b) {
          tree.push({ path: 'site-version.json', mode: '100644', type: 'blob', sha: b.sha });
          return gh('POST', '/{repo}/git/trees', { base_tree: c.tree.sha, tree: tree });
        }).then(function (t) {
          return gh('POST', '/{repo}/git/commits', { message: 'Install update ' + pkg.version + ': ' + (pkg.title || ''), tree: t.sha, parents: [head] });
        }).then(function (nc) {
          return gh('PATCH', '/{repo}/git/refs/heads/' + encodeURIComponent(rc.branch), { sha: nc.sha });
        });
      });
    }).then(function () {
      clearTimeout(draftTimer); store.del('draft');
      var just = { version: pkg.version, title: pkg.title, files: picked.length };
      pendingUpdate = null;
      return load().then(function () { route = { page: 'updates', justInstalled: just }; render(); });
    });
  }
  var progressEl = null;
  function progress(n, total) { if (progressEl) progressEl.textContent = 'Sending files to GitHub… ' + n + ' of ' + total; }

  function miniMarkdown(md) {
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var inline = function (t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>'); };
    return String(md || '').trim().split(/\n{2,}/).map(function (block) {
      var lines = block.split('\n');
      if (lines.every(function (l) { return /^\s*[-*] /.test(l); })) return '<ul>' + lines.map(function (l) { return '<li>' + inline(l.replace(/^\s*[-*] /, '')) + '</li>'; }).join('') + '</ul>';
      if (/^#+ /.test(lines[0])) return '<h3>' + inline(lines[0].replace(/^#+ /, '')) + '</h3>' + (lines.length > 1 ? '<p>' + lines.slice(1).map(inline).join('<br>') + '</p>' : '');
      return '<p>' + lines.map(inline).join('<br>') + '</p>';
    }).join('');
  }

  function downloadBackup() {
    var files = {};
    Object.keys(S.data).forEach(function (k) { files[S.data[k].file] = serializeJson(orig.data[k]); });
    Object.keys(S.collections).forEach(function (c) { Object.keys(orig.col[c]).forEach(function (p) { files[p] = serializeMd(orig.col[c][p]); }); });
    var media = Object.keys(base.entries).filter(function (p) { return /^assets\/img\//.test(p); });
    var blob = new Blob([JSON.stringify({ format: 'gbm-backup', created: new Date().toISOString(), version: siteVersion.version, files: files, media: media }, null, 1)], { type: 'application/json' });
    var a = h('a', { href: URL.createObjectURL(blob), download: 'gbmfamily-content-' + new Date().toISOString().slice(0, 10) + '.json' });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function pageUpdates(main) {
    var dirty = changes().length > 0;
    var first = !siteVersion.installed || !siteVersion.installed.length;
    main.appendChild(pageHead('Updates', first ? 'Install the website: choose the install file you were sent (gbm-website-install-….gbm).' : 'Install improvements to the website from an update file (.gbm) you were sent. You see every file before anything changes.'));

    if (route.justInstalled) {
      var j = route.justInstalled;
      main.appendChild(h('section', { class: 'panel ok-panel' }, h('h2', { text: 'Installed ' + j.version }),
        h('p', { text: (j.title ? j.title + '. ' : '') + j.files + ' file' + (j.files === 1 ? '' : 's') + ' saved to GitHub as one commit.' }),
        h('p', {}, 'The website rebuilds in about 2 minutes. Watch the Actions tab turn green on ', h('a', { href: 'https://github.com/' + repoCfg().owner + '/' + repoCfg().repo + '/actions', target: '_blank', rel: 'noopener', text: 'GitHub' }), ', then press Ctrl+Shift+R (Cmd+Shift+R on a Mac) on this page to load the new console.')));
      route.justInstalled = null;
    }

    var picker = h('input', { type: 'file', accept: CFG.updateExtension + ',.json', class: 'hidden', onchange: function (e) {
      var f = e.target.files[0]; if (!f) return;
      readUpdateFile(f).then(function () { render(); }, function (err) { toast(err.message, 'error'); });
      e.target.value = '';
    }});
    var openBox = h('section', { class: 'panel' },
      h('div', { class: 'row', style: null },
        h('div', { class: 'grow' }, h('h2', { text: 'Installed version: ' + siteVersion.version }),
          dirty ? h('p', { class: 'warn', text: 'You have unpublished edits. Publish them (or undo them on the Home screen) before installing an update, so they are not lost.' }) : h('p', { class: 'muted', text: 'Open the update file to see what it changes.' })),
        h('button', { class: 'btn primary', disabled: dirty, onclick: function () { picker.click(); }, text: first ? 'Choose the install file…' : 'Open an update file…' }), picker));
    main.appendChild(openBox);

    if (pendingUpdate && !dirty) main.appendChild(updateReview(pendingUpdate));

    var hist = (siteVersion.installed || []).slice().reverse();
    main.appendChild(h('section', { class: 'panel' }, h('h2', { text: 'History' }),
      hist.length ? h('ul', { class: 'changes' }, hist.map(function (x) {
        return h('li', {}, h('span', { class: 'tag', text: x.version }), h('span', { class: 'grow', text: x.title || '' }), h('span', { class: 'muted small', text: new Date(x.installedAt).toLocaleDateString() + ' · ' + x.files + ' files' }));
      })) : h('p', { class: 'muted', text: 'No updates installed yet.' })));

    main.appendChild(h('section', { class: 'panel subtle' }, h('h2', { text: 'Send your content to the developer' }),
      h('p', { class: 'muted', text: 'When asked for it, download a copy of the website content (pages, blog posts, assemblies, fellowships, programmes, settings) and send the file. It contains no keys or passwords.' }),
      h('button', { class: 'btn ghost', onclick: downloadBackup, text: 'Download a copy of the content' })));
  }

  function updateReview(u) {
    var pkg = u.pkg, vc = versionChecks(pkg);
    var count = h('span', { class: 'muted' });
    var installBtn = h('button', { class: 'btn primary' });
    function recount() {
      var n = u.rows.filter(function (r) { return r.tick && r.status !== 'same'; }).length;
      count.textContent = n + ' of ' + u.rows.length + ' files will be written';
      installBtn.textContent = 'Install ' + pkg.version;
      installBtn.disabled = !!vc.needs || n === 0;
    }
    var order = { conflict: 0, content: 1, 'new': 2, update: 3, remove: 4, same: 5 };
    var rows = u.rows.slice().sort(function (a, b) { return order[a.status] - order[b.status] || a.path.localeCompare(b.path); });
    var counts = {}; rows.forEach(function (r) { counts[r.status] = (counts[r.status] || 0) + 1; });
    var list = h('ul', { class: 'upd-list' }, rows.map(function (r) {
      var cb = h('input', { type: 'checkbox', checked: r.tick, disabled: STATUS[r.status].lock, onchange: function (e) { r.tick = e.target.checked; recount(); } });
      return h('li', { class: 'st-' + r.status }, h('label', {}, cb, h('code', { text: r.path }), h('span', { class: 'tag st', text: STATUS[r.status].label })));
    }));
    installBtn.addEventListener('click', function () {
      if (!confirm('Install ' + pkg.version + ' now? The chosen files are saved to GitHub as one commit and the website rebuilds.')) return;
      installBtn.disabled = true; installBtn.textContent = 'Installing…';
      installUpdate(u).catch(function (err) { recount(); toast(friendly(err), 'error'); if (progressEl) progressEl.textContent = ''; });
    });
    progressEl = h('p', { class: 'muted small' });
    var box = h('section', { class: 'panel upd' },
      h('div', { class: 'upd-head' }, h('span', { class: 'tag', text: (pkg.full ? 'Full install ' : 'Update ') + pkg.version }),
        h('h2', { text: pkg.title || ('Update ' + pkg.version) }),
        h('p', { class: 'muted small', text: 'Made ' + (pkg.created ? new Date(pkg.created).toLocaleString() : '?') + (pkg.requires ? ' · needs ' + pkg.requires + ' or later' : '') + ' · file: ' + u.fileName })),
      vc.needs ? h('div', { class: 'alert', text: 'This update needs version ' + pkg.requires + ' or later first. You have ' + siteVersion.version + '. Install the earlier updates in order, then this one.' }) : null,
      vc.older ? h('div', { class: 'warnbox', text: 'You already have version ' + siteVersion.version + ', so you may already have this. You can still install it, for example to repair files.' }) : null,
      pkg.notes ? h('div', { class: 'notes', html: miniMarkdown(pkg.notes) }) : null,
      h('p', { class: 'small' }, Object.keys(counts).map(function (k) { return h('span', { class: 'tag st-' + k + ' chip', text: counts[k] + ' ' + STATUS[k].label.toLowerCase() }); })),
      counts.conflict || counts.content ? h('p', { class: 'help', text: 'Unticked files keep what is on the website now. "Your content" files are your pages and settings; "You changed this since" means the file was edited after this update was made. Tick one only if you want the version from the update.' }) : null,
      h('details', { open: rows.length <= 40 }, h('summary', { text: 'Show all ' + rows.length + ' files' }), list),
      h('div', { class: 'row end' }, count, h('button', { class: 'btn ghost', onclick: function () { pendingUpdate = null; render(); }, text: 'Cancel' }), installBtn),
      progressEl);
    recount();
    return box;
  }

  // ── Publish dialog ─────────────────────────────────────────
  function openPublish(onCancel) {
    var list = changes();
    if (!list.length) return;
    var quiet = onlyDrafts(list);
    var nameless = list.filter(function (x) { return /^goes/.test(postEffect(x)) && !postReady(work.col.posts[x.path]); });
    if (nameless.length) { if (onCancel) onCancel(); toast('A post needs a title and some words before it can go on the website: ' + nameless.map(function (x) { return x.label; }).join(', '), 'error'); return; }
    var msg = h('input', { type: 'text', value: list.length === 1 ? 'Update ' + list[0].label : 'Update ' + list.length + ' items from the console' });
    var dlg = h('div', { class: 'modal-back', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Publish' },
      h('div', { class: 'modal' },
        h('h2', { text: quiet ? 'Save drafts' : 'Publish to the website' }),
        quiet ? h('p', { class: 'muted', text: 'Drafts are saved so you can carry on from any device. Nothing on the website changes.' }) : null,
        h('ul', { class: 'changes' }, list.map(function (x) { return h('li', {}, h('span', { class: 'tag ' + x.kind, text: { edit: 'Edited', new: 'New', delete: 'Deleted', upload: 'Photo' }[x.kind] }), x.label, effectTag(x)); })),
        h('label', { text: 'Short note (saved in the history)' }), msg,
        h('div', { class: 'row end' },
          h('button', { class: 'btn ghost', onclick: function () { dlg.remove(); if (onCancel) onCancel(); }, text: 'Cancel' }),
          h('button', { class: 'btn primary', onclick: function (e) {
            var b = e.target; b.disabled = true; b.textContent = quiet ? 'Saving…' : 'Publishing…';
            publish(msg.value.trim() || 'Update from the console').then(function () {
              dlg.remove(); toast(quiet ? 'Draft saved. It is not on the website.' : 'Published. The website updates in about 2 minutes.', 'ok');
            }, function (err) {
              b.disabled = false; b.textContent = 'Try again';
              toast(err.status === 'clash' ? err.message : friendly(err), 'error');
            });
          }, text: quiet ? 'Save now' : 'Publish now' }))));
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
