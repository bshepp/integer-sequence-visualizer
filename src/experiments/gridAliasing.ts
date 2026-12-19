import { SequenceView, type Sequence } from '../sequence/sequence';
import { makeSurrogate } from '../nullmodel/surrogates';

/**
 * Is the pattern in the sequence, or in how finely it was sampled?
 *
 * Every other null model in this project perturbs the *sequence* and holds the
 * renderer fixed. This one is the transpose: it holds the sequence fixed and
 * perturbs the renderer, because there is a class of structure neither
 * shuffling nor restyling can see.
 *
 * Interference is the case that matters. A moire figure depends on the
 * sequence's period, so a permutation surrogate destroys the period, destroys
 * the interference, and the measure moves a long way - which the ensemble
 * reads as "the structure is real". It is a false positive, and it is the
 * quiet direction of error for a tool whose whole job is telling structure
 * from drawing.
 *
 * The construction tested here is the pairwise grid: cell (x, y) combines
 * a(x) with a(y) and the grid is shown as greyscale. Sampling a doubly
 * periodic field onto a lattice is the textbook way to manufacture a pattern
 * that is in neither the numbers nor the rule.
 *
 * `src/experiments/lineShape.ts` already established the method - renderer
 * spread over null spread, and a ratio above 1 means the renderer moved the
 * measure more than chance did. This applies it to a parameter that can
 * change what you would conclude, rather than to a cosmetic one.
 *
 * Deterministic: seeded surrogates, exact integer field construction, no
 * canvas and no pixels. See
 * docs/superpowers/specs/2026-10-17-renderer-null-model-design.md for what a
 * result may and may not be read as saying.
 */

/**
 * How a cell combines its two terms.
 *
 * The rule the prompting app uses is **not known here** - the message
 * announcing it named none, and the sketch was not read. These three are
 * plausible reconstructions of the same class of image and nothing in this
 * module claims any of them is that app's. Combining is done on the residues
 * rather than the raw terms, which is exact and not an approximation:
 * reduction mod m is a ring homomorphism, so (a + b) mod m, (a - b) mod m and
 * (a * b) mod m are unchanged by reducing a and b first. Doing it that way
 * keeps the field in small integers and costs `edge` BigInt divisions instead
 * of `edge^2`.
 */
export type Combine = 'sum' | 'product' | 'difference';

/** A square field and its edge length, kept together so size can never drift. */
export interface Field { data: Float64Array; size: number; }

export interface AliasSample {
  /** Decimation factor: 1 is the field itself. */
  k: number;
  /** Output edge length in cells, floor(edge / k). */
  size: number;
  /** Normalised total variation after point-sampling - what a naive render shows. */
  pointTV: number;
  /** Normalised total variation after box-averaging - what an antialiased render shows. */
  boxTV: number;
  /**
   * |pointTV - boxTV|.
   *
   * Both samplers see identical data and produce identical dimensions, so
   * nothing but the sampling can account for a difference between them. This
   * is the part of the picture that belongs to the sampling grid.
   */
  aliasGap: number;
}

export interface GridAliasingVerdict {
  samples: AliasSample[];
  /** Range of pointTV across resolutions, on the real sequence. */
  rendererSpread: number;
  /** Range of pointTV across surrogates, at full resolution. */
  nullSpread: number;
  /** rendererSpread / nullSpread; Infinity when the null arm does not move at all. */
  ratio: number;
  /** ratio > 1: resolution moved the measure more than reshuffling the sequence did. */
  resolutionMatters: boolean;
  /** The resolution at which the two samplers disagree most, or null if there are none. */
  worstAliasGap: AliasSample | null;
}

/**
 * The pairwise grid: cell (x, y) = combine(a(x) mod m, a(y) mod m).
 *
 * Residues are read once into a lookup rather than per cell, so this costs
 * `edge` BigInt reductions rather than `edge^2` of them - `SequenceView.mod`
 * allocates two BigInts per call and the field is quadratic in `edge`.
 */
export function pairField(
  seq: SequenceView, modulus: number, combine: Combine, edge: number,
): Float64Array {
  if (!Number.isInteger(edge) || edge < 2) {
    throw new RangeError(`pairField: edge must be an integer >= 2, got ${edge}`);
  }
  if (edge > seq.length) {
    throw new RangeError(
      `pairField: edge ${edge} needs ${edge} terms but the sequence has ${seq.length}`,
    );
  }
  if (!Number.isInteger(modulus) || modulus < 2) {
    throw new RangeError(`pairField: modulus must be an integer >= 2, got ${modulus}`);
  }

  const r = new Int32Array(edge);
  for (let i = 0; i < edge; i++) r[i] = seq.mod(i, modulus);

  const out = new Float64Array(edge * edge);
  for (let y = 0; y < edge; y++) {
    const ry = r[y]!;
    for (let x = 0; x < edge; x++) {
      const rx = r[x]!;
      let v: number;
      switch (combine) {
        case 'sum': v = (rx + ry) % modulus; break;
        case 'product': v = (rx * ry) % modulus; break;
        // Normalised back into [0, m): a greyscale cell has no negative level.
        case 'difference': v = ((rx - ry) % modulus + modulus) % modulus; break;
      }
      out[y * edge + x] = v;
    }
  }
  return out;
}

