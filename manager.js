(function () {
  const S = window.Shelfmark;
  const hasApi = S.hasApi;
  const $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function highlight(text, query) {
    let html = esc(text);
    S.search.terms(query).forEach(function (t) {
      if (!t) return;
      const re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      html = html.replace(re, '<mark>$1</mark>');
    });
    return html;
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); }
    catch (e) { return String(url || '').replace(/^https?:\/\//, '').split('/')[0]; }
  }

  // Deterministic tile tint, so a site keeps the same colour between visits.
  function tint(host) {
    let h = 0;
    for (let i = 0; i < host.length; i++) h = (h * 31 + host.charCodeAt(i)) % 100003;
    return 't' + (h % 5);
  }

  function initial(title, host) {
    const src = (title || host || '?').trim();
    const m = src.match(/[A-Za-z0-9]/);
    return (m ? m[0] : '?').toUpperCase();
  }

  function openUrl(url) {
    if (hasApi) { S.api.tabs.create({ url: url }); }
    else { window.open(url, '_blank'); }
  }

  /* ---- stats ---- */
  const stats = { saved: 0, indexed: 0, forgotten: 0, topics: 0 };
  function paintStats() {
    $('statSaved').textContent = stats.saved;
    $('statIndexed').textContent = stats.indexed;
    $('statForgotten').textContent = stats.forgotten;
    $('statTopics').textContent = stats.topics;
  }

  /* ---- view routing ---- */
  function parseHash() {
    const h = window.location.hash.replace(/^#/, '') || 'forgotten';
    const parts = h.split('?');
    const params = new URLSearchParams(parts[1] || '');
    return { view: parts[0] || 'forgotten', params: params };
  }

  function show(view) {
    ['forgotten', 'search', 'topics'].forEach(function (v) {
      $('view-' + v).hidden = v !== view;
    });
    document.querySelectorAll('.navlink, .mobilebar a').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-view') === view);
    });
  }

  window.addEventListener('hashchange', route);

  async function route() {
    const r = parseHash();
    show(r.view);
    if (r.view === 'forgotten') loadForgotten();
    if (r.view === 'topics') loadTopics();
    if (r.view === 'search') {
      const q = r.params.get('q') || '';
      $('bigSearch').value = q;
      if (q) runSearch(q);
      else renderSearchIdle();
    }
  }

  /* ---- card builders ---- */
  function cardEl(item, index, opts) {
    opts = opts || {};
    const host = hostOf(item.url);
    const li = document.createElement('li');
    li.className = 'card';
    li.style.setProperty('--i', String(Math.min(index, 14)));

    const top = document.createElement('div');
    top.className = 'cardtop';

    const tile = document.createElement('span');
    tile.className = 'tile ' + tint(host);
    tile.textContent = initial(item.title, host);

    const ttl = document.createElement('div');
    ttl.className = 'ttl';
    const t = document.createElement('span');
    t.className = 't';
    const a = document.createElement('a');
    a.href = item.url || '#';
    if (opts.highlightTitle) a.innerHTML = highlight(item.title || item.url, opts.query);
    else a.textContent = item.title || item.url || '';
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (opts.onOpen) opts.onOpen();
      openUrl(item.url);
    });
    t.appendChild(a);
    const hostEl = document.createElement('span');
    hostEl.className = 'host';
    hostEl.textContent = host;
    ttl.appendChild(t);
    ttl.appendChild(hostEl);

    top.appendChild(tile);
    top.appendChild(ttl);
    li.appendChild(top);

    if (item.snippet) {
      const snip = document.createElement('div');
      snip.className = 'snip';
      snip.innerHTML = opts.highlightSnippet ? highlight(item.snippet, opts.query) : esc(item.snippet);
      li.appendChild(snip);
    }

    const meta = document.createElement('div');
    meta.className = 'cardmeta';
    if (item.dateAdded) {
      const age = document.createElement('span');
      age.className = 'chip';
      age.textContent = S.remind.ageLabel(item.dateAdded);
      meta.appendChild(age);
    }
    if (item.badge) {
      const badge = document.createElement('span');
      badge.className = 'chip plain';
      badge.textContent = item.badge;
      meta.appendChild(badge);
    }
    li.appendChild(meta);

    if (opts.actions !== false) {
      const acts = document.createElement('div');
      acts.className = 'actions';
      const open = document.createElement('button');
      open.type = 'button';
      open.textContent = 'Open';
      open.addEventListener('click', function () { if (opts.onOpen) opts.onOpen(); openUrl(item.url); });
      acts.appendChild(open);

      if (opts.onDone) {
        const done = document.createElement('button');
        done.type = 'button';
        done.textContent = 'Done';
        done.addEventListener('click', function () { opts.onDone(); li.remove(); });
        acts.appendChild(done);
      }
      if (opts.onRemove) {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'ghost danger';
        del.textContent = 'Remove';
        del.addEventListener('click', function () { opts.onRemove(); li.remove(); });
        acts.appendChild(del);
      }
      li.appendChild(acts);
    }

    return li;
  }

  function emptyEl(title, line) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.innerHTML = '<strong>' + esc(title) + '</strong>' + esc(line);
    return li;
  }

  /* ---- forgotten ---- */
  let forgottenItems = [];
  let ageFilter = 0;

  function matchesFilter(b) {
    const q = ($('filterText').value || '').trim().toLowerCase();
    if (ageFilter && Date.now() - (b.dateAdded || 0) < ageFilter * 86400000) return false;
    if (!q) return true;
    return (String(b.title || '') + ' ' + String(b.url || '')).toLowerCase().indexOf(q) !== -1;
  }

  function paintForgotten() {
    const list = $('forgottenList');
    list.innerHTML = '';
    const shown = forgottenItems.filter(matchesFilter);
    if (!forgottenItems.length) {
      list.appendChild(emptyEl('Nothing forgotten.', 'Every saved page has been opened at least once.'));
      return;
    }
    if (!shown.length) {
      list.appendChild(emptyEl('Nothing matches that filter.', 'Try All, or clear the text filter.'));
      return;
    }
    shown.forEach(function (b, i) {
      list.appendChild(cardEl(b, i, {
        onOpen: function () { markDone(b); },
        onDone: function () { markDone(b); },
        onRemove: function () {
          if (hasApi) { try { S.p(S.api.bookmarks.remove, b.id).catch(function () {}); } catch (e) {} }
        }
      }));
    });
  }

  async function loadForgotten() {
    const list = $('forgottenList');
    list.innerHTML = '';
    const loading = emptyEl('Reading your shelf…', '');
    list.appendChild(loading);
    let items = [];
    if (hasApi) {
      try {
        const settings = (await S.p(S.api.storage.local.get, 'settings')).settings || {};
        items = await S.forgotten.listForgotten(settings.staleDays == null ? 14 : settings.staleDays, 200);
      } catch (e) { items = []; }
    } else {
      items = window.ShelfmarkDemo.bookmarks;
    }
    forgottenItems = items || [];
    stats.forgotten = forgottenItems.length;
    paintStats();
    paintForgotten();
  }

  function markDone(b) {
    if (hasApi) S.forgotten.markOpened(b.id).catch(function () {});
  }

  $('filterText').addEventListener('input', paintForgotten);
  document.querySelectorAll('.segbtn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.segbtn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      ageFilter = Number(btn.getAttribute('data-age')) || 0;
      paintForgotten();
    });
  });

  /* ---- search ---- */
  function renderSearchIdle() {
    const out = $('searchResults');
    out.innerHTML = '';
    out.appendChild(emptyEl('Type a phrase you remember.', 'Search runs over the text of every saved page, not just the title.'));
  }

  async function runSearch(query) {
    const out = $('searchResults');
    out.innerHTML = '';
    out.appendChild(emptyEl('Searching…', ''));
    let docs = [];
    if (hasApi) {
      try { docs = await S.store.getAllPages(); } catch (e) { docs = []; }
    } else {
      docs = window.ShelfmarkDemo.pages;
    }
    const hits = S.search.searchDocs(docs, query, 50);
    out.innerHTML = '';
    if (!hits.length) {
      out.appendChild(emptyEl('No saved page mentions that.', 'New bookmarks get indexed as you save them.'));
      return;
    }
    hits.forEach(function (h, i) {
      out.appendChild(cardEl(
        { url: h.url, title: h.title || h.url, snippet: h.snippet, badge: h.textMatched ? 'matched page text' : 'matched title' },
        i,
        { highlightTitle: true, highlightSnippet: true, query: query, actions: false }
      ));
    });
  }

  let deb = null;
  $('bigSearch').addEventListener('input', function () {
    clearTimeout(deb);
    const q = $('bigSearch').value.trim();
    if (!q) { renderSearchIdle(); return; }
    deb = setTimeout(function () { runSearch(q); }, 250);
  });

  async function loadIndexNote() {
    let indexed = 0, total = 0;
    if (hasApi) {
      try {
        const res = await S.p(S.api.runtime.sendMessage, { type: 'getState' });
        indexed = res.indexed; total = res.totalBookmarks;
      } catch (e) {}
    } else {
      indexed = window.ShelfmarkDemo.pages.length;
      total = window.ShelfmarkDemo.bookmarks.length;
    }
    stats.indexed = indexed;
    stats.saved = total;
    stats.topics = await countTopics();
    paintStats();
    $('indexNote').textContent = indexed + ' of ' + total + ' bookmarks indexed.';
    $('sideStats').textContent = indexed + ' pages searchable';
  }

  async function countForgotten() {
    if (!hasApi) return window.ShelfmarkDemo.bookmarks.length;
    try {
      const settings = (await S.p(S.api.storage.local.get, 'settings')).settings || {};
      const list = await S.forgotten.listForgotten(settings.staleDays == null ? 14 : settings.staleDays, 1000);
      return list.length;
    } catch (e) { return 0; }
  }

  async function countTopics() {
    if (!hasApi) return window.ShelfmarkDemo.topics.length;
    try {
      const treeRes = await S.p(S.api.bookmarks.getTree);
      const other = S.tree.findOtherRoot(treeRes);
      const parent = S.tree.findChildFolder(other, 'Auto-sorted');
      if (parent && parent.children) return parent.children.filter(function (f) { return !f.url; }).length;
    } catch (e) {}
    return 0;
  }

  /* ---- topics ---- */
  async function loadTopics() {
    const box = $('topicList');
    box.innerHTML = '';
    const loading = document.createElement('div');
    loading.className = 'empty';
    loading.textContent = 'Reading your bookmark tree…';
    box.appendChild(loading);

    let topics = [];
    if (hasApi) {
      try {
        const treeRes = await S.p(S.api.bookmarks.getTree);
        const other = S.tree.findOtherRoot(treeRes);
        const parent = S.tree.findChildFolder(other, 'Auto-sorted');
        if (parent && parent.children) {
          topics = parent.children.filter(function (f) { return !f.url; }).map(function (f) {
            return { folder: f.title, items: S.tree.allBookmarks([f]).map(function (b) { return { title: b.title, url: b.url }; }) };
          });
        }
      } catch (e) { topics = []; }
    } else {
      topics = window.ShelfmarkDemo.topics.map(function (t) {
        return { folder: t.folder, items: t.items.map(function (i) { return { title: i, url: '' }; }) };
      });
    }
    box.innerHTML = '';
    stats.topics = topics.length;
    if (!stats.forgotten) stats.forgotten = await countForgotten();
    paintStats();
    if (!topics.length) {
      const none = document.createElement('div');
      none.className = 'empty';
      none.innerHTML = '<strong>No sorted topics yet.</strong>Save a bookmark and it lands here automatically.';
      box.appendChild(none);
      return;
    }
    topics.forEach(function (t, i) {
      const div = document.createElement('div');
      div.className = 'topic';
      div.style.setProperty('--i', String(Math.min(i, 14)));
      const h = document.createElement('h3');
      h.appendChild(document.createTextNode(t.folder));
      const count = document.createElement('span');
      count.className = 'chip';
      count.textContent = t.items.length;
      h.appendChild(count);
      div.appendChild(h);

      const ul = document.createElement('ul');
      ul.className = 'topiclist';
      t.items.forEach(function (item) {
        const li = document.createElement('li');
        if (item.url) {
          const a = document.createElement('a');
          a.href = item.url; a.textContent = item.title || item.url;
          a.title = item.url;
          a.addEventListener('click', function (e) { e.preventDefault(); openUrl(item.url); });
          li.appendChild(a);
        } else {
          li.textContent = item.title;
        }
        ul.appendChild(li);
      });
      div.appendChild(ul);
      box.appendChild(div);
    });
  }

  $('organizeNow').addEventListener('click', async function () {
    if (!hasApi) { $('organizeStatus').textContent = 'Needs the extension loaded in a browser.'; return; }
    if (!window.confirm('Sort all existing bookmarks into topic folders? Bookmarks stay yours; they just move into an "Auto-sorted" folder you can undo.')) return;
    $('organizeStatus').textContent = 'Sorting… this walks every bookmark, so give it a moment on a large library.';
    try {
      const res = await S.p(S.api.runtime.sendMessage, { type: 'organizeExisting' });
      if (res && res.error) { $('organizeStatus').textContent = 'Sorting failed: ' + res.error; return; }
      const parts = ['Sorted ' + res.moved + ' of ' + res.total + ' bookmarks'];
      if (res.already) parts.push(res.already + ' were already in the right folder');
      if (res.unmatched) parts.push(res.unmatched + ' matched no rule and stayed where they were');
      if (res.failed) parts.push(res.failed + ' could not be moved');
      $('organizeStatus').textContent = parts.join('. ') + '.';
      if (res.unmatched) $('organizeRest').hidden = false;
      loadTopics();
      loadIndexNote();
    } catch (e) {
      $('organizeStatus').textContent = 'Sorting failed: ' + e.message;
    }
  });

  $('organizeRest').addEventListener('click', async function () {
    if (!hasApi) return;
    if (!window.confirm('File the bookmarks that matched no rule into folders by site? Sites with a single bookmark go to Misc.')) return;
    $('organizeStatus').textContent = 'Filing the rest by site…';
    try {
      const res = await S.p(S.api.runtime.sendMessage, { type: 'organizeBySite' });
      if (res && res.error) { $('organizeStatus').textContent = 'Failed: ' + res.error; return; }
      $('organizeStatus').textContent = 'Filed ' + res.moved + ' of ' + res.considered + ' remaining bookmarks into ' + res.sites + ' site folders.';
      $('organizeRest').hidden = true;
      loadTopics();
    } catch (e) {
      $('organizeStatus').textContent = 'Failed: ' + e.message;
    }
  });

  if (hasApi) {
    $('settingsLink').addEventListener('click', function (e) {
      e.preventDefault();
      S.api.runtime.openOptionsPage();
    });
  }

  loadIndexNote();
  route();
})();
