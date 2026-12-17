import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const { name, version } = read('package.json');
const out = mkdtempSync(join(tmpdir(), 'mosetta-build-'));
try {
  execFileSync('mosetta', ['build', '--root', '.', '--standalone', '--out', out], { stdio: 'inherit' });
  const dir = join(out, 'public', name + '@' + version);
  const manifest = read(join(dir, 'manifest.json'));
  assert.equal(manifest.pkg, name);
  assert.equal(manifest.release, version);
  const components = manifest.entities.filter(e => e.reference.type === 'component');
  const actual = components.map(e => e.reference.name).sort();
  const expected = globSync('tiles/**/*.component.tsx').map(file => basename(file, '.component.tsx')).sort();
  assert.deepEqual(actual, expected);
  const sizes = Object.fromEntries(components.map(e => [e.reference.name, e.previewSize ?? 'card']));
  for (const tile of ['articleList', 'slider']) assert.equal(sizes[tile], 'wide', tile);
  for (const tile of ['category', 'script']) assert.equal(sizes[tile], 'compact', tile);
  assert.equal(sizes.categories, 'card');
  const pages = read(join(dir, 'site-pages.json'));
  assert.equal(pages.palette, name);
  assert.equal(pages.version, version);
  assert.ok(pages.entries.filter(e => e.kind === "pages").every(e => e.document.reference === "@mosetta/editor@0.0.127/page"));
  const routes = pages.entries.filter(e => e.kind === 'pages').map(e => e.document.pattern);
  assert.deepEqual(routes.sort(), ['/blog', '/blog/{slug}']);
  const blog = pages.entries.find(e => e.kind === 'pages' && e.name === 'blog');
  const refs = blog.document.children.map(node => node.reference);
  assert.ok(refs.includes(name + '@' + version + '/articleList'));
  assert.ok(refs.includes(name + '@live/blogIntro/prefab'));
  assert.ok(pages.entries.some(e => e.kind === 'prefabs' && e.name === 'blogIntro'));
} finally {
  rmSync(out, { recursive: true, force: true });
}
