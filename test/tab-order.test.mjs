import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, panelText } from './helpers.mjs';

async function walk(body, tabs, { clickFirst = true } = {}) {
  const page = await openPage(html(body));
  await inject(page, 'tabOrder');
  // Clicking the page sets where Tab starts, as the panel tells people to do.
  if (clickFirst) await page.mouse.click(1, 1);
  for (let i = 0; i < tabs; i++) await page.keyboard.press('Tab');
  return page;
}

test('numbers each Tab stop on the page', async () => {
  const page = await walk('<p>Start</p><a href="#1">One</a> <a href="#2">Two</a> <a href="#3">Three</a>', 3);
  assert.equal(await page.$$eval('.to-badge', (b) => b.length), 3);
  assert.match(await panelText(page, 'tabOrder'), /3 stops so far/);
  assert.deepEqual(page.errors, []);
  await page.done();
});

// Positive tabindex is reached first only when Tab starts from the top of the
// document, so this test does not click the page first.
test('shows a positive tabindex on the stop', async () => {
  const page = await walk('<p>Start</p><a href="#1">One</a> <button tabindex="3">Jumps the queue</button>', 1, {
    clickFirst: false,
  });
  assert.match(await panelText(page, 'tabOrder'), /tabindex=3/);
  await page.done();
});

test('flags an element with no visible focus', async () => {
  const page = await walk('<style>a:focus{outline:none}</style><p>Start</p><a href="#1">No ring</a>', 1);
  assert.match(await panelText(page, 'tabOrder'), /No visible focus on this element \(2\.4\.7\)/);
  await page.done();
});
