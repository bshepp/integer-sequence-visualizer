# A null model that perturbs the renderer

*Written overnight 2026-10-17 against a one-line brief ("let's build the
renderer-perturbing null model"). The owner was asleep; this is the design
artifact to review before the code is trusted, not after.*

## The gap this fills

Every null model in this app perturbs the **sequence** and holds the renderer
fixed. `SURROGATES` is `permutation | difference | matched` (`src/ui/app.ts:45`),
and `runEnsemble` calls `viz.statistics(view, job.params)` with one fixed
`params` for every draw (`src/nullmodel/ensemble.ts`). Nothing anywhere varies
how the picture was drawn.

That leaves one class of structure invisible to every test on the site:
**structure that is a joint property of the sequence and the rendering.**
Interference - moiré - is the clearest case. A moiré figure depends on the
sequence's period, so shuffling destroys the period, destroys the moiré, and
the statistic moves a long way. The existing ensemble reads that movement as
*the structure is real*. It is a false positive, and it is the quiet direction
of error for a tool whose job is telling structure from drawing.

`src/experiments/lineShape.ts` already has the right method and applies it to
one cosmetic parameter:

> renderer spread / null spread -> ratio -> "does the renderer move this more
> than chance does?"

It sweeps `CanvasLineJoin` on a hardcoded turtle view. What is missing is the
same method on the parameters where interference actually lives.

## What prompted it

George Whale's NGrid, posted to SeqFan on 2026-10-13 under the subject
"Grid visualisation of sequences"
(https://groups.google.com/g/seqfan/c/oLgx3MfC7F0), in his words:

> "NGrid represents an integer sequence as a grid / matrix in which each (x, y)
> entry combines two sequence terms, a(x) and a(y), and converts the grid into
> a greyscale image."

A 2-D field sampled onto a pixel lattice is the textbook moiré construction.
If the field is larger than the canvas it must be downsampled, and
downsampling a periodic 2-D field manufactures pattern that is in neither the
sequence nor the rule - only in the sampling.

**The exact combining rule NGrid uses is not known here.** George's message
names none, and the sketch was not read. `combine` is therefore a parameter of
this module with three honest options, and no claim is made anywhere that any
of them is NGrid's. This module reconstructs the *class* of image, not the app.

## The test

Two samplers of the same field, at the same output size:

- **decimate** - point-sample every k-th cell. This is what a naive render
  does, and it aliases.
- **boxAverage** - average each k x k block. This is antialiasing.

Both see identical data and produce identical output dimensions. They differ
only in whether high-frequency content is folded or integrated away.

> **If the two disagree, the difference is the aliasing.** Nothing else can
> account for it, because nothing else differs.

That is the whole measurement, and it needs no FFT, no canvas, and no pixels.

### The statistic

Normalised total variation: mean absolute difference between orthogonally
adjacent cells, divided by the field's own value spread so it is comparable
across moduli and field sizes. A smooth field scores near 0; a field with
cell-to-cell banding scores high.

Total variation is chosen over a spectral measure because it is exact in
integer arithmetic, has no window or leakage choices to get wrong, and is
monotone in the thing being asked about. The cost is that it cannot *attribute*
a fringe to a particular beat frequency. Attribution is deferred (see
Not in scope).

### The two arms

| Arm | Held fixed | Varied | Answers |
|---|---|---|---|
| **renderer** | terms, modulus, combine | output resolution k | does how finely it was drawn change the measure? |
| **null** | resolution k, modulus, combine | terms (permutation surrogates) | how much does chance move the measure? |

`ratio = rendererSpread / nullSpread`, exactly as `lineShape.ts` defines it.
Above 1 means the resolution moved the measure more than reshuffling the
sequence did.

## What a result may and may not say

**May:** "this measure depends more on the output resolution than on the
sequence." That is a statement about the pair, and it is what the numbers
support.

**May not:** "this is moiré", "this pattern is fake", or "this sequence has no
structure". Aliasing is one way to make a resolution-dependent measure and this
test does not establish it is the only one operating. The app's own About page
already holds the line that a null model "cannot tell you whether the thing you
are looking at is worth anything"; this one inherits that limit and adds its
own.

A high `aliasGap` is also **not a defect in NGrid**. A greyscale pairwise grid
has to be sampled somehow, and every choice has consequences. The finding is
about what a viewer may conclude from the picture, not about the tool.

## Interface

```ts
export type Combine = 'sum' | 'product' | 'difference';

export interface AliasSample {
  k: number;              // decimation factor
  size: number;           // output edge length in cells
  pointTV: number;        // normalised TV of the decimated field
  boxTV: number;          // normalised TV of the box-averaged field
  aliasGap: number;       // |pointTV - boxTV|
}

export interface GridAliasingVerdict {
  samples: AliasSample[];
  rendererSpread: number; // range of pointTV across k, real sequence
  nullSpread: number;     // range of pointTV across surrogates, k fixed
  ratio: number;          // rendererSpread / nullSpread; Infinity if null is flat
  resolutionMatters: boolean;   // ratio > 1
  worstAliasGap: AliasSample | null;  // largest disagreement between samplers
}

export function runGridAliasingExperiment(
  seq: SequenceView,
  opts: { modulus: number; combine: Combine; edge: number; factors: number[];
          n: number; seed: number },
): GridAliasingVerdict;
```

Determinism is a hard requirement, as everywhere else in `src/`: seeded
`mulberry32` via `makeSurrogate`, no `Math.random()`, no canvas, no floats in
the field construction.

## Not in scope, deliberately

- **Spectral attribution.** Predicting fringe positions from |m*f1 - n*f2| and
  checking the peaks land there is the stronger experiment and the publishable
  one. It needs a 2-D DFT and a decision about windowing, and it changes what
  the site claims. It should be designed, not bolted on tonight.
- **A UI surface.** This lands as a tested module and a `docs/*-answer.md`
  write-up, matching `lineShape.ts` and `pentagram.ts`, which are also
  headless. Wiring it into the engine panel is a separate decision because it
  would add a fifth comparison mode and new i18n keys in two languages.
- **`modGrid`'s missing statistics.** Worth recording while it is in view:
  `modGrid`, `polyarc`, `ulamSpiral`, `turtle` and `digitWalk` have no
  `statistics()`, so `ensemble` mode is unavailable on all five
  (`app.ts` gates the control on `Boolean(viz.statistics)`). The four views
  that *do* carry a null model - scatter, differences, histogram,
  autocorrelation - are the four statistical plots, where nobody was going to
  be fooled. Every view that draws a picture, `polyarc` included, has no
  quantitative null model of any kind. That is a bigger gap than this spec
  closes and it is not closed here.

## Open threads this answers

From `docs/seqfan-ncurve-thread.md`, written before any of this:

1. *"George's question is unanswered... Nobody has proposed a way to test it."*
   This is a way to test one part of it.
2. *"Bill iterated no parameters. Every image in the thread is a single point
   in a parameter space nobody has swept."* The resolution axis is a parameter
   nobody has swept either, and unlike the others it can change the answer
   without changing the picture's subject.
