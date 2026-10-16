import { describe, it, expect } from 'vitest';
import { loadNamesZh, zhIndexLines, namesZhMeta, zhNameFor } from '../../scripts/build-oeis-index.mjs';

const nameMap = new Map<string, string>([
  ['A000040', 'The prime numbers.'],
  ['A000045', 'Fibonacci numbers: F(n) = F(n-1) + F(n-2).'],
  ['A000001', 'Number of groups of order n.'],
]);
const cache = loadNamesZh('{"a":"A000040","en":"The prime numbers.","zh":"质数"}\n{"a":"A000045","en":"OLD NAME","zh":"旧译"}\n\n');
const hand = { A000040: { zh: '素数', en: 'The prime numbers.', note: '' } };

describe('zh index emission', () => {
  it('hand beats machine, stale machine entries are dropped, missing stays empty', () => {
    expect(zhIndexLines(nameMap, cache, hand)).toEqual([
      'A000040\t素数\tThe prime numbers.',
      'A000045\t\tFibonacci numbers: F(n) = F(n-1) + F(n-2).',
      'A000001\t\tNumber of groups of order n.',
    ]);
  });
  it('uses a machine name only while the English name is unchanged', () => {
    const fresh = loadNamesZh('{"a":"A000001","en":"Number of groups of order n.","zh":"n 阶群的个数。"}\n');
    expect(zhNameFor('A000001', 'Number of groups of order n.', fresh, {})).toBe('n 阶群的个数。');
    expect(zhNameFor('A000001', 'Renamed.', fresh, {})).toBe('');
  });
  it('metadata counts and licence', () => {
    const m = namesZhMeta(nameMap, cache, hand, 'claude-opus-5-5', '2026-10-22T00:00:00.000Z') as Record<string, unknown>;
    expect(m).toMatchObject({ count: 1, hand_count: 1, machine_count: 0, license: 'CC BY-SA 4.0', model: 'claude-opus-5-5', generated: '2026-10-22T00:00:00.000Z' });
    expect(String(m.notice)).toMatch(/machine translations/);
    expect(String(m.notice)).toMatch(/creativecommons\.org\/licenses\/by-sa\/4\.0/);
  });
});
