// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { buildLangSwitch, otherLocaleHref } from '../../src/ui/langSwitch';
import { setLocaleForTests } from '../../src/i18n/locale';

afterEach(() => { setLocaleForTests(null); location.hash = ''; });

describe('otherLocaleHref', () => {
  it('maps en to /zh/ and zh to / with the hash kept', () => {
    expect(otherLocaleHref('#about', 'en')).toBe('/zh/#about');
    expect(otherLocaleHref('#seq=A000002&viz=turtle', 'zh')).toBe('/#seq=A000002&viz=turtle');
    expect(otherLocaleHref('', 'en')).toBe('/zh/');
    expect(otherLocaleHref('#examples', 'zh')).toBe('/#examples');
  });
});

describe('buildLangSwitch', () => {
  it('reads 中文 on the English page and points at /zh/', () => {
    const a = buildLangSwitch();
    expect(a.textContent).toBe('中文');
    expect(a.getAttribute('hreflang')).toBe('zh-CN');
    expect(a.getAttribute('lang')).toBe('zh-CN');
    expect(a.getAttribute('href')).toBe('/zh/');
  });
  it('reads English on the Chinese page', () => {
    setLocaleForTests('zh');
    const a = buildLangSwitch();
    expect(a.textContent).toBe('English');
    expect(a.getAttribute('hreflang')).toBe('en');
    expect(a.getAttribute('href')).toBe('/');
  });
  it('uses the hash present at click time, not at build time', () => {
    const a = buildLangSwitch();
    location.hash = '#about';
    a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(a.getAttribute('href')).toBe('/zh/#about');
  });
  it('stops listening for hash changes once its page is torn down', () => {
    const a = buildLangSwitch();
    document.body.append(a);
    location.hash = '#x';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(a.getAttribute('href')).toBe('/zh/#x');
    a.remove();
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    location.hash = '#y';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(a.getAttribute('href')).toBe('/zh/#x');
  });
});
