/* Shelfmark autopopup: decide whether a new bookmark should raise the popup.
   Pure, testable, no browser APIs. */
(function (root, factory) {
  const out = factory();
  root.Shelfmark = Object.assign(root.Shelfmark || {}, { autopopup: out });
  if (typeof module !== 'undefined' && module.exports) module.exports = out;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // Two or more earlier saves inside this window mean a bulk import, not a person.
  const BURST_MS = 1500;
  const BURST_LIMIT = 2;
  // A bookmark restored with a date older than this is a sync or an import.
  const STALE_DATE_MS = 60000;

  function isWebUrl(url) {
    return /^https?:\/\//i.test(String(url || ''));
  }

  // opts: { node, settings, recent, now }
  //   node      the bookmark node from bookmarks.onCreated
  //   settings  {popupOnSave}
  //   recent    timestamps of earlier creations in this session, oldest first
  //   now       current time in ms
  function shouldOpen(opts) {
    opts = opts || {};
    const node = opts.node || {};
    const settings = opts.settings || {};
    const now = opts.now == null ? Date.now() : opts.now;

    if (settings.popupOnSave === false) return false;
    if (!node.url || !isWebUrl(node.url)) return false;
    if (node.dateAdded && Math.abs(now - node.dateAdded) > STALE_DATE_MS) return false;

    const recent = (opts.recent || []).filter(function (t) { return now - t <= BURST_MS; });
    if (recent.length >= BURST_LIMIT) return false;

    return true;
  }

  return {
    shouldOpen: shouldOpen,
    isWebUrl: isWebUrl,
    BURST_MS: BURST_MS,
    BURST_LIMIT: BURST_LIMIT,
    STALE_DATE_MS: STALE_DATE_MS
  };
});
