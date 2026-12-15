/* Shelfmark duplicates: find bookmarks that point at the same page. Pure, testable.
   The key is the URL with the parts that never mean a different page removed:
   scheme, www, a trailing slash, the fragment, and the tracking parameters
   sites add when you arrive from somewhere else. */
(function (root, factory) {
  const out = factory();
  root.Shelfmark = Object.assign(root.Shelfmark || {}, { duplicates: out });
  if (typeof module !== 'undefined' && module.exports) module.exports = out;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const TRACKING = /^(utm_.*|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid|si|ref|ref_src|source|spm)$/i;

  function normalizeUrl(url) {
    let u;
    try { u = new URL(String(url || '')); } catch (e) { return ''; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    const params = [];
    u.searchParams.forEach(function (value, key) {
      if (TRACKING.test(key)) return;
      params.push([key, value]);
    });
    params.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    const query = params.map(function (p) {
      return encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1]);
    }).join('&');
    let path = u.pathname || '/';
    if (path.length > 1) path = path.replace(/\/+$/, '');
    return host + path + (query ? '?' + query : '');
  }

  // bookmarks: [{id, url, title, dateAdded, parentId}]
  // Returns groups of two or more, oldest first inside a group, biggest group first.
  function groups(bookmarks) {
    const byKey = new Map();
    (bookmarks || []).forEach(function (b) {
      if (!b || !b.url) return;
      const key = normalizeUrl(b.url);
      if (!key) return;
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push(b);
    });
    const out = [];
    byKey.forEach(function (items, key) {
      if (items.length < 2) return;
      items.sort(function (a, b) { return (a.dateAdded || 0) - (b.dateAdded || 0); });
      out.push({ key: key, url: items[0].url, title: items[0].title || items[0].url, items: items });
    });
    out.sort(function (a, b) {
      if (b.items.length !== a.items.length) return b.items.length - a.items.length;
      return String(a.title).localeCompare(String(b.title));
    });
    return out;
  }

  return { normalizeUrl: normalizeUrl, groups: groups };
});
