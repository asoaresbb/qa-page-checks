import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, panelText } from './helpers.mjs';

// Run with local rules only: grammar would call LanguageTool.
async function runLanguage(body, lang = 'en') {
  const page = await openPage(html(body, { lang }));
  await inject(page, 'language');
  await page.uncheck('#lc-opts [data-o=grammar]');
  await page.click('#lc-opts [data-o=run]');
  const text = await panelText(page, 'language');
  assert.deepEqual(page.errors, []);
  await page.done();
  return text;
}

// The public LanguageTool server asks for confirmation before sending page text.
function acceptDialogs(page) {
  page.removeAllListeners('dialog');
  page.on('dialog', (d) => d.accept());
}

test('shows the options first and waits for Run', async () => {
  const page = await openPage(html('<main><p>Text.</p></main>'));
  await inject(page, 'language');
  assert.ok(await page.$('#lc-opts'));
  assert.equal(await page.$('#lc-panel'), null);
  await page.done();
});

test('English: flags misspelling, repeated word, placeholder, product name and login as a verb', async () => {
  const t = await runLanguage(
    '<main><p>We will recieve the the files. Lorem ipsum. Git Hub keeps them. Please login to continue.</p></main>',
  );
  assert.match(t, /recieve → receive/);
  assert.match(t, /the the → Remove the repeated word/);
  assert.match(t, /Lorem ipsum → Replace the placeholder/);
  assert.match(t, /Git Hub → GitHub/);
  assert.match(t, /Please login → log in/);
});

test('English: clean copy has no issues', async () => {
  const t = await runLanguage('<main><p>Your code is stored safely on GitHub.</p></main>');
  assert.match(t, /^Language 0 issues \(0 errors, 0 style\)/);
});

test('German: flags misspelling and mixed Sie and du', async () => {
  const t = await runLanguage(
    '<main><p>Bitte geben Sie Ihre Addresse ein. Du kannst sie später ändern.</p></main>',
    'de',
  );
  assert.match(t, /Language: German/);
  assert.match(t, /Addresse → Adresse/);
  assert.match(t, /Du → Formal address/);
});

test('reports the grammar check as off when it is unticked', async () => {
  const t = await runLanguage('<main><p>Text.</p></main>');
  assert.match(t, /Grammar: local rules only/);
});

test('says the grammar server could not be reached', async () => {
  // Tests block all network requests, the same as being offline.
  const page = await openPage(html('<main><p>Text.</p></main>'));
  acceptDialogs(page);
  await inject(page, 'language');
  await page.click('#lc-opts [data-o=run]');
  const t = await panelText(page, 'language');
  await page.done();
  assert.match(t, /Grammar: off, server unreachable/);
  assert.match(t, /Check your connection and the grammarServer setting/);
  assert.match(t, /Local checks still ran/);
});

test('grammar leaves product names alone (GitHub, JavaScript, WordPress)', async () => {
  const text = 'GitHub hosts JavaScript and WordPress. We will recieve it.';
  const page = await openPage(html('<main><p>' + text + '</p></main>'));
  acceptDialogs(page);
  // Stand in for the extension bridge: LanguageTool flags all four words as misspelt.
  await page.evaluate((text) => {
    const match = (word, fix) => ({
      offset: text.indexOf(word),
      length: word.length,
      replacements: [{ value: fix }],
      rule: { issueType: 'misspelling' },
      message: 'Possible spelling mistake',
    });
    window.__qaGrammar = async () => ({
      data: {
        matches: [
          match('GitHub', 'Git Hub'),
          match('JavaScript', 'Java Script'),
          match('WordPress', 'Word Press'),
          match('recieve', 'receive'),
        ],
      },
    });
  }, text);
  await inject(page, 'language');
  await page.click('#lc-opts [data-o=run]');
  const t = await panelText(page, 'language');
  const errors = page.errors;
  await page.done();
  assert.deepEqual(errors, []);
  assert.doesNotMatch(t, /GitHub →|JavaScript →|WordPress →/);
  assert.match(t, /recieve → receive/);
});

// Run, optionally reopen Options and run again, then press the panel's X.
async function closeAfterRuns(rerunFromOptions) {
  const page = await openPage(html('<main><p>We will recieve it.</p></main>'));
  await inject(page, 'language');
  await page.uncheck('#lc-opts [data-o=grammar]');
  await page.click('#lc-opts [data-o=run]');
  if (rerunFromOptions) {
    await page.click('#lc-panel button[aria-label=Options]');
    await page.uncheck('#lc-opts [data-o=grammar]');
    await page.click('#lc-opts [data-o=run]');
  }
  await page.click('#lc-panel button[aria-label=Close]');
  const state = {
    panel: !!(await page.$('#lc-panel')),
    marks: (await page.$$('.lc-mark')).length,
    errors: page.errors,
  };
  await page.done();
  return state;
}

test('the X closes the results panel', async () => {
  assert.deepEqual(await closeAfterRuns(false), { panel: false, marks: 0, errors: [] });
});

test('the X still closes the results panel after running again from Options', async () => {
  assert.deepEqual(await closeAfterRuns(true), { panel: false, marks: 0, errors: [] });
});

test('the summary says "1 error", not "1 errors"', async () => {
  const t = await runLanguage('<main><p>We will recieve it.</p></main>');
  assert.match(t, /^Language 1 issue \(1 error, 0 style\)/);
});
