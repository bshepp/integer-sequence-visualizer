import type { ExampleEntry } from './types';
import { t } from '../i18n/t';
import {
  kolakoski, fibonacci, naturals, primes, recaman, thueMorse, ruler, norgard, oeisSeq,
  A000464_TERMS,
  A000376_TERMS, A000828_TERMS, A001553_TERMS, A019488_TERMS, A039685_TERMS, A039970_TERMS,
} from './sequences';

const N = 600;

// Every caption that claims something about structure is backed by a
// measurement in `evidence`, recomputed in tests/examples/verdicts.test.ts.
// Entries we have not measured carry verdict 'open' and say so - an honest
// and rather more interesting thing for this particular landing page to
// admit than a guess would be.
export const EXAMPLES: ExampleEntry[] = [
  {
    id: 'primes-polyarc',
    title: t('example.primes-polyarc.title'),
    // 58 terms, which is what the OEIS publishes inline for A000040 and what
    // the engine loads when you open this entry. More primes do not improve
    // it, and the landing page now lets anyone check that in one click: the
    // drawing is two spirals and a sweep, 500 primes fragment it into a chain
    // of small coils, and 10,000 is a tangled clump using a third of the frame.
    // The walk gets longer, so its bounding box grows, so the fit shrinks every
    // coil. This comment asserted it for weeks before it was verified.
    sequence: oeisSeq('A000040', 'The prime numbers', primes(58)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A000040' },
      vizId: 'polyarc', params: { angle: 64, modulus: 187, offset: -90 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'untestable',
    caption: t('example.primes-polyarc.caption'),
    body: t('example.primes-polyarc.body'),
    evidence: {
      statistic: 'residueStep',
      measured: 0.05047377802795759,
      n: 200, seed: 1,
      rungs: [
        { surrogate: 'permutation', bandLo: 0.4172999343277981, bandHi: 0.5563373674828783, median: 0.4906651655877662 },
        { surrogate: 'matched', bandLo: 0.07130124777183601, bandHi: 0.09907120743034056, median: 0.08443568815085843 },
        { surrogate: 'difference', bandLo: 0.05047377802795759, bandHi: 0.05047377802795759, median: 0.05047377802795759 },
      ],
    },
  },
  {
    id: 'kolakoski-spiral',
    title: t('example.kolakoski-spiral.title'),
    sequence: oeisSeq('A000002', 'Kolakoski sequence', kolakoski(N)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A000002' },
      vizId: 'turtle', params: { angle: 90, k: 4 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'survives-steps',
    caption: t('example.kolakoski-spiral.caption'),
    body: t('example.kolakoski-spiral.body'),
    evidence: {
      statistic: 'longestRun',
      measured: 2,
      n: 200, seed: 1,
      rungs: [
        { surrogate: 'permutation', bandLo: 7, bandHi: 15, median: 9 },
        { surrogate: 'matched', bandLo: 7, bandHi: 15, median: 10 },
        { surrogate: 'difference', bandLo: 5, bandHi: 9, median: 6 },
      ],
    },
  },
  {
    id: 'a000464-pentagram',
    title: t('example.a000464-pentagram.title'),
    sequence: oeisSeq('A000464', 'Expansion of e.g.f. sin(x)/cos(2*x)', A000464_TERMS),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A000464' },
      vizId: 'turtle', params: { angle: 73, k: 4 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'untestable',
    caption: t('example.a000464-pentagram.caption'),
    body: t('example.a000464-pentagram.body'),
    evidence: {
      statistic: 'residueAlternation',
      measured: -0.9333333333333332,
      n: 200, seed: 1,
      rungs: [
        { surrogate: 'permutation', bandLo: -0.5404761904761906, bandHi: 0.40595238095238106, median: -0.12976190476190474 },
        { surrogate: 'matched', bandLo: -0.08674242424242425, bandHi: 0.7333333333333333, median: 0.38888888888888884 },
        { surrogate: 'difference', bandLo: -0.9333333333333332, bandHi: -0.9333333333333332, median: -0.9333333333333332 },
      ],
    },
  },
  {
    id: 'fibonacci-rosette',
    title: t('example.fibonacci-rosette.title'),
    // 240 terms because that is exactly ten Pisano periods at this modulus,
    // which is one complete rosette. More terms retrace the same figure.
    sequence: oeisSeq('A000045', 'Fibonacci numbers', fibonacci(240)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A000045' },
      vizId: 'polyarc', params: { angle: 1, modulus: 36, offset: -18 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'survives-steps',
    caption: t('example.fibonacci-rosette.caption'),
    body: t('example.fibonacci-rosette.body'),
    evidence: {
      statistic: 'residuePeriodicity',
      measured: 1,
      n: 200, seed: 1,
      rungs: [
        { surrogate: 'permutation', bandLo: 0.10964912280701754, bandHi: 0.14516129032258066, median: 0.12352941176470589 },
        { surrogate: 'matched', bandLo: 0.10891089108910891, bandHi: 0.14689265536723164, median: 0.12626262626262627 },
        { surrogate: 'difference', bandLo: 0.08368200836820083, bandHi: 0.08403361344537816, median: 0.08368200836820083 },
      ],
    },
  },
  {
    id: 'rainbow-rings',
    title: t('example.rainbow-rings.title'),
    // 2500 terms (a ~50x50 spiral): the beat between the hue period and the
    // winding radius only becomes legible once the spiral has wound enough
    // times for successive arms to line up.
    sequence: oeisSeq('A001477', 'The non-negative integers', naturals(2500)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A001477' },
      vizId: 'ulam', params: { colorBy: 'mod', modulus: 12 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'foregone',
    caption: t('example.rainbow-rings.caption'),
    body: t('example.rainbow-rings.body'),
  },
  {
    id: 'primes-spiral',
    title: t('example.primes-spiral.title'),
    sequence: oeisSeq('A000040', 'The prime numbers', primes(N)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A000040' },
      vizId: 'modgrid', params: { modulus: 6, columns: 30 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    caption: t('example.primes-spiral.caption'),
    body: t('example.primes-spiral.body'),
  },
  {
    id: 'recaman-walk',
    title: t('example.recaman-walk.title'),
    sequence: oeisSeq('A005132', "Recamán's sequence", recaman(N)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A005132' },
      vizId: 'scatter', params: { scale: 'linear' },
      mode: 'side', surrogate: 'difference', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    caption: t('example.recaman-walk.caption'),
    body: t('example.recaman-walk.body'),
  },
  {
    id: 'fibonacci-ratios',
    // "A real result" on an entry whose verdict is `open` - nothing was
    // measured here at all. The result is real because it is a theorem, which
    // is a different sense of the word than the one the rest of the site
    // spends its time being careful about, so it says theorem.
    title: t('example.fibonacci-ratios.title'),
    // Only 40 terms: the ratio converges within about 20, so the full 600
    // would render as a flat line with the interesting part squashed into
    // the first 3% of the width.
    sequence: oeisSeq('A000045', 'Fibonacci numbers', fibonacci(40)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A000045' },
      vizId: 'differences', params: { mode: 'ratios' },
      mode: 'off', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    caption: t('example.fibonacci-ratios.caption'),
    body: t('example.fibonacci-ratios.body'),
  },
  {
    id: 'kolakoski-turtle',
    title: t('example.kolakoski-turtle.title'),
    sequence: oeisSeq('A000002', 'Kolakoski sequence', kolakoski(N)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A000002' },
      vizId: 'ulam', params: { colorBy: 'mod', modulus: 2 },
      mode: 'flip', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    caption: t('example.kolakoski-turtle.caption'),
    body: t('example.kolakoski-turtle.body'),
  },
  {
    id: 'thue-morse',
    title: t('example.thue-morse.title'),
    sequence: oeisSeq('A010060', 'Thue-Morse sequence', thueMorse(N)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A010060' },
      vizId: 'turtle', params: { angle: 90, k: 4 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'survives-steps',
    caption: t('example.thue-morse.caption'),
    body: t('example.thue-morse.body'),
    evidence: {
      statistic: 'residueAlternation',
      measured: -0.335,
      n: 200, seed: 1,
      rungs: [
        { surrogate: 'permutation', bandLo: -0.08833333333333333, bandHi: 0.06833333333333333, median: -0.005 },
        { surrogate: 'matched', bandLo: -0.08006410256410218, bandHi: 0.0714568515884306, median: 0.0013888117069556147 },
        { surrogate: 'difference', bandLo: 0.11925750473721021, bandHi: 0.25739177223202725, median: 0.19205609176829902 },
      ],
    },
  },
  {
    id: 'ruler',
    title: t('example.ruler.title'),
    sequence: oeisSeq('A001511', 'The ruler sequence', ruler(N)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A001511' },
      vizId: 'modgrid', params: { modulus: 8, columns: 32 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    caption: t('example.ruler.caption'),
    body: t('example.ruler.body'),
  },
  {
    id: 'norgard',
    title: t('example.norgard.title'),
    sequence: oeisSeq('A004718', "Per Norgard's infinity series", norgard(N)),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A004718' },
      vizId: 'scatter', params: { scale: 'linear' },
      mode: 'over', surrogate: 'difference', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    caption: t('example.norgard.caption'),
    body: t('example.norgard.body'),
  },

  // ---------------------------------------------------------------------
  // From the SeqFan thread. Drawn, not worked.
  //
  // The settings and term counts NCurve printed on Bill McEachen's own images,
  // read off his messages of 3 and 4 August 2026, and drawn NCurve's way round
  // (see handOf in polyarc.ts). Bill said he iterated no parameters, and for
  // all but one that is NCurve's rule at its defaults, arc = a(n) mod 360 - 180.
  // The exception is A019488, which he took from a drawing Neil Sloane had
  // added: mod 220, +320. The point of the shelf is that these are the
  // thread's images, now with a null model one click away - so they have to be
  // the thread's images. Until September the counts were whatever had been
  // bundled and Sloane's was drawn at the defaults, which is a different
  // picture from the one the text describes.
  //
  // Every one carries verdict 'open' and says in its own words that nothing
  // has been measured. Naming a sequence is not the same as knowing anything
  // about it, and the gap between those two is what the site is for.
  // ---------------------------------------------------------------------
  {
    id: 'thread-french-curve',
    title: t('example.thread-french-curve.title'),
    sequence: oeisSeq('A000376', 'Topswops', A000376_TERMS),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A000376' },
      vizId: 'polyarc', params: { angle: 1, modulus: 360, offset: -180 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    group: 'thread',
    caption: t('example.thread-french-curve.caption'),
    body: t('example.thread-french-curve.body'),
  },
  {
    id: 'thread-propeller',
    title: t('example.thread-propeller.title'),
    sequence: oeisSeq('A000828', 'E.g.f. cos(x)/(cos(x) - sin(x))', A000828_TERMS),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A000828' },
      vizId: 'polyarc', params: { angle: 1, modulus: 360, offset: -180 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    group: 'thread',
    caption: t('example.thread-propeller.caption'),
    body: t('example.thread-propeller.body'),
  },
  {
    id: 'thread-saw-blade',
    title: t('example.thread-saw-blade.title'),
    sequence: oeisSeq('A001553', 'a(n) = 1^n + 2^n + ... + 6^n', A001553_TERMS),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A001553' },
      vizId: 'polyarc', params: { angle: 1, modulus: 360, offset: -180 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    group: 'thread',
    caption: t('example.thread-saw-blade.caption'),
    body: t('example.thread-saw-blade.body'),
  },
  {
    id: 'thread-sloane',
    title: t('example.thread-sloane.title'),
    sequence: oeisSeq('A019488', 'Expansion of 1/((1-4*x)*(1-6*x)*(1-11*x))', A019488_TERMS),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A019488' },
      vizId: 'polyarc', params: { angle: 1, modulus: 220, offset: 320 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    group: 'thread',
    caption: t('example.thread-sloane.caption'),
    body: t('example.thread-sloane.body'),
  },
  {
    id: 'thread-zipper',
    title: t('example.thread-zipper.title'),
    sequence: oeisSeq('A039685', 'Numbers m such that m^2 ends in 444', A039685_TERMS),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A039685' },
      vizId: 'polyarc', params: { angle: 1, modulus: 360, offset: -180 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    group: 'thread',
    caption: t('example.thread-zipper.caption'),
    body: t('example.thread-zipper.body'),
  },
  {
    id: 'thread-slinky',
    title: t('example.thread-slinky.title'),
    sequence: oeisSeq('A039970', 'A d-perfect sequence', A039970_TERMS),
    state: {
      seqRef: { kind: 'oeis', aNumber: 'A039970' },
      vizId: 'polyarc', params: { angle: 1, modulus: 360, offset: -180 },
      mode: 'side', surrogate: 'permutation', seed: 1, ensembleN: 200,
    },
    verdict: 'open',
    group: 'thread',
    caption: t('example.thread-slinky.caption'),
    body: t('example.thread-slinky.body'),
  },
];

export function heroEntry(): ExampleEntry {
  return EXAMPLES[0]!;
}

/** The measured shelf, hero first. */
export function workedEntries(): ExampleEntry[] {
  return EXAMPLES.filter((e) => e.group !== 'thread');
}

/** Drawn but untested, straight from the SeqFan discussion. */
export function threadEntries(): ExampleEntry[] {
  return EXAMPLES.filter((e) => e.group === 'thread');
}
