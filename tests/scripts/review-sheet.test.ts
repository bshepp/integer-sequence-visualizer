import { describe, it, expect } from 'vitest';
import { parseTable, renderCsv, renderMarkdown, whereFor } from '../../scripts/review-sheet.mjs';

describe('review sheet', () => {
  it('parses the string table files', () => {
    const t = parseTable("export const en = {\n  // a comment line\n  'a.b': 'Hello {n}',\n  'c.d': 'It\\'s fine',\n} as const;\n");
    expect(t).toEqual({ 'a.b': 'Hello {n}', 'c.d': "It's fine" });
  });
  it('maps areas to screens', () => {
    expect(whereFor('landing.headline')).toBe('Landing page');
    expect(whereFor('example.kolakoski-spiral.body')).toBe('Gallery essays');
    expect(whereFor('viz.polyarc.long')).toBe('Visualizer names and help');
    expect(whereFor('unknown.key')).toBe('Other');
  });
  it('writes CSV with quoted fields', () => {
    const csv = renderCsv([{ key: 'k', where: 'W', en: 'a, "b"', zh: '中' }]);
    expect(csv.split('\n')[0]).toBe('"key","where","English","Chinese","correction"');
    expect(csv.split('\n')[1]).toBe('"k","W","a, ""b""","中",""');
  });
  it('writes a Markdown table with pipes escaped', () => {
    const md = renderMarkdown([{ key: 'k', where: 'W', en: 'a | b', zh: '中' }]);
    expect(md).toContain('| k | W | a \\| b | 中 |  |');
  });
});

describe('the sheet covers the whole table', () => {
  it('parses every key en.ts exports', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const { en } = await import('../../src/i18n/en');
    const parsed = parseTable(readFileSync(resolve(__dirname, '../../src/i18n/en.ts'), 'utf8'));
    expect(Object.keys(parsed).length).toBe(Object.keys(en).length);
    for (const k of Object.keys(en)) expect(parsed[k], k).toBe((en as Record<string, string>)[k]);
  });
});
