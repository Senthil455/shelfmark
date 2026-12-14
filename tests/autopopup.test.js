const test = require('node:test');
const assert = require('node:assert');
const { shouldOpen, isWebUrl, BURST_MS } = require('../lib/autopopup.js');

const NOW = 1_000_000_000_000;
const web = { id: '9', url: 'https://example.com/page', title: 'Example', dateAdded: NOW };

test('opens for a single page saved by hand', () => {
  assert.strictEqual(shouldOpen({ node: web, settings: {}, recent: [], now: NOW }), true);
});

test('stays shut when the preference is off', () => {
  assert.strictEqual(shouldOpen({ node: web, settings: { popupOnSave: false }, recent: [], now: NOW }), false);
});

test('stays shut for folders and non-web urls', () => {
  assert.strictEqual(shouldOpen({ node: { id: '1', title: 'Folder' }, settings: {}, recent: [], now: NOW }), false);
  assert.strictEqual(shouldOpen({ node: { id: '2', url: 'chrome://extensions' }, settings: {}, recent: [], now: NOW }), false);
  assert.strictEqual(shouldOpen({ node: { id: '3', url: 'file:///tmp/x.html' }, settings: {}, recent: [], now: NOW }), false);
  assert.strictEqual(shouldOpen({ node: { id: '4', url: 'javascript:void(0)' }, settings: {}, recent: [], now: NOW }), false);
});

test('stays shut during a bulk import', () => {
  const recent = [NOW - 300, NOW - 120];
  assert.strictEqual(shouldOpen({ node: web, settings: {}, recent, now: NOW }), false);
});

test('opens again once the burst window has passed', () => {
  const recent = [NOW - BURST_MS - 50, NOW - BURST_MS - 10];
  assert.strictEqual(shouldOpen({ node: web, settings: {}, recent, now: NOW }), true);
});

test('one earlier save inside the window still opens', () => {
  assert.strictEqual(shouldOpen({ node: web, settings: {}, recent: [NOW - 400], now: NOW }), true);
});

test('stays shut for a bookmark restored with an old date', () => {
  const restored = { id: '5', url: 'https://example.com/old', dateAdded: NOW - 86_400_000 };
  assert.strictEqual(shouldOpen({ node: restored, settings: {}, recent: [], now: NOW }), false);
});

test('isWebUrl only accepts http and https', () => {
  assert.strictEqual(isWebUrl('https://a.example'), true);
  assert.strictEqual(isWebUrl('http://a.example'), true);
  assert.strictEqual(isWebUrl('HTTPS://A.EXAMPLE'), true);
  assert.strictEqual(isWebUrl('edge://settings'), false);
  assert.strictEqual(isWebUrl(''), false);
  assert.strictEqual(isWebUrl(null), false);
});
