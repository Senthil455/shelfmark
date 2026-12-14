const test = require('node:test');
const assert = require('node:assert');
const log = require('../lib/index-log.js');

function fakeStorage() {
  const data = {};
  return {
    data: data,
    get: async function (key) { return { [key]: data[key] }; },
    set: async function (patch) { Object.assign(data, patch); }
  };
}

test('a timeout reason names the deadline that was missed', () => {
  assert.strictEqual(log.describeReason('timeout', { timeoutMs: 15000 }), 'timed out after 15s');
  assert.strictEqual(log.describeReason('timeout', { timeoutMs: 45000 }), 'timed out after 45s');
  assert.strictEqual(log.describeReason('timeout'), 'timed out after 15s');
});

test('other reasons read as plain sentences', () => {
  assert.strictEqual(log.describeReason('http', { status: 404 }), 'the site answered 404');
  assert.strictEqual(log.describeReason('http', {}), 'the site answered with an error');
  assert.strictEqual(log.describeReason('empty'), 'no readable text on the page');
  assert.strictEqual(log.describeReason('not-http'), 'not a web page');
  assert.strictEqual(log.describeReason('network'), 'could not be reached');
});

test('an abort from our own deadline is a timeout, anything else is the network', () => {
  const abort = new Error('aborted');
  abort.name = 'AbortError';
  assert.deepStrictEqual(log.classify(abort, 15000), { reason: 'timeout', message: 'timed out after 15s' });
  assert.deepStrictEqual(log.classify(new Error('dns'), 15000), { reason: 'network', message: 'could not be reached' });
});

test('a failure is stored per URL with its reason and time, and counted', async () => {
  const storage = fakeStorage();
  await log.record(storage, { url: 'https://a.example/', title: 'A', reason: 'timeout', message: 'timed out after 15s' }, 1000);
  const stored = await log.list(storage);
  assert.strictEqual(stored.length, 1);
  assert.deepStrictEqual(stored[0], {
    url: 'https://a.example/',
    title: 'A',
    reason: 'timeout',
    message: 'timed out after 15s',
    at: 1000,
    attempts: 1
  });
});

test('a second failure for the same URL replaces the first and counts the attempt', async () => {
  const storage = fakeStorage();
  await log.record(storage, { url: 'https://a.example/', reason: 'timeout', message: 'timed out after 15s' }, 1000);
  await log.record(storage, { url: 'https://a.example/', reason: 'timeout', message: 'timed out after 45s' }, 2000);
  const stored = await log.list(storage);
  assert.strictEqual(stored.length, 1);
  assert.strictEqual(stored[0].attempts, 2);
  assert.strictEqual(stored[0].message, 'timed out after 45s');
  assert.strictEqual(stored[0].at, 2000);
});

test('a page that later indexes is cleared from the list', async () => {
  const storage = fakeStorage();
  await log.record(storage, { url: 'https://a.example/', reason: 'timeout', message: 'timed out after 15s' }, 1000);
  await log.record(storage, { url: 'https://b.example/', reason: 'http', message: 'the site answered 404' }, 1000);
  await log.clear(storage, 'https://a.example/');
  const stored = await log.list(storage);
  assert.deepStrictEqual(stored.map((item) => item.url), ['https://b.example/']);
});

test('the list never grows past its cap', async () => {
  const storage = fakeStorage();
  for (let i = 0; i < log.MAX_ENTRIES + 20; i++) {
    await log.record(storage, { url: 'https://example.com/' + i, reason: 'network', message: 'could not be reached' }, i);
  }
  assert.strictEqual((await log.list(storage)).length, log.MAX_ENTRIES);
});

test('the summary says how many failed and why, in one line', () => {
  const summary = log.summarise([
    { reason: 'timeout', message: 'timed out after 15s' },
    { reason: 'timeout', message: 'timed out after 15s' },
    { reason: 'http', message: 'the site answered 404' }
  ]);
  assert.strictEqual(summary.count, 3);
  assert.strictEqual(summary.message, '3 pages could not be indexed: 2 timed out after 15s, 1 the site answered 404');
});

test('one failure is described in the singular', () => {
  assert.strictEqual(
    log.summarise([{ reason: 'timeout', message: 'timed out after 15s' }]).message,
    '1 page could not be indexed: 1 timed out after 15s'
  );
});

test('nothing failed means nothing is said', () => {
  assert.deepStrictEqual(log.summarise([]), { count: 0, reasons: [], message: '' });
  assert.deepStrictEqual(log.summarise(null), { count: 0, reasons: [], message: '' });
});
