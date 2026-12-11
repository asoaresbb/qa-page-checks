// Shared test harness for the page-check scripts.
//
// Each check is a self-running script that the extension injects into a tab.
// The tests do the same: load a small fixture page in headless Chromium,
// inject the script, drive it like a person would, and read its panel.
// All network requests are blocked, so the tests are fast, deterministic and
// never send page text anywhere (no LanguageTool, no axe from the CDN).

import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

// Script file per check, as named in scripts/catalog.json.
export const FILES = {
  language: 'language.js',
  links: 'links.js',
  productCopy: 'copy.js',
  accessibility: 'accessibility.js',
  tabOrder: 'taborder.js',
  landmarks: 'landmarks.js',
  screenReader: 'screenreader.js',
  zoom: 'zoom.js',
  seo: 'seo.js',
  performance: 'performance.js',
  colourContrast: 'colorblind.js',
};

// Panel id and clear function each check registers on window.
export const PANELS = {
  language: ['lc-panel', '__lcClear'],
  links: ['lk-panel', '__lkClear'],
  productCopy: ['cc-panel', '__ccClear'],
  accessibility: ['a11y-panel', '__a11yClear'],
  tabOrder: ['to-panel', '__toClear'],
  landmarks: ['lm-panel', '__lmClear'],
  screenReader: ['sr-panel', '__srClear'],
  zoom: ['zm-panel', '__zmClear'],
  seo: ['seo-panel', '__seoClear'],
  performance: ['perf-panel', '__perfClear'],
  colourContrast: ['cb-panel', '__cbClear'],
};

const scriptsDir = fileURLToPath(new URL('../scripts/', import.meta.url));
const cache = new Map();
export const source = (check) => {
  if (!cache.has(check)) cache.set(check, readFileSync(scriptsDir + FILES[check], 'utf8'));
  return cache.get(check);
};

// COVERAGE=1 npm run coverage records V8 block coverage of the injected
// scripts; tools/coverage-report.mjs turns it into statement and branch figures.
const COVERAGE = process.env.COVERAGE === '1';
const rawDir = fileURLToPath(new URL('../coverage/raw/', import.meta.url));
function saveCoverage(entries) {
  const runs = [];
  for (const e of entries) {
    const check = Object.keys(FILES).find((c) => source(c) === e.source);
    if (check) runs.push({ check, functions: e.functions });
  }
  if (!runs.length) return;
  mkdirSync(rawDir, { recursive: true });
  writeFileSync(rawDir + randomUUID() + '.json', JSON.stringify(runs));
}

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
});

// Open a fixture page. `page.errors` collects uncaught page errors.
export async function openPage(html, { width = 1024, height = 768 } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('dialog', (d) => d.dismiss());
  await page.route('**/*', (route) => route.abort());
  if (COVERAGE) await page.coverage.startJSCoverage({ resetOnNavigation: false, reportAnonymousScripts: true });
  await page.setContent(html);
  page.done = async () => {
    if (COVERAGE) saveCoverage(await page.coverage.stopJSCoverage());
    await context.close();
  };
  return page;
}

// axe-core from node_modules, the same engine the extension ships.
// The accessibility check uses window.axe when it is already there.
const require = createRequire(import.meta.url);
let axePath = null;
try {
  axePath = require.resolve('axe-core/axe.min.js');
} catch {
  /* not installed */
}
export const hasAxe = axePath !== null;
export async function injectAxe(page) {
  await page.addScriptTag({ content: readFileSync(axePath, 'utf8') });
}

export async function inject(page, check) {
  await page.addScriptTag({ content: source(check) });
}

export async function panelText(page, check) {
  const id = PANELS[check][0];
  await page.waitForSelector('#' + id);
  return page.$eval('#' + id, (el) => el.innerText.replace(/\s+/g, ' ').trim());
}

// A minimal, valid page body wrapper.
export const html = (body, { lang = 'en', head = '<title>Fixture</title>' } = {}) =>
  `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">${head}</head><body>${body}</body></html>`;
