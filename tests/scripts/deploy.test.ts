import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Comments explain why --delete is absent, so assertions read the commands only.
const sh = readFileSync(resolve(__dirname, '../../scripts/deploy.sh'), 'utf8')
  .split(/\r?\n/).filter((l) => !l.trim().startsWith('#')).join('\n');

describe('deploy.sh', () => {
  it('never deletes', () => { expect(sh).not.toMatch(/--delete/); });
  it('uploads both search indexes pre-compressed, skipping one that was not built', () => {
    expect(sh).toContain('data/search-index.txt');
    expect(sh).toContain('data/search-index.zh.txt');
    expect(sh).toMatch(/\[ -f "dist\/\$key" \] \|\|/);
  });
  it('invalidates the Chinese paths', () => {
    expect(sh).toMatch(/"\/zh\/"/);
    expect(sh).toMatch(/"\/zh\/index\.html"/);
    expect(sh).toMatch(/"\/zh\/\*"/);
  });
});

describe('deploy.sh temp files', () => {
  it('removes the compressed indexes even when an upload fails', () => {
    expect(sh).toMatch(/trap '[^']*rm -f[^']*' EXIT/);
  });
});
