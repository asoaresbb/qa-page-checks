import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, inject, openPage, panelText } from './helpers.mjs';

async function run(body) {
  const page = await openPage(html(body));
  await inject(page, 'productCopy');
  const t = await panelText(page, 'productCopy');
  assert.deepEqual(page.errors, []);
  await page.done();
  return t;
}

test('flags product-name spelling, em dash and intensifier', async () => {
  const t = await run('<p>Git Hub is great — really.</p>');
  assert.match(t, /^Product copy 3 findings/);
  assert.match(t, /Git Hub → Write the name as GitHub/);
  assert.match(t, /— → No em dashes/);
  assert.match(t, /really → Cut the intensifier/);
});

test('clean copy has no findings', async () => {
  const t = await run('<p>Your code is stored safely on GitHub.</p>');
  assert.match(t, /^Product copy 0 findings/);
  assert.match(t, /No findings against the rule set/);
});

const SPECIALIST = '<p>Your account is audit ready and compliant. Github keeps it.</p>';

test('B2C (the default) flags specialist B2B terms', async () => {
  const t = await run(SPECIALIST);
  assert.match(t, /^Product copy 3 findings/);
  assert.match(t, /audit ready → Specialist term for a B2B audience/);
  assert.match(t, /compliant → Specialist term for a B2B audience/);
});

test('switching to B2B stops flagging specialist terms and keeps the other rules', async () => {
  const page = await openPage(html(SPECIALIST));
  await inject(page, 'productCopy');
  await panelText(page, 'productCopy');
  assert.equal(await page.getAttribute('#cc-panel [data-aud=b2c]', 'aria-pressed'), 'true');
  await page.click('#cc-panel [data-aud=b2b]');
  const t = await panelText(page, 'productCopy');
  const state = {
    pressed: await page.getAttribute('#cc-panel [data-aud=b2b]', 'aria-pressed'),
    panels: (await page.$$('#cc-panel')).length,
    marks: (await page.$$('.cc-mark')).length,
    errors: page.errors,
  };
  await page.done();
  assert.match(t, /^Product copy 1 finding/);
  assert.doesNotMatch(t, /Specialist term/);
  assert.match(t, /Github → Write the name as GitHub/);
  assert.deepEqual(state, { pressed: 'true', panels: 1, marks: 1, errors: [] });
});
