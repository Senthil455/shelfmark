/* Shelfmark index fetch: keep a slow page from blocking the bookmark queue. */
(function (root, factory) {
  const out = factory();
  root.Shelfmark = Object.assign(root.Shelfmark || {}, { indexFetch: out });
  if (typeof module !== 'undefined' && module.exports) module.exports = out;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DEFAULT_TIMEOUT_MS = 15000;

  async function fetchPageText(url, fetcher, timeoutMs) {
    const request = fetcher || fetch;
    const timeout = timeoutMs || DEFAULT_TIMEOUT_MS;
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeout);

    try {
      const response = await request(url, {
        credentials: 'omit',
        redirect: 'follow',
        signal: controller.signal
      });
      if (!response.ok) return { ok: false, text: '', status: response.status || 0 };
      return { ok: true, text: await response.text() };
    } finally {
      clearTimeout(timer);
    }
  }

  return { fetchPageText: fetchPageText, DEFAULT_TIMEOUT_MS: DEFAULT_TIMEOUT_MS };
});
