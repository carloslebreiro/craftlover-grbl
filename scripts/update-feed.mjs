// After the installer has been signed, its bytes changed: rebuild the block map and the update
// feed (latest.yml) so electron-updater checks the signed file's size and sha512.
// Usage: node scripts/update-feed.mjs release/CraftLover-GRBL-Setup.exe
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { buildBlockMap } = require('app-builder-lib/out/targets/blockmap/blockmap');

const exe = process.argv[2];
if (!exe) throw new Error('Give the installer path');
const feedFile = path.join(path.dirname(exe), 'latest.yml');
const { size, sha512 } = await buildBlockMap(exe, 'gzip', `${exe}.blockmap`);

let feed = readFileSync(feedFile, 'utf8');
const name = path.basename(exe);
if (!feed.includes(`url: ${name}`)) throw new Error(`${feedFile} does not list ${name}`);
feed = feed.replace(/sha512: .+/g, `sha512: ${sha512}`).replace(/size: \d+/g, `size: ${size}`);
writeFileSync(feedFile, feed);
console.log(`${name}: ${size} bytes, sha512 ${sha512}`);
