import { describe, it, expect } from 'vitest';
import { zh } from '../../src/i18n/zh';

/** Corrections from the final review, pinned so they cannot drift back. */
describe('reviewed Chinese wording', () => {
  it('suggests a search the English fallback index can answer', () => {
    expect(zh['search.placeholder']).toMatch(/partition/);
  });
  it('does not call hand translations machine translations', () => {
    expect(zh['about.namesZh']).toContain('机译');
    expect(zh['about.namesZh']).not.toMatch(/^本站中文页面上的中文数列名称为机器翻译/);
  });
  it('uses the standard terms for arithmetic and geometric progressions', () => {
    expect(zh['viz.differences.long']).toContain('等差数列');
    expect(zh['viz.differences.long']).toContain('等比数列');
  });
  it('tooltips name options by the labels the reader sees', () => {
    expect(zh['style.canvasTitle']).toContain('跟随主题');
    expect(zh['viz.polyarc.long']).toContain('NCurve 方向');
  });
  it('has no dangling fragments', () => {
    expect(zh['landing.primesUnit']).toBe('个素数');
    expect(zh['landing.drawWith']).toBe('绘制');
    expect(zh['example.thread-sloane.title']).toBe('斯隆的发现');
    expect(zh['cmp.flip']).toBe('翻转：真实／替代序列');
    expect(zh['about.who.before'] + zh['about.who.name']).not.toMatch(/以 /);
    expect(zh['about.who.after']).toContain('1909–1984');
  });
});
