import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, panelText } from './helpers.mjs';

async function run(head, body = '<h1>Help</h1>') {
  const page = await openPage(html(body, { head }));
  await inject(page, 'seo');
  const t = await panelText(page, 'seo');
  assert.deepEqual(page.errors, []);
  await page.done();
  return t;
}

test('flags missing description, canonical, viewport and social tags', async () => {
  const t = await run('<title>T</title>', '<h1>Help</h1><img src="a.png">');
  assert.match(t, /Add a meta description/);
  assert.match(t, /Add <link rel="canonical">/);
  assert.match(t, /Add a responsive viewport meta tag/);
  assert.match(t, /No Open Graph tags/);
  assert.match(t, /1 of 1 images have no alt/);
});

test('a complete head has nothing to fix', async () => {
  const head =
    '<title>Example help: sharing files safely</title>' +
    '<meta name="description" content="Learn how to share files from your Example account with colleagues and family, safely and with full control.">' +
    '<link rel="canonical" href="https://www.example.com/en/help"><meta name="viewport" content="width=device-width">' +
    '<meta property="og:title" content="x"><meta property="og:description" content="x"><meta property="og:image" content="https://x/y.png">' +
    '<meta property="og:type" content="website"><meta property="og:url" content="https://www.example.com/en/help"><meta name="twitter:card" content="summary">';
  const t = await run(head, '<h1>Help</h1><img src="a.png" alt="A">');
  assert.match(t, /0 to fix/);
});
