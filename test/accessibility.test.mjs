import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasAxe, html, inject, injectAxe, openPage, panelText } from './helpers.mjs';

async function run(body, { axe = false } = {}) {
  const page = await openPage(html(body));
  if (axe) await injectAxe(page);
  await inject(page, 'accessibility');
  await page.waitForFunction(() => /automatic/.test(document.getElementById('a11y-panel')?.innerText || ''), null, {
    timeout: 10000,
  });
  const t = await panelText(page, 'accessibility');
  assert.deepEqual(page.errors, []);
  await page.done();
  return t;
}

// With axe-core: what people get in the extension, which ships axe.min.js.
// axe-core is a dev dependency, so these run in CI. Without it, they are skipped, not passed.
const noAxe = !hasAxe && 'axe-core is not installed: run npm install';

test('uses axe-core when it is available', { skip: noAxe }, async () => {
  const t = await run('<main><h1>Hi</h1></main>', { axe: true });
  assert.match(t, /axe-core 4\.10/);
  assert.doesNotMatch(t, /axe was blocked/);
});

test('axe flags a button with no name and an image with no alt', { skip: noAxe }, async () => {
  const t = await run('<main><h1>Title</h1><button></button><img src="a.png"></main>', { axe: true });
  assert.match(t, /Buttons must have discernible text/);
  assert.match(t, /Images must have alternative text/);
});

test('axe finds nothing automatic on a clean page', { skip: noAxe }, async () => {
  const t = await run('<main><h1>Hello</h1><p>Plain text.</p><button style="padding:12px">Save</button></main>', {
    axe: true,
  });
  assert.match(t, /^Accessibility 0 automatic/);
});

// Without axe-core: the built-in checks the script falls back to when axe cannot load.
test('falls back to the built-in checks when axe cannot load', async () => {
  const t = await run('<main><h1>Hi</h1></main>');
  assert.match(t, /axe was blocked/);
});

test('fallback flags a button with no name, a heading jump and vague link text', async () => {
  const t = await run('<main><h1>Title</h1><h3>Jump</h3><a href="#a">here</a><button></button></main>');
  assert.match(t, /4\.1\.2 Control has no accessible name/);
  assert.match(t, /1\.3\.1 Heading level skips/);
  assert.match(t, /2\.4\.4 Link text does not say where it goes/);
});

test('fallback finds nothing automatic on a clean page but keeps the manual checklist', async () => {
  const t = await run('<main><h1>Hello</h1><p>Plain text.</p><button style="padding:12px">Save</button></main>');
  assert.match(t, /^Accessibility 0 automatic/);
  assert.match(t, /CHECK BY HAND \(\d+\)/i);
});
