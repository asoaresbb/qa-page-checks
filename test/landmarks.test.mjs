import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, panelText } from './helpers.mjs';

async function run(body) {
  const page = await openPage(html(body));
  await inject(page, 'landmarks');
  const t = await panelText(page, 'landmarks');
  assert.deepEqual(page.errors, []);
  await page.done();
  return t;
}

test('lists landmarks and headings of a well-built page with no problems', async () => {
  const t = await run('<header>h</header><nav>n</nav><main><h1>A</h1><h2>B</h2></main><footer>f</footer>');
  assert.match(t, /No structural problems found/);
  assert.match(t, /LANDMARKS \(4\)/i);
  assert.match(t, /H1 A/);
});

test('flags a missing main landmark', async () => {
  const t = await run('<div><h1>A</h1></div>');
  assert.match(t, /No main landmark/);
});

test('flags a heading jump and more than one H1', async () => {
  const t = await run('<main><h1>A</h1><h1>B</h1><h3>C</h3></main>');
  assert.match(t, /2 H1 headings/);
  assert.match(t, /Heading jumps from H1 to H3/);
});
