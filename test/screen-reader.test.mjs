import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, panelText } from './helpers.mjs';

const KEY_MSG = /The aria-label looks like a code key, not a label/;

// Hover each element and return what the panel announces for it.
async function hover(body, selector) {
  const page = await openPage(html(body));
  await inject(page, 'screenReader');
  await page.hover(selector);
  await page.waitForFunction(() => /Name from/.test(document.getElementById('sr-panel')?.innerText || ''));
  const t = await panelText(page, 'screenReader');
  assert.deepEqual(page.errors, []);
  await page.done();
  return t;
}

test('announces name, role and where the name comes from', async () => {
  const t = await hover('<button id="b">Save</button>', '#b');
  assert.match(t, /“Save”, button/);
  assert.match(t, /Name from: text/);
});

test('flags a control with no name', async () => {
  const t = await hover('<button id="b"></button>', '#b');
  assert.match(t, /No name: a screen reader announces only “button”/);
});

test('flags an image with no alt', async () => {
  const t = await hover('<img id="i" src="a.png" width="40" height="40">', '#i');
  assert.match(t, /Image has no alt/);
});

test('flags a field named only by its placeholder', async () => {
  const t = await hover('<input id="f" placeholder="Email">', '#f');
  assert.match(t, /Only a placeholder names this field/);
});

// Unresolved translation keys in aria-label
for (const key of [
  'app.user.login.loginModule.button.microsoft.ariaLabel',
  'files.file.actionBar.defaultState.folderName.iconButton.goHome.label',
  'auth.login.title',
]) {
  test(`flags a code key in aria-label: ${key}`, async () => {
    const t = await hover(`<button id="b" aria-label="${key}">Visible</button>`, '#b');
    assert.match(t, KEY_MSG);
  });
}

for (const label of [
  'Close.',
  'Loading...',
  'Saving…',
  'Sign in with Microsoft.',
  'Go to home. Opens the folder',
  'v2.6.0',
  '1.5 GB',
  'example.com',
  'www.example.ch',
  'https://example.com/help',
  'help.example.com/en',
  'support@example.com',
]) {
  test(`does not flag a normal aria-label: ${label}`, async () => {
    const t = await hover(`<button id="b" aria-label="${label}">x</button>`, '#b');
    assert.doesNotMatch(t, KEY_MSG);
  });
}

test('only checks aria-label: a dotted visible text is not flagged as a code key', async () => {
  const t = await hover('<button id="b">auth.login.title</button>', '#b');
  assert.doesNotMatch(t, KEY_MSG);
});
