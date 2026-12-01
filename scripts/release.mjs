// Start a release: check that everything is in place, then push the tag v<version>.
// GitHub Actions (.github/workflows/release.yml) builds, signs and publishes it.
//   1. bump "version" in package.json and commit
//   2. write release-notes/v<version>.md (English) and commit
//   3. push master, then: npm run release
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const tag = `v${version}`;
const fail = (m) => {
  console.error(m);
  process.exit(1);
};

if (!existsSync(`release-notes/${tag}.md`)) fail(`Write release-notes/${tag}.md first.`);
if (git('status', '--porcelain')) fail('Commit your changes first.');
if (git('rev-parse', '--abbrev-ref', 'HEAD') !== 'master') fail('Release from master.');
git('fetch', 'origin', 'master', '--tags');
if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/master')) fail('Push master first (local and origin differ).');
if (git('tag', '--list', tag)) fail(`Tag ${tag} already exists.`);

git('tag', '-a', tag, '-m', `CraftLover GRBL ${version}`);
git('push', 'origin', tag);
console.log(`Pushed ${tag}. Follow the build: https://github.com/craft-lover-lab/craftlover-grbl/actions`);
