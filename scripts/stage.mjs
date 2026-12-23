import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';

const [phase, stage] = process.argv.slice(2);
const domain = new Map([['stage-cf', 'mosetta.dev'], ['stage-vps', 'mosetta.link']]).get(stage);
assert.ok(domain && ['prepare', 'publish', 'verify'].includes(phase), 'Expected prepare|publish|verify and stage-cf|stage-vps');
const api = 'https://api.' + domain;
const platform = 'https://platform.' + domain;
const project = 'blog-kit';
const base = 'https://code.' + domain + '/projects/' + project + '/';
const read = async (path) => JSON.parse(await fs.readFile(path, 'utf8'));
const pkg = await read('package.json');
const release = pkg.name + '@' + pkg.version;
const pub = 'dist/public/' + release;
const cli = (...args) => execFileSync('pnpm', ['exec', 'mosetta', ...args], { stdio: 'inherit' });

async function fetchFile(key) {
  const response = await fetch(base + key, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  assert.equal(response.status, 200, key);
  return Buffer.from(await response.arrayBuffer());
}

async function hasRemoteIndex(key) {
  const response = await fetch(base + key, { method: 'HEAD', redirect: 'error', signal: AbortSignal.timeout(15000) }).catch(() => null);
  return Boolean(response?.ok);
}

const hasCatalogIndex = await hasRemoteIndex('index.json');
if (phase === 'prepare') {
  const buildArgs = ['build', '--root', '.', '--no-showcase'];
  if (hasCatalogIndex) buildArgs.push('--released', base + 'index.json');
  cli(...buildArgs);
}
const manifest = await read(pub + '/manifest.json');
assert.equal(manifest.release, pkg.version);

if (phase === 'publish') {
  if (process.env.CI) assert.ok(process.env.MOSETTA_TOKEN, 'Provide a staging operator credential');
  const target = stage === 'stage-cf' ? 'stage' : stage;
  const args = ['--target', target, '--target-path', `palettes/${pkg.name}`, '--project', project, '--cabinet', platform, '--api', api, '--no-build'];
  process.env.MOSETTA_AUTH_ORIGINS = [platform, api].join(',');
  cli('push', '--root', '.', ...args, '--check');
  cli('push', '--root', '.', ...args);
}

if (phase !== 'prepare') {
  for (let attempt = 0; ; attempt++) {
    const remote = JSON.parse(await fetchFile('index.json')).palettes[pkg.name];
    if (remote?.latest === pkg.version) break;
    if (attempt === 5) throw new Error(`The catalog has ${remote?.latest} instead of ${release}`);
    await wait(2000);
  }
  const published = JSON.parse(await fetchFile(release + '/manifest.json'));
  const localIds = new Set(manifest.entities.map(({ id }) => id));
  const remoteIds = new Set(published.entities.map(({ id }) => id));
  assert.equal(remoteIds.size, published.entities.length, 'Duplicate published entity');
  const entities = published.entities.filter(({ id }) => localIds.has(id) || !id.startsWith('deps/'));
  assert.deepEqual({ ...published, entities }, manifest, 'Mismatched palette manifest');
  const pages = await fetchFile(release + '/site-pages.json');
  assert.ok(pages.equals(await fs.readFile(pub + '/site-pages.json')), 'Mismatched managed pages');
}
console.log(`${release} ${phase} succeeded on ${stage}.`);
