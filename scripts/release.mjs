// Publish a GitHub release from the installer built by `npm run dist`.
// Usage: npm run release -- notes.md
//   - the tag is v<version> from package.json and must not exist yet
//   - uploads CraftLover-GRBL-Setup.exe, its .blockmap and latest.yml (the update feed)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const tag = `v${version}`;
const notes = process.argv[2];
if (!notes || !existsSync(notes)) {
  console.error('Give the release notes file: npm run release -- notes.md');
  process.exit(1);
}
const files = ['release/CraftLover-GRBL-Setup.exe', 'release/CraftLover-GRBL-Setup.exe.blockmap', 'release/latest.yml'];
for (const f of files) if (!existsSync(f)) throw new Error(`${f} is missing: run npm run dist first`);
const feed = readFileSync('release/latest.yml', 'utf8');
if (!feed.includes(`version: ${version}`)) throw new Error(`release/latest.yml is not for ${version}: run npm run dist again`);

execFileSync('gh', ['release', 'create', tag, ...files, '--title', `CraftLover GRBL ${version}`, '--notes-file', notes, '--target', 'master'], { stdio: 'inherit' });
