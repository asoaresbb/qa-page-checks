# QA Page Checks

A Chrome and Edge extension (Manifest V3) with eleven QA checks you run on any web page,
without pasting anything into the console. Each check draws its findings on the page and
lists them in a panel you can copy into a bug report or test notes.

![The extension menu next to a page where the Landmarks & headings check has outlined each region and listed the landmarks and headings in its panel](docs/screenshot.png)

## The checks

| Check                    | What it looks at                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| **Language**             | Spelling, terms and style with local rules (EN/DE), plus optional grammar via LanguageTool (EN/DE/FR/IT) |
| **Link analysis**        | Broken links, missing sections, redirects, other-language pages, vague link text                         |
| **Product copy**         | In-product strings against common UX writing guidelines                                                  |
| **Accessibility**        | WCAG 2.2 AA with axe-core, plus a guided checklist for what needs a human                                |
| **Focus order**          | Walks the page with Tab, draws the keyboard order and flags traps                                        |
| **Landmarks & headings** | The regions and heading outline a screen reader uses                                                     |
| **Screen reader**        | What a screen reader would announce for any element                                                      |
| **Zoom, text & spacing** | Zoom, larger text and text spacing: what overflows or clips                                              |
| **SEO & metadata**       | Title, description, canonical, Open Graph, Twitter cards, headings, alt text                             |
| **Performance**          | Load timings, Core Web Vitals and the heaviest resources                                                 |
| **Colour & contrast**    | The page as each colour-vision deficiency sees it (Machado 2009), and text contrast (WCAG 2.2 and APCA)  |

The checks are rules of thumb: they find likely problems quickly, and they do not replace a
person reading the page.

## Install

1. Get the extension, either way:
   - clone this repository, run `npm install` and use the repository folder, or
   - build the zip with `npm run build:extension` and unzip `dist/qa-page-checks-<version>.zip`.
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and pick the folder that contains `manifest.json`.
4. Click the QA Page Checks icon in the toolbar on any normal web page and pick a check.

Checks can't run on browser pages such as `chrome://` or the web store.

To update, `git pull` (or unzip the new build), then click the reload icon on the extension
in `chrome://extensions`.

## How it works

- **One source for every check.** Each check is a self-contained browser script in `scripts/`.
  The extension injects it into the current tab, and it also runs when pasted into the
  browser console.
- **External links** are checked only in the extension: `background.js` makes those requests,
  which a script in the page can't do. When a script is pasted into the console, external
  links are listed for manual review.
- **Grammar** is optional and goes to a LanguageTool server. The Language check opens its
  options first, and nothing is sent until you press **Run** (see [Privacy](#privacy)).
- **Help.** The (?) icon in the popup opens [the checks](#the-checks) section of this README.

## Develop

Needs Node 24 (`nvm use` reads `.nvmrc`).

```sh
npm install
npx playwright install chromium   # once, for the tests
```

| Command                                      | What it does                                                                                                                             |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                                   | Runs the 82 tests: each check injected into small fixture pages in headless Chromium, network blocked ([test/README.md](test/README.md)) |
| `npm run check`                              | Biome lint and format check, as in CI                                                                                                    |
| `npm run format`                             | Formats the code with Biome                                                                                                              |
| `npm run lint`                               | Lint only                                                                                                                                |
| `npm run build:extension`                    | Builds `dist/extension/` and `dist/qa-page-checks-<version>.zip`                                                                         |
| `npm run release:patch` (`:minor`, `:major`) | Raises the version in `manifest.json`                                                                                                    |

To change a check:

1. Edit the script in `scripts/`. Keep it a plain browser script: no imports, no bundler.
2. Add a test fixture that should trigger the change and one that should not.
3. Run `npm run check` and `npm test`.

GitHub Actions (`.github/workflows/ci.yml`) runs the check, the tests and the build on every
push to `main` and every pull request, and keeps the zip as a workflow artifact for 30 days.

## Privacy

The checks run in your browser and keep no data. Three of them make network requests:

- **Language**, only with **Grammar** ticked and only after you press **Run**: the text of the
  page goes to LanguageTool's public service at `https://api.languagetool.org/v2/check`,
  which asks you to confirm first. Untick Grammar for drafts or private pages; the local
  rules still run. To use your own server instead, set `CONFIG.grammarServer` at the top of
  `scripts/language.js` to its `/v2/check` endpoint, for example
  `http://localhost:8081/v2/check` for a self-hosted LanguageTool, or to `''` to turn grammar
  off.
- **Link analysis** requests each link on the page to see whether it works: same-site links
  from the page, external links from the extension's background worker (status only, no
  response body kept).
- **Accessibility** uses the axe-core copy bundled with the extension. Only when the script is
  pasted into the console without axe-core does it try to load axe-core from cdnjs.

The extension asks for `activeTab`, `scripting` and access to all sites, which the link and
grammar requests need.

## Folder layout

```
manifest.json          extension config
popup.html, popup.js   the extension menu
background.js          service worker for external link checks and grammar requests
icons/                 toolbar icons
fonts/                 Montserrat, the popup typeface
scripts/               the eleven checks, the single source
  catalog.json         titles and descriptions the popup shows
  axe.min.js           axe-core (third party, not linted)
tools/                 extension build, version bump and coverage report
test/                  Playwright tests, one file per check
.github/workflows/     CI
```

## Third party

- [axe-core](https://github.com/dequelabs/axe-core) by Deque Systems, under the Mozilla Public
  License 2.0: `scripts/axe.min.js`; the build takes it from `node_modules`.
- [Montserrat](https://github.com/JulietaUla/Montserrat) by The Montserrat Project Authors,
  under the SIL Open Font License 1.1: `fonts/Montserrat-VariableFont_wght.ttf`.

## Context

Personal project, November and December 2026.

## Licence

MIT. axe-core and Montserrat keep their own licences, listed above.
