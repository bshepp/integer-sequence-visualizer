import { describe, it, expect, afterEach } from 'vitest';
import { t } from '../../src/i18n/t';
import { currentLocale, setLocaleForTests, localeTag, fmtInt } from '../../src/i18n/locale';

afterEach(() => setLocaleForTests(null));

describe('locale', () => {
  it('defaults to en outside a document', () => {
    expect(currentLocale()).toBe('en');
    expect(localeTag()).toBe('en-US');
  });
  it('can be forced for tests', () => {
    setLocaleForTests('zh');
    expect(currentLocale()).toBe('zh');
    expect(localeTag()).toBe('zh-CN');
  });
  it('formats integers with the locale tag, deterministically', () => {
    expect(fmtInt(10000)).toBe('10,000');
    setLocaleForTests('zh');
    expect(fmtInt(10000)).toBe('10,000');
  });
});

describe('t()', () => {
  it('returns the English string by default', () => {
    expect(t('app.title')).toBe('Ulam');
  });
  it('returns the Chinese string under zh', () => {
    setLocaleForTests('zh');
    expect(t('app.subtitle')).toBe('OEIS 数列可视化工具');
  });
  it('substitutes named placeholders', () => {
    expect(t('panel.bfile.loadUpTo', { n: '10,000' })).toBe('Load up to 10,000 terms (b-file)');
  });
  it('throws on a missing placeholder value rather than printing {n}', () => {
    expect(() => t('panel.bfile.loadUpTo')).toThrow(/placeholder "n"/);
  });
});
