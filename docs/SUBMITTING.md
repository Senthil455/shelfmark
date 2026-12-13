# Submitting to the stores

Two packages are ready and both are built from the same source by
`npm run package`:

- `dist/shelfmark-<version>-chrome.zip` for the Chrome Web Store and for the
  Microsoft Edge Add-ons store
- `dist/shelfmark-<version>-firefox.zip` for addons.mozilla.org, which takes the
  same files with `manifest.firefox.json` inside as `manifest.json`

Neither package includes tests, docs, workflows or the other manifest. Both have
been listed and unzipped to check the contents.

Every store asks the same questions about privacy, and the answers are the same
in each. They are written out below so they only have to be thought about once.

## Before either store

- **Screenshots.** 1280x800, taken in Chrome with a real bookmark library. The
  Chrome store wants at least one and allows five; Edge allows six and treats
  them as optional, but a listing without one looks abandoned.
- **Privacy policy URL.** `https://atul-upadhyay-7.github.io/shelfmark/privacy.html`
  once the Pages site is live. Both stores require this link because the
  extension stores page text and reads browsing history, even though nothing
  leaves the machine.
- **Contact email** for the listing. The store uses it for review questions.
- **An Edge logo**, 1:1, 300x300 recommended, minimum 128x128. The existing
  128x128 icon works.

## Text to paste into the privacy fields

Single purpose:

> Bookmark management. Shelfmark files new bookmarks into topic folders,
> reminds the user about saved pages they never reopened, and searches the text
> of pages they saved. Everything is processed and stored on the user's device.

Permission justifications:

- `bookmarks`: read the bookmark tree to file new bookmarks into folders.
- `storage`: keep the user's settings and sorting rules.
- `alarms`: run the once-a-day reminder check.
- `notifications`: show that reminder.
- `history`: tell whether a saved page has been opened since it was saved, so
  the reminder stops mentioning it.
- Host access to web pages: fetch the page the user has just bookmarked so its
  text can be indexed locally. The request carries no cookies. Nothing is sent
  to the developer or to any third party.

Remote code: **No.**

Data usage: disclose **website content** and **web browsing activity**. Both are
stored locally only. Nothing is sold, nothing is used for advertising, and
nothing is used for a purpose unrelated to bookmark management.

## Firefox, addons.mozilla.org

1. Sign in at https://addons.mozilla.org with a Mozilla account, or register one.
2. Open the Developer Hub and choose **Submit a New Add-on**.
3. Choose **On your own** if the add-on should not be listed publicly yet, or
   **On this site** to list it. On your own still gets the file signed, which is
   what makes Firefox install it; On this site puts it through review first.
4. Upload `dist/shelfmark-<version>-firefox.zip`. The validator runs and reports
   errors and warnings. Errors block the submission; warnings are worth reading.
5. Select the compatible platforms, then continue.
6. Fill in the listing: name, summary, description, category, licence, and the
   privacy policy URL above.
7. Submit for signing or review, then download the signed `.xpi` from the
   developer hub and attach it to the GitHub release. Until it is signed,
   `about:debugging` is the only Firefox route.

The add-on id in `manifest.firefox.json` is `shelfmark@local`. It is worth
changing to something he owns before the first signed submission, because an id
cannot be reused across add-ons and reads oddly in a listing.

## Microsoft Edge, Partner Center

There is no registration fee for Edge extensions.

1. Sign in at https://partner.microsoft.com/dashboard/microsoftedge with a
   Microsoft account, or create the developer account first. Individual account
   is the right type here; it needs a country, a publisher display name and
   contact details.
2. In Partner Center, open **Home**, then the **Edge** card, then
   **Create new extension**.
3. Upload `dist/shelfmark-<version>-chrome.zip` on the package page. Edge takes
   the Chrome package as it is. The only Chrome-specific things to remove are
   `update_url` (Shelfmark has none) and any use of the word "Chrome" in the name
   or description (it has none).
4. **Availability**: visibility and markets.
5. **Properties**: category and the required fields for the listing.
6. **Privacy**: single purpose, permission justifications, remote code, data
   usage, privacy policy URL. The paste-ready answers are above.
7. **Store listings**: extension logo (1:1, 300x300), optional small tile
   (440x280) and large tile (1400x560), screenshots (640x480 or 1280x800, up to
   six), description, search terms.
8. **Certification notes**, then submit. Certification takes as long as it
   takes; Edge publishes the result to the email on the account.

## What only he can do

- Create the Mozilla account and the Partner Center account, and accept both
  developer agreements.
- Take the screenshots in Chrome with his own bookmarks.
- Approve the listing text, because it is published under his name.
- Click submit. Nothing has been submitted anywhere.

## What has not been checked

- Whether either store's validator is happy with the package. Both validate on
  upload, and the first upload is the real test.
- Review times. Chrome says a few days and sometimes weeks; Edge and Mozilla do
  not commit to a number, so nothing here promises one.
