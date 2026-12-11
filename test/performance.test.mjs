// Timings vary run to run, so this checks the panel's structure, not values.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, panelText } from './helpers.mjs';

test('reports load timing, Core Web Vitals and resources', async () => {
  const page = await openPage(html('<main><h1>Hi</h1><p>Text</p></main>'));
  await inject(page, 'performance');
  const t = await panelText(page, 'performance');
  assert.match(t, /LOAD TIMING/i);
  assert.match(t, /Time to first byte/);
  assert.match(t, /CORE WEB VITALS/i);
  assert.match(t, /Cumulative layout shift/);
  assert.match(t, /HEAVIEST RESOURCES/i);
  assert.deepEqual(page.errors, []);
  await page.done();
});
