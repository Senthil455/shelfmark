(function () {
  const S = window.Shelfmark;
  const hasApi = S.hasApi;

  const $ = function (id) { return document.getElementById(id); };
  const q = $('q'), results = $('results'), hint = $('searchHint');
  const forgottenList = $('forgotten'), stats = $('stats');

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); }
    catch (e) { return String(url || '').replace(/^https?:\/\//, '').split('/')[0]; }
  }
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

  /* ---- just saved ---- */
  let lastSaved = null;

  function paintJustSaved(rec) {
    if (!rec || !rec.url) { $('justSaved').hidden = true; return; }
    const age = Date.now() - (rec.at || 0);
    if (age > 10 * 60 * 1000) { $('justSaved').hidden = true; return; }

    const host = hostOf(rec.url);
    const tile = $('jsTile');
    tile.className = 'tile ' + tint(host);
    tile.textContent = initial(rec.title, host);
    $('jsTitle').textContent = rec.title || rec.url;
    $('jsFolder').textContent = rec.folder
      ? 'Filed into Auto-sorted / ' + rec.folder
      : 'Left where you saved it';
    $('jsLabel').textContent = rec.folder ? 'Filed on save' : 'Saved';
    $('jsUndo').hidden = !(rec.folder && rec.parentId);
    $('justSaved').hidden = false;
  }

  async function loadJustSaved() {
    if (!hasApi) { paintJustSaved(window.ShelfmarkDemo.lastSaved); return; }
    try {
      const data = await S.p(S.api.storage.local.get, 'lastSaved');
      lastSaved = (data && data.lastSaved) || null;
    } catch (e) { lastSaved = null; }
    paintJustSaved(lastSaved);
  }

  $('jsOpen').addEventListener('click', function () {
    const rec = lastSaved || window.ShelfmarkDemo.lastSaved;
    if (rec && rec.url) openUrl(rec.url);
  });

  $('jsUndo').addEventListener('click', async function () {
    const rec = lastSaved;
    if (!rec || !rec.id || !rec.parentId) return;
    if (!hasApi) { $('jsUndo').hidden = true; return; }
    try {
      await S.p(S.api.runtime.sendMessage, { type: 'undoSort', id: rec.id, parentId: rec.parentId });
      $('jsFolder').textContent = 'Back in its original folder';
      $('jsLabel').textContent = 'Sort undone';
      $('jsUndo').hidden = true;
    } catch (e) { /* the bookmark may already be gone; leave the button */ }
  });

  $('jsRules').addEventListener('click', function () {
    if (hasApi) { S.api.runtime.openOptionsPage(); }
    else { window.open('options.html', '_blank'); }
  });

  /* ---- search ---- */
  function renderResults(items) {
    results.innerHTML = '';
    if (!items.length) { results.hidden = true; hint.hidden = q.value.trim() === ''; return; }
    items.slice(0, 8).forEach(function (b) {
      const li = document.createElement('li');
      const t = document.createElement('span'); t.className = 't'; t.textContent = b.title || b.url;
      const u = document.createElement('span'); u.className = 'u'; u.textContent = b.url;
      li.appendChild(t); li.appendChild(u);
      li.addEventListener('click', function () { openUrl(b.url); });
      results.appendChild(li);
    });
    results.hidden = false;
    hint.hidden = false;
  }

  let debounce = null;
  q.addEventListener('input', function () {
    clearTimeout(debounce);
    const query = q.value.trim();
    if (!query) { renderResults([]); hint.hidden = true; return; }
    debounce = setTimeout(async function () {
      if (hasApi) {
        try {
          const found = await S.p(S.api.bookmarks.search, query);
          renderResults(found.filter(function (b) { return b.url; }));
        } catch (e) { renderResults([]); }
      } else {
        const demo = window.ShelfmarkDemo.bookmarks.filter(function (b) {
          return (b.title + ' ' + b.url).toLowerCase().indexOf(query.toLowerCase()) !== -1;
        });
        renderResults(demo);
      }
    }, 180);
  });

  q.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && q.value.trim()) {
      openManager('search', q.value.trim());
    }
  });

  function openManager(view, query) {
    const base = hasApi ? S.api.runtime.getURL('manager.html') : 'manager.html';
    let url = base + '#' + view;
    if (query) url += '?q=' + encodeURIComponent(query);
    openUrl(url);
  }

  /* ---- forgotten, as a two-column shelf ---- */
  async function loadForgotten() {
    let items = [];
    if (hasApi) {
      try {
        const res = await S.p(S.api.runtime.sendMessage, { type: 'forgotten' });
        items = (res && res.forgotten) || [];
      } catch (e) { items = []; }
    } else {
      items = window.ShelfmarkDemo.bookmarks.slice(0, 4);
    }
    forgottenList.innerHTML = '';
    if (!items.length) {
      const li = document.createElement('li');
      li.className = 'none';
      li.textContent = 'Nothing forgotten. Every saved page has been opened.';
      forgottenList.appendChild(li);
      return;
    }
    items.slice(0, 4).forEach(function (b, i) {
      const li = document.createElement('li');
      li.style.setProperty('--i', String(i));
      const t = document.createElement('span'); t.className = 't'; t.textContent = b.title || b.url;
      const age = document.createElement('span'); age.className = 'age';
      age.textContent = S.remind.ageLabel(b.dateAdded);
      li.appendChild(t); li.appendChild(age);
      li.addEventListener('click', function () { openUrl(b.url); });
      forgottenList.appendChild(li);
    });
  }

  async function loadStats() {
    if (hasApi) {
      try {
        const res = await S.p(S.api.runtime.sendMessage, { type: 'getState' });
        if (res && !res.error) {
          stats.textContent = res.indexed + ' of ' + res.totalBookmarks + ' pages searchable · Auto-sort ' + (res.settings.autoOrganize ? 'on' : 'off');
          return;
        }
      } catch (e) {}
    }
    stats.textContent = window.ShelfmarkDemo.pages.length + ' of ' + window.ShelfmarkDemo.bookmarks.length + ' pages searchable · Auto-sort on';
  }

  $('gear').addEventListener('click', function () {
    if (hasApi) { S.api.runtime.openOptionsPage(); }
    else { window.open('options.html', '_blank'); }
  });
  $('openManager').addEventListener('click', function () { openManager('forgotten'); });

  loadJustSaved();
  loadForgotten();
  loadStats();
})();
