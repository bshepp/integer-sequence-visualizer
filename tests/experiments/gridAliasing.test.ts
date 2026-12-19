import { describe, it, expect } from 'vitest';
import {
  boxAverage, decimate, pairField, totalVariation, runGridAliasingExperiment,
} from '../../src/experiments/gridAliasing';
import { polygonal } from '../../src/experiments/foldCount';
import { permutationSurrogate } from '../../src/nullmodel/surrogates';
import { SequenceView, type Sequence } from '../../src/sequence/sequence';

const view = (terms: bigint[], name = 'fixture'): SequenceView =>
  new SequenceView({ terms, name, offset: 0, source: 'paste' } as Sequence);

/** The s-gonal numbers as BigInt terms: residues mod m are strongly periodic. */
const polygonalTerms = (s: number, n: number): bigint[] =>
  Array.from({ length: n }, (_, i) => BigInt(polygonal(s, i)));

const SQUARES = polygonalTerms(4, 400);

const OPTS = {
  modulus: 36, combine: 'sum' as const, edge: 96,
  factors: [1, 2, 3, 4, 6, 8], n: 30, seed: 1,
};

describe('decimate', () => {
  // 4x4 row-major 0..15, so every expected value below is checkable by eye.
  const field = Float64Array.from({ length: 16 }, (_, i) => i);

  it('is the identity at k = 1', () => {
    expect(Array.from(decimate(field, 4, 1).data)).toEqual(Array.from(field));
    expect(decimate(field, 4, 1).size).toBe(4);
  });

  it('point-samples the top-left of each block', () => {
    const out = decimate(field, 4, 2);
    expect(out.size).toBe(2);
    // (0,0) (0,2) / (2,0) (2,2)
    expect(Array.from(out.data)).toEqual([0, 2, 8, 10]);
  });
});

describe('boxAverage', () => {
  const field = Float64Array.from({ length: 16 }, (_, i) => i);

  it('is the identity at k = 1', () => {
    expect(Array.from(boxAverage(field, 4, 1).data)).toEqual(Array.from(field));
  });

  it('averages each k x k block', () => {
    const out = boxAverage(field, 4, 2);
    expect(out.size).toBe(2);
    // {0,1,4,5} {2,3,6,7} / {8,9,12,13} {10,11,14,15}
    expect(Array.from(out.data)).toEqual([2.5, 4.5, 10.5, 12.5]);
  });

  it('leaves a constant field constant', () => {
    const flat = new Float64Array(16).fill(7);
    expect(Array.from(boxAverage(flat, 4, 2).data)).toEqual([7, 7, 7, 7]);
  });
});

describe('totalVariation', () => {
  it('is 0 for a constant field, with no division by a zero spread', () => {
    expect(totalVariation(new Float64Array(16).fill(3), 4)).toBe(0);
  });

  it('is maximal for a field that alternates every cell', () => {
    // Checkerboard: every orthogonal neighbour differs by the full spread, so
    // normalised TV is exactly 1. This pins the normalisation.
    const n = 6;
    const cb = new Float64Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) cb[y * n + x] = (x + y) % 2;
    expect(totalVariation(cb, n)).toBeCloseTo(1, 12);
  });

  it('is scale-invariant, because it is normalised by the value spread', () => {
    const n = 8;
    const a = new Float64Array(n * n);
    const b = new Float64Array(n * n);
    for (let i = 0; i < n * n; i++) { a[i] = i % 5; b[i] = (i % 5) * 1000; }
    expect(totalVariation(b, n)).toBeCloseTo(totalVariation(a, n), 12);
  });
});

describe('pairField', () => {
  it('combines residues, not raw terms, and stays inside [0, m)', () => {
    const f = pairField(view(SQUARES), 36, 'sum', 40);
    expect(f.length).toBe(40 * 40);
    for (const v of f) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(36); }
  });

  it('is symmetric under sum and product, and antisymmetric under difference', () => {
    const n = 24;
    for (const combine of ['sum', 'product'] as const) {
      const f = pairField(view(SQUARES), 36, combine, n);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        expect(f[y * n + x]).toBe(f[x * n + y]);
      }
    }
    const d = pairField(view(SQUARES), 36, 'difference', n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      expect((d[y * n + x]! + d[x * n + y]!) % 36).toBe(0);
    }
  });
});

