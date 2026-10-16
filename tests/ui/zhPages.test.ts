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
});
