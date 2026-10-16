// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { setLocaleForTests } from '../../src/i18n/locale';

/**
 * The Chinese page is the same code under another locale. These tests mount
 * the real modules with the locale forced before the dynamic import, which
 * is how the browser sees it too: <html lang> is set before any module runs.
 */
beforeAll(() => { setLocaleForTests('zh'); document.documentElement.lang = 'zh-CN'; });
afterAll(() => { setLocaleForTests(null); document.documentElement.lang = ''; });

describe('the engine under zh', () => {
  it('renders the header in Chinese', async () => {
    const { mountApp } = await import('../../src/ui/app');
    const root = document.createElement('div');
    document.body.appendChild(root);
    mountApp(root);
    expect(root.querySelector('.app-subtitle')!.textContent).toBe('OEIS 数列可视化工具');
    expect(root.querySelector('.app-tagline')!.textContent).toMatch(/数列/);
    const nav = [...root.querySelectorAll('.header-nav-button')].map((b) => b.textContent);
    expect(nav).toEqual(['实例分析', '关于']);
    expect(root.querySelector('.skip-link')!.textContent).toBe('跳到可视化区域');
  });

  it('renders the load panel, bars and footer links in Chinese', async () => {
    const { mountApp } = await import('../../src/ui/app');
    const root = document.createElement('div');
    document.body.appendChild(root);
    mountApp(root);
    const text = root.textContent ?? '';
    expect(text).toContain('加载数列');
    expect(text).toContain('按关键词搜索 OEIS');
    expect(text).toMatch(/加载至多 [\d,]+ 项（b 文件）/);
    expect(text).toContain('重新洗牌');
    expect(root.querySelector('.theme-toggle')!.textContent).toMatch(/^(浅色|深色)$/);
    expect(root.querySelector('a[href*="issues/new"]')!.textContent).toBe('报告问题或提出建议');
    const modeOptions = [...root.querySelectorAll('.mode-select option')].map((o) => o.textContent);
    expect(modeOptions).toEqual(['关闭', '并排', '叠加', '翻转', '样本集']);
    const headings = [...root.querySelectorAll('.sidebar h2, .load-panel h2, h2.section-label')].map((h) => h.textContent);
    expect(headings).toEqual(expect.arrayContaining(['加载数列', '预设', '已加载']));
  });

  it('names the visualizers, surrogates and presets in Chinese', async () => {
    const { registerAll } = await import('../../src/viz/all');
    const { getVisualizer, allVisualizers } = await import('../../src/viz/registry');
    if (allVisualizers().length === 0) registerAll();
    expect(getVisualizer('polyarc').name).toBe('多弧曲线');
    expect(getVisualizer('ulam').name).toBe('乌拉姆螺旋');
    expect(getVisualizer('polyarc').explain.short.length).toBeGreaterThan(4);
    expect(getVisualizer('polyarc').explain.long).toMatch(/[一-鿿]/);
    const turn = getVisualizer('polyarc').params.find((p) => p.id === 'turn')!;
    expect(turn.kind === 'select' && turn.optionLabels?.['maths']).toBe('数学方向');
    const { SURROGATE_EXPLAIN } = await import('../../src/nullmodel/surrogates');
    expect(SURROGATE_EXPLAIN.permutation.short).toBe('同样的各项，随机排列。');
    const { PRESETS } = await import('../../src/sequence/presets');
    expect(PRESETS.find((p) => p.aNumber === 'A039685')!.label).toBe('拉链 (Zipper)');
    expect(PRESETS.find((p) => p.aNumber === 'A001571')!.label).toBe('A001571');
    const { costMessage } = await import('../../src/viz/renderCost');
    expect(costMessage('多弧曲线', 'polyarc', { angle: 1, modulus: 360, offset: -180 }, 100000)).toMatch(/项/);
  });

  it('renders the landing in Chinese with the headline and verdict tags', async () => {
    const { buildLanding } = await import('../../src/ui/landing');
    const el = buildLanding({ onOpen() {}, onPick() {}, onAbout() {} });
    expect(el.querySelector('h1.landing-title')!.textContent).toBe('图中哪一部分才是数列？');
    expect(el.querySelector('.landing-open')!.textContent).toBe('打开完整引擎');
    const tags = [...el.querySelectorAll('.verdict')].map((e) => e.textContent);
    expect(tags.length).toBeGreaterThan(3);
    for (const tag of tags) expect(tag).toMatch(/[一-鿿]/);
    expect(el.querySelector('.hero-counts-label')!.textContent).toBe('用这么多素数绘制');
    expect(el.querySelector('.landing-strip-label')!.textContent).toMatch(/实例分析/);
    expect(el.querySelector('.landing-attribution')!.textContent).toContain('整数数列线上大全');
  });

  it('renders the gallery essays and the About page in Chinese', async () => {
    const { EXAMPLES } = await import('../../src/examples/entries');
    for (const e of EXAMPLES) {
      expect(e.title, e.id).toMatch(/[一-鿿]/);
      expect(e.caption, e.id).toMatch(/[一-鿿]/);
      expect(e.body.length, e.id).toBeGreaterThan(40);
    }
    const { buildAbout } = await import('../../src/ui/about');
    const el = buildAbout({ onExamples() {}, onEngine() {} });
    expect(el.querySelector('h1.about-title')!.textContent).toBe('关于 Ulam');
    expect(el.textContent).toContain('整数数列线上大全');
    expect(el.textContent).toContain('机器翻译');
    expect([...el.querySelectorAll('h2')].map((h) => h.textContent)).toContain('参考文献');
    // Citations are bibliographic and stay exactly as published.
    expect(el.querySelector('.citation-text')!.textContent).toMatch(/Sloane/);
    expect(el.querySelector('.citation-note')!.textContent).toMatch(/[一-鿿]/);
  });

  it('shows the hero identity with its Chinese name and keeps citations English', async () => {
    const { EXAMPLES } = await import('../../src/examples/entries');
    const { displayName } = await import('../../src/i18n/names');
    const { citationFor } = await import('../../src/ui/citation');
    const hero = EXAMPLES[0]!.sequence;
    expect(displayName(hero)).toMatch(/^素数 \(/);
    const cite = citationFor({ seq: hero, vizName: '多弧曲线', url: 'https://ulam.briansheppard.com/zh/#seq=A000040', accessed: '2026-10-15' });
    expect(cite).toContain('A000040 (The prime numbers');
    expect(cite).not.toContain('素数');
  });
});
