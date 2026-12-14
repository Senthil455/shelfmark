/* Shelfmark index log: remembers why a page could not be indexed.
   Pure functions over a chrome.storage.local-shaped object, so the rules can be
   tested without a browser. */
(function (root, factory) {
  const out = factory();
  root.Shelfmark = Object.assign(root.Shelfmark || {}, { indexLog: out });
  if (typeof module !== 'undefined' && module.exports) module.exports = out;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const KEY = 'indexFailures';
  const MAX_ENTRIES = 200;

  // One line a person can read, for one reason.
  function describeReason(reason, detail) {
    const d = detail || {};
    if (reason === 'timeout') {
      const seconds = Math.max(1, Math.round((d.timeoutMs || 15000) / 1000));
      return 'timed out after ' + seconds + 's';
    }
    if (reason === 'http') return d.status ? 'the site answered ' + d.status : 'the site answered with an error';
    if (reason === 'empty') return 'no readable text on the page';
    if (reason === 'store') return 'the page text could not be saved';
    if (reason === 'not-http') return 'not a web page';
    return 'could not be reached';
  }

  // Turn a thrown error into a reason. An abort means our own deadline fired.
  function classify(error, timeoutMs) {
    const name = error && error.name;
    if (name === 'AbortError' || name === 'TimeoutError') {
      return { reason: 'timeout', message: describeReason('timeout', { timeoutMs: timeoutMs }) };
    }
    return { reason: 'network', message: describeReason('network') };
  }

  // One mutation at a time. Two indexing runs that read the same list and then
  // write it back would otherwise lose one of the two changes.
  let chain = Promise.resolve();
  function serialise(task) {
    const run = chain.then(task, task);
    chain = run.then(function () { return null; }, function () { return null; });
    return run;
  }

  async function read(storage) {
    if (!storage || typeof storage.get !== 'function') return [];
    let data = null;
    try {
      data = await storage.get(KEY);
    } catch (e) {
      return [];
    }
    const list = data && data[KEY];
    return Array.isArray(list) ? list : [];
  }

  async function write(storage, list) {
    if (!storage || typeof storage.set !== 'function') return list;
    await storage.set({ [KEY]: list });
    return list;
  }

  // Record one failure, replacing any earlier entry for the same URL so the list
  // stays one row per page instead of growing with every attempt.
  function record(storage, entry, now) {
    return serialise(function () { return writeRecord(storage, entry, now); });
  }

  async function writeRecord(storage, entry, now) {
    const url = entry && entry.url;
    if (!url) return read(storage);
    const list = await read(storage);
    const kept = list.filter(function (item) { return item && item.url !== url; });
    const previous = list.find(function (item) { return item && item.url === url; });
    kept.unshift({
      url: url,
      title: entry.title || url,
      reason: entry.reason || 'network',
      message: entry.message || describeReason(entry.reason),
      at: typeof now === 'number' ? now : (entry.at || Date.now()),
      attempts: previous && previous.attempts ? previous.attempts + 1 : 1
    });
    return write(storage, kept.slice(0, MAX_ENTRIES));
  }

  function clear(storage, url) {
    return serialise(function () { return writeClear(storage, url); });
  }

  async function writeClear(storage, url) {
    const list = await read(storage);
    const kept = list.filter(function (item) { return item && item.url !== url; });
    if (kept.length === list.length) return list;
    return write(storage, kept);
  }

  async function list(storage) {
    return read(storage);
  }

  // "2 pages could not be indexed: 1 timed out after 15s, 1 the site answered 404"
  function summarise(entries) {
    const items = (entries || []).filter(Boolean);
    if (!items.length) return { count: 0, reasons: [], message: '' };
    const counts = new Map();
    for (const item of items) {
      const key = item.message || describeReason(item.reason);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const reasons = [...counts.entries()].map(function (pair) { return { message: pair[0], count: pair[1] }; });
    const total = items.length;
    const message = total + (total === 1 ? ' page could not be indexed: ' : ' pages could not be indexed: ') +
      reasons.map(function (r) { return r.count + ' ' + r.message; }).join(', ');
    return { count: total, reasons: reasons, message: message };
  }

  return {
    KEY: KEY,
    MAX_ENTRIES: MAX_ENTRIES,
    describeReason: describeReason,
    classify: classify,
    read: read,
    record: record,
    clear: clear,
    list: list,
    summarise: summarise
  };
});
