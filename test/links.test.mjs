import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, panelText } from './helpers.mjs';

async function run(body) {
  const page = await openPage(html(body));
  await inject(page, 'links');
  const t = await panelText(page, 'links');
  assert.deepEqual(page.errors, []);
  await page.done();
  return t;
}

test('flags an anchor to a section that does not exist', async () => {
  const t = await run('<a href="#nowhere">Settings</a>');
  assert.match(t, /1 broken/);
  assert.match(t, /section that does not exist on this page: #nowhere/);
});

test('accepts an anchor to a section that exists', async () => {
  const t = await run('<a href="#s">Go to settings</a><h2 id="s">Settings</h2>');
  assert.match(t, /0 broken/);
  assert.match(t, /No problems found/);
});

test('flags vague link text', async () => {
  const t = await run('<a href="#s">here</a><h2 id="s">Settings</h2>');
  assert.match(t, /Link text should say where it goes/);
});

test('lists external links to check by hand', async () => {
  const t = await run('<a href="https://example.org/page">Example</a>');
  assert.match(t, /1 external/);
  assert.match(t, /External link: open it to check: https:\/\/example\.org\/page/);
});

test('the panel title is the check name, with the summary below it', async () => {
  const t = await run('<a href="#s">Go to settings</a><h2 id="s">Settings</h2>');
  assert.match(t, /^Link analysis 1 link: 0 broken/);
});
