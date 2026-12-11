# Tests for the page checks

Each check in `scripts/` is a self-running script that the extension injects
into a tab. The tests do the same thing in headless Chromium: open a small
fixture page, inject the script, drive it the way a person would (click Run,
hover, press Tab, pick a zoom mode) and assert on what its panel reports.

All network requests are blocked, so the suite is deterministic and no page
text leaves the machine. This means:

- the language check runs with local rules only (no LanguageTool);
- the accessibility check is tested twice: with axe-core injected from
  `node_modules` (the path people get in the extension) and with its
  built-in fallback, which is what runs when axe cannot load. The axe tests
  are skipped, and reported as skipped, if axe-core is not installed;
- the links check only covers anchors and external links, not fetching
  internal URLs.

## Run

The suite needs Node 24 or later (`nvm use` reads `.nvmrc`).

    npm install
    npx playwright install chromium
    npm test

## In the pipeline

`.github/workflows/ci.yml` runs `npm run check`, `npm test` and the extension
build on every push and pull request. It installs Chromium with
`npx playwright install chromium --with-deps`, so the browser always matches the
`playwright` version in `package.json`.

## Coverage (experimental)

    npm run coverage

This records V8 coverage of the injected scripts and prints statement, branch
and function coverage per script, counted the way SonarQube counts them. It
has not yet been validated against a full run, so treat its figures with care.

## Layout

- `helpers.mjs` opens fixture pages, injects scripts and reads panels. The
  file names in `FILES` must match the names in `scripts/`.
- `all-checks.test.mjs` runs for every check: the panel opens without page
  errors, its clear function removes it, and opening a check closes the one
  already open.
- One `*.test.mjs` per check covers what that check should flag and what it
  should leave alone.

When you add a rule to a check, add one fixture that should trigger it and
one that should not.
