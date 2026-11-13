// Proves this repo is the published @a2ui/markdown-it plus a small package.json patch.
// It downloads the upstream tarball for the version in package.json (before the "+"),
// then checks every file is identical, apart from the ones listed below.
//   node scripts/verify-upstream.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ours = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const upstreamVersion = ours.version.split('+')[0];

// Not compared: the patched manifest, our README (the upstream one is UPSTREAM-README.md), and a build cache.
const SKIP = new Set(['package.json', 'README.md', '.tsbuildinfo']);
// Files only this repo has.
const OURS_ONLY = ['NOTICE', 'UPSTREAM-README.md', 'README.md', 'scripts', '.github', '.git', '.gitignore'];
// Other package.json fields that may differ. `dependencies` and `peerDependencies` have their own rules below.
const PATCHED = {
  version: value => value.startsWith(`${upstreamVersion}+`),
  description: () => true,
  repository: () => true,
  bugs: () => true,
};

const work = mkdtempSync(join(tmpdir(), 'mdit-verify-'));
const packed = JSON.parse(execFileSync('npm', ['pack', `@a2ui/markdown-it@${upstreamVersion}`, '--json', '--ignore-scripts', '--pack-destination', work], { encoding: 'utf8' }));
const extract = join(work, 'x');
mkdirSync(extract);
execFileSync('tar', ['-xzf', join(work, packed[0].filename), '-C', extract]);
const theirs = join(extract, 'package');

const files = (dir, base = dir) => readdirSync(dir).flatMap(name => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? files(path, base) : [relative(base, path)];
});

const problems = [];
const upstreamFiles = files(theirs).filter(file => !SKIP.has(file));
for (const file of upstreamFiles) {
  let mine;
  try {
    mine = readFileSync(join(root, file));
  } catch {
    problems.push(`missing: ${file}`);
    continue;
  }
  if (!mine.equals(readFileSync(join(theirs, file)))) problems.push(`differs: ${file}`);
}
const expected = new Set(upstreamFiles);
const extra = readdirSync(root).filter(name => !OURS_ONLY.includes(name) && name !== 'package.json' && name !== 'LICENSE' && name !== 'CHANGELOG.md' && name !== 'src');
if (extra.length) problems.push(`unexpected top-level entries: ${extra.join(', ')}`);
for (const file of files(join(root, 'src'), root)) if (!expected.has(file)) problems.push(`extra: ${file}`);

const upstream = JSON.parse(readFileSync(join(theirs, 'package.json'), 'utf8'));
for (const key of new Set([...Object.keys(upstream), ...Object.keys(ours)])) {
  if (JSON.stringify(upstream[key]) === JSON.stringify(ours[key])) continue;
  if (key === 'dependencies') {
    const { dompurify: _a, ...a } = upstream.dependencies;
    const { dompurify: _b, ...b } = ours.dependencies;
    if (JSON.stringify(a) !== JSON.stringify(b)) problems.push('package.json: dependencies other than dompurify differ');
  } else if (key === 'peerDependencies') {
    if (Object.keys(ours.peerDependencies).join() !== '@a2ui/web_core') problems.push('package.json: peerDependencies must hold only @a2ui/web_core');
  } else if (!(key in PATCHED) || !PATCHED[key](ours[key] ?? '')) {
    problems.push(`package.json: "${key}" differs and is not on the allowed list`);
  }
}

if (problems.length) {
  console.error(`verify-upstream: FAILED against @a2ui/markdown-it@${upstreamVersion}\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`verify-upstream: ok. ${upstreamFiles.length} files match @a2ui/markdown-it@${upstreamVersion}.`);
