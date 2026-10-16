import { en, type Key } from './en';
import { zh } from './zh';
import { currentLocale } from './locale';

const TABLES = { en, zh } as const;

export function tHas(key: string): key is Key { return key in en; }

/** The string for `key` in the current locale, with `{name}` placeholders filled. */
export function t(key: Key, vars?: Record<string, string | number>): string {
  const s: string = TABLES[currentLocale()][key] ?? en[key];
  return s.replace(/\{(\w+)\}/g, (_, name: string) => {
    const v = vars?.[name];
    if (v === undefined) throw new Error(`t("${key}"): no value for placeholder "${name}"`);
    return String(v);
  });
}
