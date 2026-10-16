/**
 * Every English string the site shows, in one place.
 *
 * Keys are `area.name`. Placeholders are `{name}` and must appear in the
 * Chinese string too (tests/i18n/parity.test.ts). Moving a string here must
 * not change it: the English page is the same page as before.
 */
export const en = {
  'app.title': 'Ulam',
  'app.subtitle': 'OEIS sequence visualizer',
  'panel.bfile.loadUpTo': 'Load up to {n} terms (b-file)',
} as const;

export type Key = keyof typeof en;
