// Raises the extension version in manifest.json.
//
//   npm run release:patch   1.0.0 -> 1.0.1   fixes
//   npm run release:minor   1.0.0 -> 1.1.0   new checks or options
//   npm run release:major   1.0.0 -> 2.0.0   breaking changes
//
// Only the version line is rewritten, so the rest of manifest.json keeps its
// formatting. Commit the change; the next build names the zip after it.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const part = process.argv[2];
if (!['patch', 'minor', 'major'].includes(part)) {
  console.error('Usage: node tools/bump-version.mjs <patch|minor|major>');
  process.exit(1);
}

const manifestPath = fileURLToPath(new URL('../manifest.json', import.meta.url));
const text = readFileSync(manifestPath, 'utf8');
const match = text.match(/"version": "(\d+)\.(\d+)\.(\d+)"/);
if (!match) {
  console.error('manifest.json has no "version": "X.Y.Z" line.');
  process.exit(1);
}

const [major, minor, patch] = match.slice(1).map(Number);
const next = {
  patch: [major, minor, patch + 1],
  minor: [major, minor + 1, 0],
  major: [major + 1, 0, 0],
}[part].join('.');

writeFileSync(manifestPath, text.replace(match[0], `"version": "${next}"`));
console.log(`manifest.json: ${match.slice(1).join('.')} -> ${next}`);
