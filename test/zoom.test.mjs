import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, panelText } from './helpers.mjs';

async function run(body, mode) {
  const page = await openPage(html(body), { width: 800, height: 600 });
  await inject(page, 'zoom');
  await page.click(`#zm-panel button:has-text("${mode}")`);
  await page.waitForTimeout(300);
  const t = await panelText(page, 'zoom');
  assert.deepEqual(page.errors, []);
  await page.done();
  return t;
}

test('Zoom 200% flags an element that spills past the page width', async () => {
  const t = await run('<div style="width:900px">wide box</div>', 'Zoom 200%');
  assert.match(t, /1 element\(s\) spill past the page width/);
});

test('Zoom 200% flags content clipped by a fixed height', async () => {
  const t = await run(
    '<div style="height:20px;width:200px;overflow:hidden">text that will be cut off once it grows larger than the box</div>',
    'Zoom 200%',
  );
  assert.match(t, /clip their content/);
});

test('waits for a mode before checking', async () => {
  const page = await openPage(html('<p>x</p>'));
  await inject(page, 'zoom');
  assert.match(await panelText(page, 'zoom'), /Pick a mode/);
  await page.done();
});
