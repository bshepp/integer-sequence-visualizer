# Is the pattern in the sequence, or in the resolution?

*Draft. Written overnight on 2026-10-17 and checked on 2026-12-19, when every
table was rerun. The check corrected one row, withdrew one paragraph and one
claim about averaging, and added the first two items under Scope, which limit
what the ratio can be read as saying.*

**Short answer: for a pairwise greyscale grid, resolution is an analytical
variable, not a presentation choice. Every sequence tested moved the measure
1.8x to 7.6x more when the resolution changed than when the sequence was
reshuffled.**

The ratio shows that the measure depends on resolution. It does not by itself
show aliasing, because the measure also depends on scale under an antialiased
render (see Scope). The direct evidence of aliasing is further down: one
stride that deletes a field and another that manufactures a checkerboard.

This is the opposite of the line-shape result (`line-shape-answer.md`), which
found restyling moved its measure by about 0.5% of what shuffling moved it.
Line join is cosmetic. Sampling is not.

## Why it was asked

George Whale posted NGrid to SeqFan on 2026-10-13, under
"Grid visualisation of sequences"
(https://groups.google.com/g/seqfan/c/oLgx3MfC7F0):

> "NGrid represents an integer sequence as a grid / matrix in which each (x, y)
> entry combines two sequence terms, a(x) and a(y), and converts the grid into
> a greyscale image."

Several of those images read as moire. Moire is interference between two
periodic things, and a doubly periodic field sampled onto a pixel lattice is
the textbook way to produce it. If the field is larger than the canvas it has
to be reduced, and that reduction is a second periodic structure nobody chose
deliberately.

**NGrid itself was not tested.** The combining rule is not stated in that
message and the sketch was not read. What is tested is the *class* of image,
under all three plausible rules, which is why the combine-rule table below
matters: the conclusion does not depend on guessing right.

## How it was measured

Two samplers reduce the same field to the same output size:

- **point-sample** every k-th cell, which is what an unfiltered render does
- **box-average** each k x k block, which is what an antialiased one does

They see identical data and emit identical dimensions. Anything that differs
between them is the sampling and nothing else.

The statistic is normalised total variation: mean absolute difference between
orthogonally adjacent cells over the field's own value spread. A field
alternating by its full range every cell scores 1; a constant field scores 0.

Then the usual two arms, the same shape as `lineShape.ts`:

| Arm | Fixed | Varied |
|---|---|---|
| renderer | terms, modulus, rule | resolution k |
| null | resolution (full), modulus, rule | terms (permutation surrogates) |

`ratio = rendererSpread / nullSpread`. Above 1 means resolution moved it more
than chance did.

## Result

50 permutation surrogates per row, seed 1, 96x96 field, rule `sum`,
k in {1,2,3,4,6,8,12}.

Terms: the first 400 for the squares, triangular, pentagonal, primes,
Kolakoski and Fibonacci rows; the app's bundled lists for A019488 (201 terms)
and A039970 (1,000); the OEIS b-file for A000464 (216 terms). The field is
built from the first 96 terms of each.

### modulus 36

| Sequence | full-res TV | renderer spread | null spread | ratio |
| --- | ---: | ---: | ---: | ---: |
| A000290 squares | 0.331 | 0.500 | 0.098 | **5.1** |
| A000217 triangular | 0.362 | 0.202 | 0.068 | **3.0** |
| A000326 pentagonal | 0.347 | 0.187 | 0.076 | **2.5** |
| A000040 primes | 0.250 | 0.232 | 0.061 | **3.8** |
| A000002 Kolakoski | 0.332 | 0.340 | 0.121 | **2.8** |
| A000045 Fibonacci | 0.280 | 0.548 | 0.072 | **7.6** |
| A019488 (Sloane's, Bill's pick) | 0.398 | 0.640 | 0.134 | **4.8** |
| A000464 pie crust | 0.374 | 0.636 | 0.101 | **6.3** |
| A039970 Slinky | 0.182 | 0.277 | 0.082 | **3.4** |

### modulus 360 (NCurve's default)

| Sequence | full-res TV | renderer spread | null spread | ratio |
| --- | ---: | ---: | ---: | ---: |
| A000290 squares | 0.345 | 0.160 | 0.070 | **2.3** |
| A000217 triangular | 0.220 | 0.193 | 0.072 | **2.7** |
| A000326 pentagonal | 0.374 | 0.130 | 0.071 | **1.8** |
| A000040 primes | 0.027 | 0.277 | 0.080 | **3.5** |
| A000045 Fibonacci | 0.344 | 0.401 | 0.062 | **6.4** |
| A019488 (Sloane's) | 0.318 | 0.215 | 0.074 | **2.9** |

A finer modulus quantises less coarsely and the ratios fall, but not one of
them falls below 1.

### It is not an artifact of guessing the rule

Squares mod 36, same field size and sweep:

| combine | full-res TV | renderer spread | null spread | ratio |
| --- | ---: | ---: | ---: | ---: |
| sum | 0.331 | 0.500 | 0.098 | **5.1** |
| product | 0.359 | 0.500 | 0.084 | **6.0** |
| difference | 0.351 | 0.667 | 0.086 | **7.7** |

## The two failures, and they go in opposite directions

Squares mod 36, resolution by resolution:

| k | output | point-sampled | box-averaged | gap |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 96x96 | 0.331 | 0.331 | 0.000 |
| 2 | 48x48 | 0.375 | 0.217 | 0.158 |
| 3 | 32x32 | **0.500** | 0.209 | 0.291 |
| 4 | 24x24 | 0.374 | 0.205 | 0.169 |
| 6 | 16x16 | **0.000** | 0.438 | 0.438 |
| 8 | 12x12 | 0.449 | 0.330 | 0.119 |
| 12 | 8x8 | **0.000** | 0.491 | 0.491 |

**Structure deleted.** At k = 6 and k = 12 the point-sampled field is
identically zero - a blank grey square - while the data it was drawn from has
total variation 0.33. The reason is exact rather than statistical:
(6j)^2 = 36j^2 is congruent to 0 mod 36, so every sixth square has residue 0
and a stride of 6 lands on nothing else. The structure did not fade. The
sampling removed it.

**Structure invented.** At k = 3 the point-sampled field scores 0.500, the
highest of any resolution in the sweep, against 0.209 for the same field
averaged. Every third square alternates 0, 9, 0, 9, so the stride manufactures
a hard checkerboard that is a property of the stride.

**A case that is not aliasing.** The primes at modulus 360 have the lowest
full-resolution TV in either table, **0.027**, and a renderer spread of 0.277,
ten times larger. The first draft of this page called that the clearest case
of invention. It is not. The two samplers agree at every resolution (0.305
point-sampled against 0.283 averaged at k = 12, and closer at every finer
one), so nothing is being aliased. The first 96 primes reduced mod 360 are a
slow ramp with one wrap, a coarser grid takes bigger steps along it, and a
measure of change per cell rises in step with k: 0.027, 0.054, 0.080, 0.105,
0.154, 0.198, 0.305. That is the measure depending on scale. The ratio counts
it as a renderer effect, and it is not interference.

So the same sequence, the same rule and the same modulus, rendered at two
resolutions, gives a blank square and a hard checkerboard. Neither is the
data.

## What this means

For this class of image, **a picture at an unstated resolution supports no
conclusion about the sequence.** That is a strong claim, and it rests on the
exact cases above more than on the ratios: a stride that deletes the field
and a stride that manufactures a checkerboard are not matters of degree.

Two things follow, and both are cheap:

1. **Say the resolution,** the way the app already says the modulus. It is a
   parameter of the result, not of the display.
2. **Box-average rather than point-sample.** An averaged cell is computed
   from every cell in its block, so what it shows is a property of all the
   data and not of one cell in k^2. It is not a perfect filter, and it can
   still flatten a field whose period divides the block: A000464 mod 36
   averages to uniform grey at k = 6 and k = 12. That is a fair report of
   structure finer than the pixel, where the stride's blank square was a
   report of one residue.

This is also the answer to the thread's open question #2 in
`seqfan-ncurve-thread.md`. Bill McEachen volunteered that he had iterated no
parameters. Resolution is a parameter nobody in that thread iterated either,
and unlike the others it can change the answer without appearing to change the
picture's subject.

## Scope, honestly

- **The ratio does not isolate aliasing.** Total variation depends on scale
  under either sampler. Across the same sweep the box-averaged measure moves
  by 0.17 to 0.55, about as much as the point-sampled one (0.13 to 0.64), so
  "resolution moved the measure more than shuffling did" would be just as
  true of an antialiased render. The evidence for aliasing in particular is
  the gap between the two samplers at one resolution. Its largest value is
  0.20 to 0.50 for every row except the Slinky (0.08) and the primes at
  modulus 360 (0.02). The ratio cannot carry that weight until the statistic
  is corrected for scale.
- **A surrogate is not a rearrangement of the same 96 terms.** The null arm
  shuffles the whole list it is given and then takes the first 96, so each
  surrogate is a random draw from 201 to 1,000 terms. Given exactly 96 terms
  the same rows give ratios from 1.4 to 7.0. The sign does not change; the
  individual ratios do.
- **Total variation is a crude statistic.** It answers "did the roughness
  change" and not "is this moire". A 2-D transform could go further and
  attribute a fringe to a specific beat between the residue period and the
  stride, which would turn detection into attribution. That is the better
  experiment and it is not this one.
- **The null arm is pinned at full resolution,** on the grounds that it is the
  one setting involving no sampling choice. A different baseline would give
  different absolute ratios, though the sign of the result is not close.
- **The collapse cases inflate the renderer spread,** because a TV of 0 is one
  end of the range. That is legitimate - a resolution that deletes the field
  is a resolution effect - but the ratios would be smaller without them.
- **Nothing here says these images are not worth looking at.** A resonance
  between a sequence's period and a sampling stride is a real fact about the
  pair, and the figures are often beautiful. The claim is narrower: you cannot
  read it as a fact about the sequence alone.
- **This is a reconstruction, not an audit of NGrid**, and the three-rule table
  is there because the real rule is unknown.

Reproduce with `runGridAliasingExperiment` in
`src/experiments/gridAliasing.ts`, using the settings and term lists given
above the tables. The tests in
`tests/experiments/gridAliasing.test.ts` pin the samplers against
hand-computed 4x4 cases, the normalisation against a checkerboard, and the
k = 6 collapse as a regression.