/**
 * Point-sample every k-th cell: what a render does when it maps the field
 * onto a smaller raster without filtering. This is the sampler that aliases.
 */
export function decimate(field: Float64Array, size: number, k: number): Field {
  const out = Math.floor(size / k);
  const data = new Float64Array(out * out);
  for (let y = 0; y < out; y++) {
    for (let x = 0; x < out; x++) data[y * out + x] = field[y * k * size + x * k]!;
  }
  return { data, size: out };
}

/**
 * Average each k x k block: what an antialiased render does.
 *
 * Averaging happens on the linear cell values, not circularly on residues.
 * That is deliberate and it is the faithful model: a greyscale render maps
 * residue to grey level linearly and then averages *grey levels*, so a block
 * containing 0 and m-1 really does come out mid-grey on screen. Averaging
 * them circularly would model a renderer nobody wrote.
 */
export function boxAverage(field: Float64Array, size: number, k: number): Field {
  const out = Math.floor(size / k);
  const data = new Float64Array(out * out);
  const cells = k * k;
  for (let y = 0; y < out; y++) {
    for (let x = 0; x < out; x++) {
      let sum = 0;
      for (let dy = 0; dy < k; dy++) {
        const row = (y * k + dy) * size + x * k;
        for (let dx = 0; dx < k; dx++) sum += field[row + dx]!;
      }
      data[y * out + x] = sum / cells;
    }
  }
  return { data, size: out };
}

/**
 * Mean absolute difference between orthogonally adjacent cells, divided by
 * the field's own value spread.
 *
 * Normalising by the spread is what makes the number comparable across moduli
 * and across resolutions, which is the entire point of computing it at several
 * resolutions. A field alternating by its full range on every neighbour scores
 * exactly 1; a constant field scores 0 rather than dividing by a zero spread.
 *
 * Total variation rather than a spectral measure because it is exact, has no
 * window or leakage choice to get wrong, and is monotone in the thing being
 * asked about. What it cannot do is attribute a fringe to a particular beat
 * frequency - that needs a 2-D transform and is deliberately out of scope.
 */
export function totalVariation(field: Float64Array, size: number): number {
  if (size < 2) return 0;
  let lo = field[0]!, hi = field[0]!;
  for (let i = 0; i < field.length; i++) {
    const v = field[i]!;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const spread = hi - lo;
  if (spread === 0) return 0;

  let sum = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 1; x < size; x++) {
      sum += Math.abs(field[y * size + x]! - field[y * size + x - 1]!);
    }
  }
  for (let y = 1; y < size; y++) {
    for (let x = 0; x < size; x++) {
      sum += Math.abs(field[y * size + x]! - field[(y - 1) * size + x]!);
    }
  }
  const pairs = 2 * size * (size - 1);
  return sum / pairs / spread;
}

const range = (xs: number[]): number => {
  if (xs.length === 0) return 0;
  let lo = xs[0]!, hi = xs[0]!;
  for (const x of xs) { if (x < lo) lo = x; if (x > hi) hi = x; }
  return hi - lo;
};

export function runGridAliasingExperiment(
  seq: SequenceView,
  opts: {
    modulus: number; combine: Combine; edge: number;
    factors: number[]; n: number; seed: number;
  },
): GridAliasingVerdict {
  const { modulus, combine, edge, n, seed } = opts;
  const field = pairField(seq, modulus, combine, edge);

  // A factor leaving fewer than two cells on a side has no neighbouring pair,
  // so its total variation is undefined rather than zero. Dropping it keeps a
  // meaningless 0 out of the spread, where it would otherwise look like a
  // resolution at which all structure vanished.
  const usable = opts.factors.filter(
    (k) => Number.isInteger(k) && k >= 1 && Math.floor(edge / k) >= 2,
  );

  const samples: AliasSample[] = usable.map((k) => {
    const point = decimate(field, edge, k);
    const box = boxAverage(field, edge, k);
    const pointTV = totalVariation(point.data, point.size);
    const boxTV = totalVariation(box.data, box.size);
    return { k, size: point.size, pointTV, boxTV, aliasGap: Math.abs(pointTV - boxTV) };
  });

  const rendererSpread = range(samples.map((s) => s.pointTV));

  // Null arm: hold the sampling fixed at full resolution - the one setting
  // that involves no sampling choice at all - and vary the sequence instead.
  // Exactly the shape of lineShape.ts's null arm, which fixes the join and
  // shuffles the terms.
  const terms = seq.seq.terms;
  const nullTVs: number[] = [];
  for (let j = 0; j < n; j++) {
    const surr: Sequence = {
      terms: makeSurrogate(terms, 'permutation', seed + j),
      name: 'surrogate', offset: 0, source: 'paste',
    };
    nullTVs.push(totalVariation(pairField(new SequenceView(surr), modulus, combine, edge), edge));
  }
  const nullSpread = range(nullTVs);

  const ratio = nullSpread === 0 ? Infinity : rendererSpread / nullSpread;
  const worstAliasGap = samples.reduce<AliasSample | null>(
    (best, s) => (best === null || s.aliasGap > best.aliasGap ? s : best), null,
  );

  return { samples, rendererSpread, nullSpread, ratio, resolutionMatters: ratio > 1, worstAliasGap };
}
