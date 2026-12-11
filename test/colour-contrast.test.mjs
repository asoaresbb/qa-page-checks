import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, panelText } from './helpers.mjs';

async function check(body) {
  const page = await openPage(html(body));
  await inject(page, 'colourContrast');
  await page.click('#cb-panel button:has-text("Check contrast")');
  await page.waitForFunction(() => /contrast minimum/.test(document.getElementById('cb-panel')?.innerText || ''));
  const t = await panelText(page, 'colourContrast');
  assert.deepEqual(page.errors, []);
  await page.done();
  return t;
}

test('flags light grey text on white', async () => {
  const t = await check('<div style="background:#fff"><p style="color:#bbb">low contrast text</p></div>');
  assert.match(t, /1 text element\(s\) fall below the contrast minimum/);
});

test('passes black text on white', async () => {
  const t = await check('<div style="background:#fff"><p style="color:#000">good text</p></div>');
  assert.match(t, /No text fails the contrast minimum/);
});
