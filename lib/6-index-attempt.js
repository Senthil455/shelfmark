/* Shelfmark index attempt: one try at indexing one page, with the failure
   written down instead of swallowed. Every dependency is passed in, so the
   whole path can be tested without a browser or a network. */
(function (root, factory) {
  const out = factory();
  root.Shelfmark = Object.assign(root.Shelfmark || {}, { indexAttempt: out });
  if (typeof module !== 'undefined' && module.exports) module.exports = out;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DEFAULT_TIMEOUT_MS = 15000;

  function failure(log, storage, url, title, reason, detail, now) {
    const message = log.describeReason(reason, detail);
    const entry = { url: url, title: title || url, reason: reason, message: message, at: typeof now === 'number' ? now : Date.now() };
    return Promise.resolve(log.record(storage, entry, entry.at))
      .catch(function () { return null; })
      .then(function () { return { ok: false, reason: reason, message: message }; });
  }

  async function attemptIndex(deps, url, title, options) {
    const opts = options || {};
    const log = deps.log;
    const storage = deps.storage;
    const now = typeof deps.now === 'number' ? deps.now : (typeof deps.now === 'function' ? deps.now() : Date.now());
    const timeoutMs = opts.timeoutMs || DEFAULT_TIMEOUT_MS;

    if (!/^https?:/.test(String(url || ''))) {
      return failure(log, storage, url, title, 'not-http', {}, now);
    }

    let page = null;
    try {
      page = await deps.fetchPageText(url, null, timeoutMs);
    } catch (error) {
      const classified = log.classify(error, timeoutMs);
      return failure(log, storage, url, title, classified.reason, { timeoutMs: timeoutMs }, now);
    }

    if (!page || !page.ok) {
      return failure(log, storage, url, title, 'http', { status: page && page.status }, now);
    }

    const text = deps.htmlToText(page.text);
    if (!text) {
      return failure(log, storage, url, title, 'empty', {}, now);
    }

    try {
      await deps.putPage({
        url: url,
        title: deps.pageTitle(page.text) || title || url,
        text: text,
        addedAt: now
      });
    } catch (error) {
      // The page came back fine but could not be written. That is still a page
      // that is not searchable, so it belongs in the same list as the rest.
      return failure(log, storage, url, title, 'store', {}, now);
    }
    await Promise.resolve(log.clear(storage, url)).catch(function () { return null; });
    return { ok: true, reason: null, message: '' };
  }

  return { attemptIndex: attemptIndex, DEFAULT_TIMEOUT_MS: DEFAULT_TIMEOUT_MS };
});
