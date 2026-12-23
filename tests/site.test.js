import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), 'utf8');

test('robots.txt allows the public storefront and blocks private areas', () => {
  const robots = read('public/robots.txt');

  assert.match(robots, /^User-agent:\s*\*$/m);
  assert.match(robots, /^Allow:\s*\/$/m);

  for (const pathname of ['/api/', '/dashboard', '/messages']) {
    const escaped = pathname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.match(robots, new RegExp(`^Disallow:\\s*${escaped}$`, 'm'));
  }

  assert.doesNotMatch(robots, /^Disallow:\s*\/(?:assets|images|uploads)/m);
});

test('index.html has crawler-readable metadata and a mobile viewport', () => {
  const html = read('index.html');

  assert.match(html, /<html[^>]+lang="en"/i);
  assert.match(html, /<meta[^>]+name="viewport"[^>]+content="width=device-width, initial-scale=1\.0"/i);
  assert.match(html, /<meta[^>]+name="description"[^>]+content="[^"]{40,}"/i);
  assert.match(html, /<title>[^<]*Diar[^<]*<\/title>/i);
  assert.match(html, /<link[^>]+rel="icon"[^>]+href="\/favicon\.svg"/i);
  assert.match(html, /<div id="root"><\/div>/i);
});

test('public crawl assets exist', () => {
  for (const asset of ['public/favicon.svg', 'public/robots.txt']) {
    assert.equal(fs.existsSync(path.join(rootDir, asset)), true, `${asset} is missing`);
  }
});
