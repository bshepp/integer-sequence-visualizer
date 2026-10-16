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
});