describe('grid-aliasing experiment', () => {
  it('is deterministic under a fixed seed', () => {
    expect(runGridAliasingExperiment(view(SQUARES), OPTS))
      .toEqual(runGridAliasingExperiment(view(SQUARES), OPTS));
  });

  it('reports a sample per usable factor, and k = 1 cannot alias', () => {
    const v = runGridAliasingExperiment(view(SQUARES), OPTS);
    expect(v.samples.map((s) => s.k)).toEqual(OPTS.factors);
    const k1 = v.samples.find((s) => s.k === 1)!;
    // At k = 1 both samplers are the identity, so there is no sampling choice
    // left to disagree about. A non-zero gap here means one of them is wrong.
    expect(k1.aliasGap).toBe(0);
    expect(k1.pointTV).toBeCloseTo(k1.boxTV, 12);
  });

  it('finds a resolution where the two samplers disagree', () => {
    const v = runGridAliasingExperiment(view(SQUARES), OPTS);
    expect(v.worstAliasGap).not.toBeNull();
    expect(v.worstAliasGap!.k).toBeGreaterThan(1);
    expect(v.worstAliasGap!.aliasGap).toBeGreaterThan(0);
  });

  it('keeps ratio and the verdict flag consistent with the two spreads', () => {
    const v = runGridAliasingExperiment(view(SQUARES), OPTS);
    expect(v.nullSpread).toBeGreaterThan(0);
    expect(v.ratio).toBeCloseTo(v.rendererSpread / v.nullSpread, 9);
    expect(v.resolutionMatters).toBe(v.ratio > 1);
  });

  it('misrepresents in both directions, so neither sampler bounds the other', () => {
    // Written first as "box-averaging always smooths, so boxTV <= pointTV",
    // which is false and worth keeping the record of. Point-sampling does not
    // produce a low-passed version of the field; it produces an *aliased* one,
    // and that can come out either rougher or smoother than the filtered
    // truth. Measured on the squares mod 36 at edge 96: k=2 gives point 0.375
    // against box 0.217, and k=6 gives point 0.000 against box 0.438. Any
    // one-sided bound here is a wrong model of aliasing.
    const v = runGridAliasingExperiment(view(SQUARES), OPTS);
    const coarse = v.samples.filter((s) => s.k > 1);
    expect(coarse.some((s) => s.pointTV > s.boxTV)).toBe(true);
    expect(coarse.some((s) => s.pointTV < s.boxTV)).toBe(true);
  });

  it('collapses the field entirely at a stride that resonates with the modulus', () => {
    // The sharpest case the experiment can show, and it is exact arithmetic
    // rather than a judgement: (6j)^2 = 36j^2 ≡ 0 (mod 36), so every 6th
    // square has residue 0, so point-sampling the squares mod 36 at stride 6
    // yields a field that is identically zero. A naive render at that
    // resolution shows a blank grey square while the full field has total
    // variation 0.33. The structure did not weaken - the sampling deleted it.
    const v = runGridAliasingExperiment(view(SQUARES), OPTS);
    const k6 = v.samples.find((s) => s.k === 6)!;
    expect(k6.pointTV).toBe(0);
    expect(k6.boxTV).toBeGreaterThan(0.4);
    const k1 = v.samples.find((s) => s.k === 1)!;
    expect(k1.pointTV).toBeGreaterThan(0.3);
  });

  it('a periodic sequence is more resolution-dependent than a shuffle of itself', () => {
    // The claim the whole experiment rests on. Residues of the squares mod 36
    // are periodic, so the pair field has structure at a definite scale and
    // the sampling grid can beat against it. Destroy the period by shuffling
    // the same multiset and there is no longer a scale to interfere with, so
    // resolution should matter relatively less.
    const periodic = runGridAliasingExperiment(view(SQUARES), OPTS);
    const shuffled = runGridAliasingExperiment(
      view(permutationSurrogate(SQUARES, 12345)), OPTS,
    );
    expect(periodic.ratio).toBeGreaterThan(shuffled.ratio);
  });

  it('drops factors too coarse to leave an adjacency to measure', () => {
    const v = runGridAliasingExperiment(view(SQUARES), { ...OPTS, edge: 8, factors: [1, 2, 8, 50] });
    // edge 8 / k 8 leaves a 1x1 field and k 50 leaves nothing: neither has a
    // neighbouring pair, so TV is undefined rather than 0 and they are dropped.
    expect(v.samples.map((s) => s.k)).toEqual([1, 2]);
  });

  it('refuses a field it cannot build from the terms it was given', () => {
    expect(() => runGridAliasingExperiment(view(SQUARES.slice(0, 10)), OPTS))
      .toThrow(/edge/i);
  });
});
