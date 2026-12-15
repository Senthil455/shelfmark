/* The duplicate finder suggests groups without changing bookmarks. */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const duplicates = require('../lib/duplicates.js');
const host = 'https://example.com';

const cases = [
  ['identical URLs', ['/a', '/a'], [2]],
  ['a trailing slash, fragment, scheme and www', ['/docs/', 'http://example.com/docs#install', 'https://www.example.com/docs'], [3]],
  ['tracking parameters', ['/post', '/post?utm_source=twitter&utm_medium=social'], [2]],
  ['different page numbers', ['/list?page=1', '/list?page=2'], []],
  ['query order', ['/s?b=2&a=1', '/s?a=1&b=2'], [2]],
  ['unique paths', ['/a', '/b', '/c'], []],
  ['case-sensitive paths', ['/Report', '/report'], []]
];

for (const [name, urls, expected] of cases) {
  test(name, () => {
    const items = urls.map((url, index) => ({ id: String(index), url: url.startsWith('/') ? host + url : url, dateAdded: index + 1 }));
    assert.deepEqual(duplicates.groups(items).map((group) => group.items.length), expected);
  });
}

test('the oldest save leads the group, and the biggest group comes first', () => {
  const keys = ['z', 'z', 'y', 'y', 'y'];
  const dates = [9, 2, 1, 3, 4];
  const groups = duplicates.groups(keys.map((key, i) => ({ id: String(i + 1), url: host + '/' + key, dateAdded: dates[i] })));
  assert.deepEqual(groups.map((group) => group.items.map((item) => item.id)), [['3', '4', '5'], ['2', '1']]);
});

test('anything that is not a web page is ignored', () => {
  const urls = ['chrome://bookmarks', 'file:///tmp/a.html', '', null];
  assert.deepEqual(urls.map(duplicates.normalizeUrl), ['', '', '', '']);
  assert.deepEqual(duplicates.groups([0, 1].map((id) => ({ id, url: urls[0] }))), []);
});
