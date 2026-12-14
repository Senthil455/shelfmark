const test = require('node:test');
const assert = require('node:assert');
const log = require('../lib/index-log.js');
const { attemptIndex } = require('../lib/index-attempt.js');

function fakeStorage() {
  const data = {};
  return {
    data: data,
    get: async function (key) { return { [key]: data[key] }; },
    set: async function (patch) { Object.assign(data, patch); }
  };
}

function deps(overrides) {
  const storage = fakeStorage();
  const pages = [];
  const base = {
    storage: storage,
    pages: pages,
    log: log,
    now: 5000,
    fetchPageText: async function () { return { ok: true, text: '<p>hello</p>' }; },
    htmlToText: function (html) { return html.replace(/<[^>]+>/g, '').trim(); },
    pageTitle: function () { return 'A title'; },
    putPage: async function (doc) { pages.push(doc); }
  };
  return Object.assign(base, overrides || {});
}

function abort() {
  const error = new Error('aborted');
  error.name = 'AbortError';
  return error;
}

test('a page that times out is recorded with its reason, not dropped', async () => {
  const d = deps({ fetchPageText: async function () { throw abort(); } });
  const result = await attemptIndex(d, 'https://slow.example/', 'Slow', {});

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.reason, 'timeout');
  assert.strictEqual(result.message, 'timed out after 15s');

  const stored = await log.list(d.storage);
  assert.strictEqual(stored.length, 1);
  assert.strictEqual(stored[0].url, 'https://slow.example/');
  assert.strictEqual(stored[0].reason, 'timeout');
  assert.strictEqual(stored[0].message, 'timed out after 15s');
  assert.strictEqual(stored[0].at, 5000);
  assert.strictEqual(d.pages.length, 0);
});

test('the deadline it was given is the one it reports', async () => {
  const d = deps({ fetchPageText: async function () { throw abort(); } });
  const result = await attemptIndex(d, 'https://slow.example/', 'Slow', { timeoutMs: 45000 });
  assert.strictEqual(result.message, 'timed out after 45s');
  assert.strictEqual((await log.list(d.storage))[0].message, 'timed out after 45s');
});

test('a successful page is stored and any earlier failure for it is cleared', async () => {
  const d = deps();
  await log.record(d.storage, { url: 'https://ok.example/', reason: 'timeout', message: 'timed out after 15s' }, 1);

  const result = await attemptIndex(d, 'https://ok.example/', 'Ok', {});

  assert.deepStrictEqual(result, { ok: true, reason: null, message: '' });
  assert.strictEqual(d.pages.length, 1);
  assert.strictEqual(d.pages[0].title, 'A title');
  assert.strictEqual(d.pages[0].text, 'hello');
  assert.deepStrictEqual(await log.list(d.storage), []);
});

test('an error response is recorded with the status the site gave', async () => {
  const d = deps({ fetchPageText: async function () { return { ok: false, status: 404, text: '' }; } });
  const result = await attemptIndex(d, 'https://gone.example/', 'Gone', {});
  assert.strictEqual(result.reason, 'http');
  assert.strictEqual((await log.list(d.storage))[0].message, 'the site answered 404');
});

test('a page with no readable text is recorded as such', async () => {
  const d = deps({ htmlToText: function () { return ''; } });
  const result = await attemptIndex(d, 'https://empty.example/', 'Empty', {});
  assert.strictEqual(result.reason, 'empty');
  assert.strictEqual((await log.list(d.storage))[0].message, 'no readable text on the page');
});

test('a bookmark that is not a web page is recorded rather than silently skipped', async () => {
  const d = deps();
  const result = await attemptIndex(d, 'chrome://settings', 'Settings', {});
  assert.strictEqual(result.reason, 'not-http');
  assert.strictEqual((await log.list(d.storage))[0].message, 'not a web page');
  assert.strictEqual(d.pages.length, 0);
});

test('the retry can succeed where the first attempt timed out, and then forgets the failure', async () => {
  let calls = 0;
  const deadlines = [];
  const d = deps({
    fetchPageText: async function (url, fetcher, timeoutMs) {
      calls++;
      deadlines.push(timeoutMs);
      if (calls === 1) throw abort();
      return { ok: true, text: '<p>second time lucky</p>' };
    }
  });

  const first = await attemptIndex(d, 'https://slow.example/', 'Slow', {});
  assert.strictEqual(first.ok, false);
  assert.strictEqual((await log.list(d.storage)).length, 1);

  const retry = await attemptIndex(d, 'https://slow.example/', 'Slow', { timeoutMs: 45000 });
  assert.strictEqual(retry.ok, true);
  assert.deepStrictEqual(await log.list(d.storage), []);
  assert.strictEqual(d.pages.length, 1);
  // The whole point of the retry is a longer deadline than the one that failed,
  // so this asserts the deadline it was actually given rather than trusting it.
  assert.deepStrictEqual(deadlines, [15000, 45000]);
});

test('a page that cannot be written down is recorded, not lost', async () => {
  const d = deps({ putPage: async function () { throw new Error('QuotaExceededError'); } });
  const result = await attemptIndex(d, 'https://full.example/', 'Full', {});
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.reason, 'store');
  const stored = await log.list(d.storage);
  assert.strictEqual(stored.length, 1);
  assert.strictEqual(stored[0].message, 'the page text could not be saved');
});

test('two attempts at the same time do not lose one of the two records', async () => {
  const d = deps({ fetchPageText: async function () { throw abort(); } });
  await Promise.all([
    attemptIndex(d, 'https://one.example/', 'One', {}),
    attemptIndex(d, 'https://two.example/', 'Two', {})
  ]);
  const stored = await log.list(d.storage);
  assert.strictEqual(stored.length, 2);
  assert.deepStrictEqual(stored.map((item) => item.url).sort(), ['https://one.example/', 'https://two.example/']);
});
