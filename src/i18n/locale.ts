export type Locale = 'en' | 'zh';

let forced: Locale | null = null;

/**
 * One locale per page load, read from <html lang>. The entry page sets it
 * (index.html: "en", zh/index.html: "zh-CN"), so it is known before any
 * module runs and never changes while the page lives: switching language is
 * a navigation to the other entry page, which is what makes the Chinese page
 * indexable and linkable. Node tests have no document and get 'en' unless a
 * test forces otherwise.
 */
export function currentLocale(): Locale {
  if (forced) return forced;
  if (typeof document === 'undefined') return 'en';
  const lang = document.documentElement.lang.toLowerCase();
  return lang.startsWith('zh') ? 'zh' : 'en';
}

/** Tests only. null restores detection. */
export function setLocaleForTests(l: Locale | null): void { forced = l; }

export function localeTag(): 'en-US' | 'zh-CN' {
  return currentLocale() === 'zh' ? 'zh-CN' : 'en-US';
}

/** Integers for prose. Explicit tag so output does not depend on the OS. */
export function fmtInt(n: number): string {
  return n.toLocaleString(localeTag());
}
