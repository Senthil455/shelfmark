/* Shelfmark theme: light, dark, or follow the system.
   Stored next to the other settings so every page agrees, and applied before
   paint by an inline call in each page. No dependencies, no network. */
(function (root) {
  const KEY = 'theme';
  const VALID = ['auto', 'light', 'dark'];
  let current = 'auto';

  function system() {
    try { return root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
    catch (e) { return 'light'; }
  }

  function apply(mode) {
    const next = VALID.indexOf(mode) === -1 ? 'auto' : mode;
    current = next;
    const resolved = next === 'auto' ? system() : next;
    const el = root.document && root.document.documentElement;
    if (el) {
      el.setAttribute('data-theme', resolved);
      el.setAttribute('data-theme-choice', next);
    }
    return resolved;
  }

  function get() { return current; }

  function set(mode) {
    apply(mode);
    try { root.localStorage.setItem(KEY, current); } catch (e) {}
    return current;
  }

  function toggle() {
    return set(apply(current) === 'dark' ? 'light' : 'dark');
  }

  function init() {
    let saved = 'auto';
    try { saved = root.localStorage.getItem(KEY) || 'auto'; } catch (e) {}
    apply(saved);
    try {
      root.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
        if (current === 'auto') apply('auto');
      });
    } catch (e) {}
    return current;
  }

  const api = { init: init, get: get, set: set, toggle: toggle, system: system, VALID: VALID };
  if (root.document) init();
  root.Shelfmark = Object.assign(root.Shelfmark || {}, { theme: api });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
