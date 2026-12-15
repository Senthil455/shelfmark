/* One version, in three places, or a release ships the wrong number.
   The manifests and package.json must agree, and the changelog must have a
   heading for whatever they say. */
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');

const chromeManifest = JSON.parse(read('manifest.json'));
const firefoxManifest = JSON.parse(read('manifest.firefox.json'));
const pkg = JSON.parse(read('package.json'));
const changelog = read('CHANGELOG.md');

test('both manifests carry the same version', () => {
  assert.strictEqual(chromeManifest.version, firefoxManifest.version);
});

test('the manifests and package.json carry the same version', () => {
  assert.strictEqual(chromeManifest.version, pkg.version);
});

test('the version reads as three numbers', () => {
  assert.match(chromeManifest.version, /^\d+\.\d+\.\d+$/);
});

test('the changelog has a heading for the version being shipped', () => {
  assert.ok(
    changelog.includes('## [' + chromeManifest.version + ']'),
    'CHANGELOG.md has no "## [' + chromeManifest.version + ']" heading'
  );
});
