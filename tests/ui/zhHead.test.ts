import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { HEADLINE_ZH } from '../../src/ui/landing';

/**
 * zh/index.html is hand-written like index.html and nothing else reads it,
 * so its metadata is pinned here the way copy.test.ts pins the English one.
 */
const root = resolve(__dirname, '../..');
const en = readFileSync(resolve(root, 'index.html'), 'utf8');
const zh = readFileSync(resolve(root, 'zh/index.html'), 'utf8');

describe('zh/index.html head', () => {
  it('declares the locale and its own metadata', () => {
    expect(zh).toContain('<html lang="zh-CN">');
    expect(zh).toContain('<title>Ulam - ' + HEADLINE_ZH);
    expect(zh).toContain('og:title" content="Ulam - ' + HEADLINE_ZH);
    expect(zh).toContain('og:url" content="https://ulam.briansheppard.com/zh/"');
    expect(zh).toContain('og:image" content="https://ulam.briansheppard.com/zh/og-card.png"');
    expect(zh).toContain('og:locale" content="zh_CN"');
    expect(zh).toContain('<script type="module" src="/src/main.ts">');
  });
  it('both pages carry the hreflang pair and x-default', () => {
    for (const html of [en, zh]) {
      expect(html).toContain('rel="alternate" hreflang="en" href="https://ulam.briansheppard.com/"');
      expect(html).toContain('rel="alternate" hreflang="zh-CN" href="https://ulam.briansheppard.com/zh/"');
      expect(html).toContain('rel="alternate" hreflang="x-default" href="https://ulam.briansheppard.com/"');
    }
  });
  it('the Chinese card exists', () => {
    expect(existsSync(resolve(root, 'public/zh/og-card.png'))).toBe(true);
  });
  it('style.css scopes Chinese typography to html[lang="zh-CN"]', () => {
    const css = readFileSync(resolve(root, 'src/style.css'), 'utf8');
    expect(css).toContain('html[lang="zh-CN"]');
    expect(css).toMatch(/html\[lang="zh-CN"\][^{]*\{[^}]*line-height:\s*1\.7/);
    expect(css).toMatch(/"Noto Sans CJK SC"/);
  });
  it('the 404 page offers the Chinese entry', () => {
    const nf = readFileSync(resolve(root, 'public/404.html'), 'utf8');
    expect(nf).toContain('href="/zh/"');
    expect(nf).toMatch(/[一-鿿]/);
  });
});
