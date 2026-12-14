const test = require('node:test');
const assert = require('node:assert');
const { fetchPageText, DEFAULT_TIMEOUT_MS } = require('../lib/index-fetch.js');

test('fetches page text without sending credentials and follows redirects', async () => {
  let requestOptions;
  const result = await fetchPageText('https://example.com/page', function (url, options) {
    assert.strictEqual(url, 'https://example.com/page');
    requestOptions = options;
    return Promise.resolve({ ok: true, text: function () { return Promise.resolve('<p>Page</p>'); } });
  }, 100);

  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.text, '<p>Page</p>');
  assert.strictEqual(requestOptions.credentials, 'omit');
  assert.strictEqual(requestOptions.redirect, 'follow');
  assert.ok(requestOptions.signal instanceof AbortSignal);
  assert.strictEqual(DEFAULT_TIMEOUT_MS, 15000);
});

test('returns non-success responses without reading their body', async () => {
  let bodyRead = false;
  const result = await fetchPageText('https://example.com/missing', function () {
    return Promise.resolve({ ok: false, text: function () { bodyRead = true; } });
  }, 100);

  assert.deepStrictEqual(result, { ok: false, text: '' });
  assert.strictEqual(bodyRead, false);
});

test('aborts when the response headers never arrive', async () => {
  let signal;
  const pendingFetch = fetchPageText('https://example.com/slow', function (url, options) {
    signal = options.signal;
    return new Promise(function (resolve, reject) {
      options.signal.addEventListener('abort', function () {
        const error = new Error('aborted');
        error.name = 'AbortError';
        reject(error);
      }, { once: true });
    });
  }, 10);

  await assert.rejects(pendingFetch, { name: 'AbortError' });
  assert.strictEqual(signal.aborted, true);
});

test('aborts when the response body never finishes', async () => {
  let signal;
  const pendingRead = fetchPageText('https://example.com/stream', function (url, options) {
    signal = options.signal;
    return Promise.resolve({
      ok: true,
      text: function () {
        return new Promise(function (resolve, reject) {
          options.signal.addEventListener('abort', function () {
            const error = new Error('aborted');
            error.name = 'AbortError';
            reject(error);
          }, { once: true });
        });
      }
    });
  }, 10);

  await assert.rejects(pendingRead, { name: 'AbortError' });
  assert.strictEqual(signal.aborted, true);
});
