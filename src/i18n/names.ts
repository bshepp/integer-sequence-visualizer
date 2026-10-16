import { currentLocale } from './locale';
import { HAND_NAMES_ZH } from './oeis-names.zh';
import type { Sequence } from '../sequence/sequence';

export function nameZhFor(aNumber: string | undefined, machine?: string): { zh: string; source: 'hand' | 'machine' } | null {
  if (aNumber && HAND_NAMES_ZH[aNumber]) return { zh: HAND_NAMES_ZH[aNumber]!.zh, source: 'hand' };
  if (machine) return { zh: machine, source: 'machine' };
  return null;
}

/** Fills nameZh from the hand map. Bundled gallery sequences get theirs here, with no network. */
export function applyHandNames<T extends Sequence>(seq: T): T {
  const r = nameZhFor(seq.aNumber, seq.nameZh);
  return r ? { ...seq, nameZh: r.zh, nameZhSource: r.source } : seq;
}

/**
 * Chinese first, English after; English alone where no Chinese exists or on
 * the English page. On screen only: citations, exports and filenames keep the
 * English OEIS name, which is the bibliographic identifier.
 */
export function displayName(seq: Pick<Sequence, 'name' | 'nameZh'>): string {
  if (currentLocale() === 'zh' && seq.nameZh) return `${seq.nameZh} (${seq.name})`;
  return seq.name;
}
