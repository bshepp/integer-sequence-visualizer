import { describe, it, expect } from 'vitest';
import { en } from '../../src/i18n/en';
import { zh } from '../../src/i18n/zh';
import { GLOSSARY_ZH } from '../../src/i18n/glossary.zh';

/**
 * The two language files are one table with two columns, and these tests are
 * what make that true: the compiler checks that every key exists, these check
 * that every value is a translation of its neighbour rather than a copy, a
 * blank, or a sentence that lost its number on the way across.
 */

const keys = Object.keys(en) as (keyof typeof en)[];
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();

/**
 * Strings allowed to be identical in both languages: names, codes, URLs, and
 * format strings that are nothing but placeholders and punctuation.
 */
const SAME_OK = /^(Ulam|NCurve|OEIS|SeqFan|A\d{6}|https?:\/\/\S+|[A-Za-z .,'&\-()0-9]*\d[A-Za-z .,'&\-()0-9]*|[\s\p{P}]*(\{\w+\}[\s\p{P}]*)+)$/u;

describe('en and zh carry the same keys', () => {
  it('every en key exists in zh and is non-empty', () => {
    for (const k of keys) {
      expect(typeof zh[k], `zh is missing "${k}"`).toBe('string');
      expect(zh[k].trim().length, `zh["${k}"] is empty`).toBeGreaterThan(0);
    }
  });
  it('zh has no keys en lacks', () => {
    for (const k of Object.keys(zh)) expect(k in en, `zh has stray key "${k}"`).toBe(true);
  });
  it('every key carries the same placeholders in both languages', () => {
    for (const k of keys) {
      expect(placeholders(zh[k]), `placeholders differ for "${k}"`).toEqual(placeholders(en[k]));
    }
  });
});

describe('the Chinese column is Chinese', () => {
  it('a zh string identical to its en string is a name, a code, a URL or a bare format', () => {
    for (const k of keys) {
      if (zh[k] === en[k]) expect(en[k], `"${k}" is untranslated`).toMatch(SAME_OK);
    }
  });
  it('uses full-width punctuation between Chinese characters', () => {
    for (const k of keys) {
      const bad = /[一-鿿][,.;:?!][一-鿿]/.exec(zh[k]);
      expect(bad, `"${k}": half-width "${bad?.[0]}"`).toBeNull();
    }
  });
  it('a sentence-length zh string ends in full-width punctuation or a Chinese character', () => {
    for (const k of keys) {
      const s = zh[k].trim();
      if (!/[一-鿿]/.test(s) || s.length < 12) continue;
      if (/\{\w+\}$/.test(s)) continue; // ends on a value, e.g. "…{n}"
      // A trailing Latin or digit token is a code or an example ("… n*n + n + 41"), not punctuation.
      expect(s, `"${k}" ends in half-width punctuation`).toMatch(/[。！？：；）」』…一-鿿0-9A-Za-z"')]$/);
    }
  });
});

describe('strict glossary terms are rendered the fixed way', () => {
  for (const g of GLOSSARY_ZH.filter((g) => g.strict)) {
    it(`"${g.en}" → "${g.zh}"`, () => {
      // Capitalised terms are labels (Reshuffle, Sweep) and match case-sensitively, so the
      // verb "reshuffles" in a sentence does not demand the button's rendering.
      const flags = /^[A-Z]/.test(g.en) ? '' : 'i';
      const re = new RegExp(`\\b${g.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`, flags);
      for (const k of keys) {
        if (re.test(en[k])) expect(zh[k], `"${k}" should contain "${g.zh}"`).toContain(g.zh);
      }
    });
  }
});
