// Builds the extension for "Load unpacked" and as a zip to share.
//
//   npm run build:extension
//
// Output:
//   dist/extension/                         unpacked, for "Load unpacked" in chrome://extensions
//   dist/qa-page-checks-<version>.zip       the same files as a zip, to share or attach to a release
//
// Only extension files go in: no tests, tooling or node_modules. The real
// axe-core comes from node_modules (the version pinned in package.json), so
// nobody copies axe.min.js by hand and the extension, the tests and the
// accessibility script's CDN fallback all use one version.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const out = join(dist, 'extension');
const fail = (msg) => {
  console.error('Build failed: ' + msg);
  process.exit(1);
};

// 1. Resolve axe-core from node_modules
let axePath;
try {
  axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
} catch {
  fail('axe-core is not installed. Run npm install.');
}

// 2. Check every check in the catalog has its script
const catalog = JSON.parse(readFileSync(join(root, 'scripts/catalog.json'), 'utf8'));
for (const item of catalog) {
  if (!existsSync(join(root, 'scripts', item.file)))
    fail(`scripts/${item.file} is listed in catalog.json but missing.`);
}

// 3. Assemble dist/extension
const EXTENSION_FILES = ['manifest.json', 'popup.html', 'popup.js', 'background.js'];
const EXTENSION_DIRS = ['icons', 'scripts', 'fonts'];
rmSync(dist, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const copy = (rel) => {
  mkdirSync(dirname(join(out, rel)), { recursive: true });
  copyFileSync(join(root, rel), join(out, rel));
};
const walk = (dir) =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const rel = join(dir, name);
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
  });

for (const f of EXTENSION_FILES) {
  if (!existsSync(join(root, f))) fail(`${f} is missing.`);
  copy(f);
}
for (const d of EXTENSION_DIRS) {
  for (const rel of walk(d)) if (rel !== join('scripts', 'axe.min.js')) copy(rel);
}
copyFileSync(axePath, join(out, 'scripts/axe.min.js'));
const axeVersion = JSON.parse(readFileSync(join(dirname(axePath), 'package.json'), 'utf8')).version;

// 4. Zip it (entries at the root, so unzipping gives a folder ready for Load unpacked)
const files = walk(relative(root, out)).map((rel) => relative(relative(root, out), rel));
const zip = makeZip(files.map((name) => ({ name: name.split('\\').join('/'), data: readFileSync(join(out, name)) })));
const { version } = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const zipName = `qa-page-checks-${version}.zip`;
writeFileSync(join(dist, zipName), zip);

console.log(`Built extension ${version} with axe-core ${axeVersion}: ${files.length} files`);
console.log(`  dist/extension/   load this folder unpacked`);
console.log(`  dist/${zipName}   share this zip or attach it to a release`);

// Minimal ZIP writer (deflate), so the build needs no extra packages.
function makeZip(entries) {
  const locals = [],
    centrals = [];
  let offset = 0;
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const packed = deflateRawSync(data);
    const crc = crc32(data);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(0x0800, 6);
    head.writeUInt16LE(8, 8);
    head.writeUInt16LE(time, 10);
    head.writeUInt16LE(date, 12);
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(packed.length, 18);
    head.writeUInt32LE(data.length, 22);
    head.writeUInt16LE(nameBuf.length, 26);
    head.writeUInt16LE(0, 28);
    locals.push(head, nameBuf, packed);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(8, 10);
    cen.writeUInt16LE(time, 12);
    cen.writeUInt16LE(date, 14);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(packed.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt32LE(offset, 42);
    centrals.push(cen, nameBuf);
    offset += 30 + nameBuf.length + packed.length;
  }
  const central = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, central, end]);
}
