import { describe, it, expect, afterEach } from 'vitest';
import { displayName, nameZhFor, applyHandNames } from '../../src/i18n/names';
import { HAND_NAMES_ZH } from '../../src/i18n/oeis-names.zh';
import { setLocaleForTests } from '../../src/i18n/locale';
import { EXAMPLES } from '../../src/examples/entries';
import { PRESETS } from '../../src/sequence/presets';

afterEach(() => setLocaleForTests(null));

describe('hand names', () => {
  it('cover every gallery sequence and every preset', () => {
    const need = new Set<string>();
    for (const e of EXAMPLES) if (e.sequence.aNumber) need.add(e.sequence.aNumber);
    for (const p of PRESETS) need.add(p.aNumber);
    for (const a of need) expect(HAND_NAMES_ZH[a], `${a} has no hand translation`).toBeDefined();
  });
  it('record the English name they translate, so a rename is noticed', () => {
    for (const [a, h] of Object.entries(HAND_NAMES_ZH)) {
      expect(h.en.length, a).toBeGreaterThan(0);
      expect(h.zh.length, a).toBeGreaterThan(0);
    }
  });
  it('win over a machine name', () => {
    expect(nameZhFor('A000040', '质数')).toEqual({ zh: '素数', source: 'hand' });
    expect(nameZhFor('A999999', '机器名')).toEqual({ zh: '机器名', source: 'machine' });
    expect(nameZhFor('A999999')).toBeNull();
    expect(nameZhFor(undefined)).toBeNull();
  });
});

describe('displayName', () => {
  const seq = { name: 'The prime numbers.', nameZh: '素数' };
  it('is English on the English page', () => { expect(displayName(seq)).toBe('The prime numbers.'); });
  it('is Chinese first on the Chinese page', () => {
    setLocaleForTests('zh');
    expect(displayName(seq)).toBe('素数 (The prime numbers.)');
    expect(displayName({ name: 'No translation' })).toBe('No translation');
  });
  it('applies to a bundled sequence without any network', () => {
    setLocaleForTests('zh');
    const hero = applyHandNames(EXAMPLES[0]!.sequence);
    expect(hero.nameZh).toBe('素数');
    expect(hero.nameZhSource).toBe('hand');
  });
});
