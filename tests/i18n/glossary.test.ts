import { describe, it, expect } from 'vitest';
import { GLOSSARY_ZH } from '../../src/i18n/glossary.zh';

describe('glossary', () => {
  it('has unique English terms and non-empty Chinese renderings', () => {
    const ens = GLOSSARY_ZH.map((g) => g.en.toLowerCase());
    expect(new Set(ens).size).toBe(ens.length);
    for (const g of GLOSSARY_ZH) {
      expect(g.zh.trim().length, g.en).toBeGreaterThan(0);
      expect(g.note.trim().length, g.en).toBeGreaterThan(0);
    }
  });
  it('fixes the OEIS terms the spec names', () => {
    const by = Object.fromEntries(GLOSSARY_ZH.map((g) => [g.en, g.zh]));
    expect(by['OEIS']).toBe('整数数列线上大全');
    expect(by['sequence']).toBe('数列');
    expect(by['term']).toBe('项');
    expect(by['null model']).toBe('零模型');
  });
});
