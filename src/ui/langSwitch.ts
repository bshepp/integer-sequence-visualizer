import { currentLocale, type Locale } from '../i18n/locale';

const BASE: Record<Locale, string> = { en: '/', zh: '/zh/' };

/** The same view in the other language. The hash is the view, so it travels. */
export function otherLocaleHref(hash: string, locale: Locale = currentLocale()): string {
  const other: Locale = locale === 'zh' ? 'en' : 'zh';
  return BASE[other] + (hash.startsWith('#') ? hash : hash ? '#' + hash : '');
}

/**
 * One link, not a toggle: switching language is a navigation to the other
 * entry page, which is what makes the Chinese page indexable and linkable.
 * The href is recomputed on hashchange and again on click, because the hash
 * at click time is the view the reader is looking at.
 */
export function buildLangSwitch(): HTMLAnchorElement {
  const a = document.createElement('a');
  a.className = 'lang-switch';
  const other: Locale = currentLocale() === 'zh' ? 'en' : 'zh';
  a.textContent = other === 'zh' ? '中文' : 'English';
  a.setAttribute('lang', other === 'zh' ? 'zh-CN' : 'en');
  a.setAttribute('hreflang', other === 'zh' ? 'zh-CN' : 'en');
  const refresh = () => a.setAttribute('href', otherLocaleHref(location.hash));
  // Pages are rebuilt on navigation, so a link that was mounted and has since
  // been removed drops its window listener rather than outliving its page.
  let mounted = false;
  const onHash = () => {
    if (a.isConnected) mounted = true;
    else if (mounted) { window.removeEventListener('hashchange', onHash); return; }
    refresh();
  };
  refresh();
  window.addEventListener('hashchange', onHash);
  a.addEventListener('click', refresh);
  return a;
}
