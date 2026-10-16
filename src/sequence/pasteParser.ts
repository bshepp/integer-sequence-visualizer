import type { Sequence } from './sequence';
import { t } from '../i18n/t';

export function parsePasted(text: string): bigint[] {
  const cleaned = text.replace(/[\[\]{}()]/g, ' ');
  const tokens = cleaned.split(/[\s,;]+/).filter((t) => t.length > 0);
  if (tokens.length === 0) throw new Error(t('paste.none'));
  return tokens.map((tok) => {
    if (!/^[+-]?\d+$/.test(tok)) {
      throw new Error(t('paste.notInteger', { tok }));
    }
    return BigInt(tok);
  });
}

export function sequenceFromPaste(text: string): Sequence {
  return {
    terms: parsePasted(text),
    name: t('seq.pasted'),
    offset: 0,
    source: 'paste',
  };
}
