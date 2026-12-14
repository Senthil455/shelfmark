/* Demo data so the UI can be previewed (and screenshotted) without browser APIs. */
window.ShelfmarkDemo = {
  lastSaved: {
    id: 'd10',
    url: 'https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/bookmarks',
    title: 'bookmarks - Mozilla | MDN',
    folder: 'Dev',
    parentId: '2',
    at: Date.now()
  },
  bookmarks: [
    { id: 'd1', url: 'https://github.com/garrytan/gstack', title: 'garrytan/gstack: my Claude Code setup', dateAdded: Date.now() - 21 * 86400000 },
    { id: 'd2', url: 'https://zektek.com/shelved/', title: 'Shelved - Revisit forgotten bookmarks', dateAdded: Date.now() - 34 * 86400000 },
    { id: 'd3', url: 'https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/bookmarks', title: 'bookmarks - Mozilla | MDN', dateAdded: Date.now() - 9 * 86400000 },
    { id: 'd4', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', title: 'Build a Chrome extension in 20 minutes', dateAdded: Date.now() - 47 * 86400000 },
    { id: 'd5', url: 'https://karakeep.app', title: 'Karakeep - the bookmark-everything app', dateAdded: Date.now() - 63 * 86400000 },
    { id: 'd6', url: 'https://sqlite.org/whentouse.html', title: 'Appropriate Uses For SQLite', dateAdded: Date.now() - 96 * 86400000 },
    { id: 'd7', url: 'https://www.smashingmagazine.com/2023/02/guide-css-grid/', title: 'A complete guide to CSS grid', dateAdded: Date.now() - 12 * 86400000 },
    { id: 'd8', url: 'https://danluu.com/cocktail-ideas/', title: 'Cocktail ideas for a small party', dateAdded: Date.now() - 120 * 86400000 },
    { id: 'd9', url: 'https://ciechanow.ski/gears/', title: 'Gears, an interactive explainer', dateAdded: Date.now() - 18 * 86400000 }
  ],
  pages: [
    { url: 'https://github.com/garrytan/gstack', title: 'garrytan/gstack', addedAt: Date.now() - 21 * 86400000, text: 'gstack is an opinionated pack of slash commands for Claude Code. It includes office hours, code review, QA with a real browser, security audits and release automation. MIT licensed and completely free to use.' },
    { url: 'https://karakeep.app', title: 'Karakeep', addedAt: Date.now() - 63 * 86400000, text: 'Karakeep is a self-hosted bookmark-everything app with AI tagging. It supports local models through Ollama for auto-tagging and full-text search of your saved pages.' },
    { url: 'https://sqlite.org/whentouse.html', title: 'Appropriate Uses For SQLite', addedAt: Date.now() - 96 * 86400000, text: 'SQLite is not a client/server database engine. It competes not with MySQL or PostgreSQL but with fopen(). Any site that has many concurrent writers should use a client/server database instead.' },
    { url: 'https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/bookmarks', title: 'bookmarks - Mozilla | MDN', addedAt: Date.now() - 9 * 86400000, text: 'The bookmarks API lets an extension interact with and manipulate the browser bookmark system. Permissions: bookmarks. You can search, create, move and remove bookmarks and folders.' },
    { url: 'https://ciechanow.ski/gears/', title: 'Gears', addedAt: Date.now() - 18 * 86400000, text: 'Interactive article about gears, gear ratios and how they transmit motion. Includes animated diagrams of involute gear teeth and planetary gear sets.' }
  ],
  topics: [
    { folder: 'Dev', items: [
      { title: 'bookmarks - Mozilla | MDN', url: 'https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/bookmarks' },
      { title: 'garrytan/gstack: my Claude Code setup', url: 'https://github.com/garrytan/gstack' },
      { title: 'A complete guide to CSS grid', url: 'https://www.smashingmagazine.com/2023/02/guide-css-grid/' },
      { title: 'Appropriate Uses For SQLite', url: 'https://sqlite.org/whentouse.html' },
      { title: 'Gears, an interactive explainer', url: 'https://ciechanow.ski/gears/' }
    ] },
    { folder: 'Reading', items: [
      { title: 'Cocktail ideas for a small party', url: 'https://danluu.com/cocktail-ideas/' },
      { title: 'Shelved - Revisit forgotten bookmarks', url: 'https://zektek.com/shelved/' }
    ] },
    { folder: 'Videos', items: [
      { title: 'Build a Chrome extension in 20 minutes', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }
    ] },
    { folder: 'Products', items: [
      { title: 'Karakeep - the bookmark-everything app', url: 'https://karakeep.app' }
    ] }
  ]
};
