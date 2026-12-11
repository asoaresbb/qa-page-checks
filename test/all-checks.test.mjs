// Behaviour every check must share: it opens its panel without errors,
// cleans up after itself, and closes any other check that was open.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, PANELS } from './helpers.mjs';

const page0 = html(
  '<header>Top</header><main><h1>Page</h1><p>Some text.</p><a href="#x">Link</a><button>Save</button></main><footer>End</footer>',
);

for (const check of Object.keys(PANELS)) {
  const [panelId, clearFn] = PANELS[check];

  test(`${check}: opens its panel without page errors`, async () => {
    const page = await openPage(page0);
    await inject(page, check);
    if (check === 'language') await page.click('#lc-opts [data-o=run]');
    await page.waitForSelector('#' + panelId, { timeout: 10000 });
    assert.deepEqual(page.errors, []);
    await page.done();
  });

  test(`${check}: its clear function removes the panel`, async () => {
    const page = await openPage(page0);
    await inject(page, check);
    if (check === 'language') await page.click('#lc-opts [data-o=run]');
    await page.waitForSelector('#' + panelId, { timeout: 10000 });
    await page.evaluate((fn) => window[fn](), clearFn);
    assert.equal(await page.$('#' + panelId), null);
    await page.done();
  });
}

test('opening a check closes the one already open', async () => {
  const page = await openPage(page0);
  await inject(page, 'landmarks');
  await page.waitForSelector('#lm-panel');
  await inject(page, 'seo');
  await page.waitForSelector('#seo-panel');
  assert.equal(await page.$('#lm-panel'), null);
  await page.done();
});
