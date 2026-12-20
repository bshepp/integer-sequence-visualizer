# Ring or helix: when a periodic 3D walk has no slide

**DRAFT, not reviewed.** Written by Claude (Anthropic's AI) on 2026-10-09 at
Brian Sheppard's request, after the first 3D renders of polygonal-number
curves showed the squares and triangular numbers orbiting a fixed axis while
the pentagonal numbers corkscrewed away. Revised by Claude on 2026-12-20; what
changed is listed at the end. Checked numerically (tables below), including
one prediction made before it was computed that held and one that failed. Not
machine-checked. **No mathematician has read it.**

**What is known already, as far as one search can tell.** That a repeated walk
makes a ring or a helix according to the screw of one period is published: it
is Tom Verhoeff's 3D Looping Theorem (2023), and he says the mathematics is
older. The condition on the turn sequence that decides which of the two
happens, and the arithmetic test for polygonal numbers, were not found in what
was read. They are elementary and are probably known to someone. See
[Literature](#literature).

The 3D drawing rule this is about is the walk of `src/viz3d/polyarc3d.ts`,
with any rule that takes the tilt angle from a residue of the term. The
numbers in the tables come from `scripts/ring-or-helix.py`.

## Setup

A **walk** is a sequence of unit-length circular arcs. The walker carries a
right-handed frame (H, L, U): heading, left, up. Step n turns the frame by an
angle y_n about U (the yaw) and q_n about L (the pitch) at a steady rate while
moving forward at unit speed. Turning steadily about a fixed combination of
two of the walker's own axes is turning about one fixed axis, so each step is
an exact circular arc, of length 1, bending by the angle phi_n =
sqrt(y_n^2 + q_n^2) about the axis (y_n U + q_n L)/phi_n. With q_n = 0 the
walk is the flat polyarc curve.

The two angles come from the sequence: y_n is a function of a(n) mod m (the
flat rule, 1 degree per residue unit with an offset of -180 degrees in the
renders) and q_n a function of a(n) mod m2 for a second modulus m2. Both are
then functions of a(n) mod M where M = lcm(m, m2), and the **turn sequence**
t_n = (y_n, q_n) is purely periodic whenever a(n) mod M is. Let p be a period.

Let g be the rigid motion of space that carries the frame at vertex 0 to the
frame at vertex p. Because every step is determined by the turn sequence and
the frame it starts from, g carries vertex n to vertex n + p for every n, so g
maps the whole infinite curve C onto itself, shifted one period along.

**Screws.** Every proper rigid motion of 3-space is a screw (Chasles): a
rotation by some angle theta in [0, pi] about an axis l, composed with a
translation by a distance d along l. When 0 < theta < pi the axis is unique
and, orienting it so the rotation is counter-clockwise, d has a definite
sign. Call the sign of d the **handedness** of the screw (0 when d = 0). A
screw with d = 0 is a rotation: iterating it keeps every point on a circle, so
C stays within a bounded distance of l forever. A screw with d != 0 carries C
off to infinity along l, like a helix. The two cases are what the renders
show as a ring and a corkscrew. When theta = 0 the screw is a translation: the
walk repeats itself shifted, and drifts in a straight line unless the shift is
zero. (This much is Verhoeff's 3D Looping Theorem, for arcs in place of
straight moves; see [Literature](#literature).)

Two facts about handedness, both immediate from the definition:

- (H1) g and g^-1 have the same handedness (g^-1 rotates by -theta and
  translates by -d; reversing the orientation of l makes that +theta and +d
  about the same line).
- (H2) If sigma is an improper isometry (a reflection, or anything with
  determinant -1), sigma g sigma^-1 has the opposite handedness to g.
  Conjugation moves the axis to sigma(l) and keeps the translation distance;
  a reflection reverses the sense of rotation, so the sign of d relative to
  the counter-clockwise orientation flips. If sigma is proper, nothing is
  reversed and sigma g sigma^-1 has the same handedness as g.

## Two lemmas about the walk

**Lemma 1 (mirror).** Reflect the walk in a plane. The result is the walk,
from the reflected frame (re-right-handed), whose turn sequence has one of the
two angles negated: (y_n, -q_n) for a reflection in the plane of H and L, or
(-y_n, q_n) for a reflection in the plane of H and U.

*Proof.* A reflection carries a circular arc to a circular arc of the same
length and bend, and reverses the sense of every rotation. Reflecting in the
plane spanned by H and L fixes H and L and sends U to -U; the reflected
walker's frame is (H, L, H x L) = (H, L, U) again. The step's rotation axis
(y U + q L)/phi reflects to (-y U + q L)/phi, and a rotation by phi about it
becomes a rotation by -phi about its image, which is a rotation by phi about
(y U - q L)/phi: the step with turns (y, -q). The other plane is the same with
the roles of L and U exchanged. Induction on the steps. QED

**Lemma 2 (reversal).** Run the walk backwards. From any vertex, the backward
walk is the walk from the frame (-H, L, -U) at that vertex (the frame turned
half a turn about L, which is proper) whose turn sequence is the forward
sequence read backwards with the pitch negated: step k of the backward walk is
(y_j, -q_j) where step j is the forward step that the backward walker is
retracing.

*Proof.* Retracing an arc keeps its centre of curvature and reverses the
tangent. In the forward walker's frame the arc bends toward the direction
s = w x H, where w is its rotation axis. The backward walker has heading
-H, and with frame (-H, L, -U) it bends toward the same s, so its axis is
w' with w' x (-H) = s = w x H, that is w' = -w = (-y U - q L)/phi =
(y (-U) - q L)/phi: in the backward walker's own frame (-H, L, -U) that is the
axis of the turn (y, -q). The frame after the step is the backward walker's
frame at the previous vertex by the same argument. Induction. QED

## Theorem

**Theorem (ring or helix).** Let t_n = (y_n, q_n), n in Z, be a purely
periodic turn sequence with a reflection symmetry: an integer c with

    t_n = t_{c-n}   for every n.

(c odd means the symmetry is about vertex (c+1)/2; c even means it is about the
midpoint of step c/2.) Let g be the period motion of the walk and theta its
rotation angle. If theta is not 0 and not pi, then the slide of g is zero: g
is a rotation about a fixed axis, and the walk stays within a bounded distance
of that axis for all time.

*Proof.* Place vertex 0 so that the symmetry is centred there: shift the
indexing so that c = -1 (vertex centre) or c = 0 (midpoint centre); the
period motion is unchanged up to conjugation by a proper motion, which
preserves theta and the slide.

Vertex centre (c = -1, so t_{-1-n} = t_n). Write F' for the frame (-H, L, -U)
at vertex 0, which is the frame there turned half a turn about L. By Lemma 2
the reversed curve is the walk from F' with turns (y_{-1-n}, -q_{-1-n}) =
(y_n, -q_n). By Lemma 1 that is the mirror image, in the plane of H and L
through vertex 0, of the walk from F' with turns (y_n, q_n); and the walk from
F' with turns (y_n, q_n) is the forward curve turned half a turn about L. A
half-turn about L followed by the reflection in the plane of H and L sends H
to -H and fixes L and U. So the reversed curve is the image of the forward
curve under sigma, the reflection in the plane through vertex 0 perpendicular
to the heading there. Sigma is its own inverse, so it also carries the
reversed curve to the forward one: sigma(C) = C, sigma is improper, and it
reverses the direction of travel. (Midpoint centre: the same with vertex 0
replaced by the midpoint of step 0, using that a circular arc is symmetric
about its own midpoint.)

Because sigma reverses the direction along C and g shifts C one period
forward, sigma g sigma^-1 shifts C one period backward: sigma g sigma^-1 =
g^-1. By (H1) the right-hand side has the handedness of g; by (H2) the
left-hand side has the opposite handedness. So the handedness of g is 0, that
is d = 0. (Handedness is defined because 0 < theta < pi.) QED

**What the theorem does not say.** When theta = 0 or theta = pi the argument
is silent: a translation has no handedness, and a half-turn screw is its own
mirror image. The ring need not close: it closes only if theta is a rational
multiple of 360 degrees, and for the squares below theta = 133.212... degrees,
which has not been shown to be rational or irrational. And nothing here says a
walk without the symmetry must slide; it says only that one with it cannot.
The next section has a walk with no symmetry and no slide.

## The other sign patterns

*Added 2026-12-20.* The theorem's hypothesis is one of four things the
reflection n -> c - n can do to the two angles. Let s_y and s_q each be +1 or
-1, and suppose

    t_{c-n} = (s_y y_n, s_q q_n)   for every n.

Call (s_y, s_q) the **pattern**. The theorem is the pattern (+,+).

**Proposition 1 (the symmetry of the curve).** Let X be the centre of the
reflection (vertex (c+1)/2, or the midpoint of step c/2) and (H, L, U) the
walker's frame there. Let sigma be the isometry that fixes X and sends

    H to -H,   L to s_y L,   U to s_q U.

Then sigma maps C onto itself and reverses the direction of travel.

| pattern | sigma | kind |
|---|---|---|
| (+,+) | reflection in the plane through X perpendicular to the heading | improper |
| (-,-) | inversion in the point X | improper |
| (+,-) | half-turn about the line through X along L | proper |
| (-,+) | half-turn about the line through X along U | proper |

*Proof.* The theorem's proof with the signs carried along. Vertex centre,
c = -1. By Lemma 2 the reversed curve is the walk from F' = (-H, L, -U) with
turns (y_{-1-n}, -q_{-1-n}) = (s_y y_n, -s_q q_n). By Lemma 1, used once for
each angle whose sign differs from (y_n, q_n), that is the image of the walk
from F' with turns (y_n, q_n) under the map that fixes vertex 0 and H and
sends L to s_y L and U to -s_q U. The walk from F' with turns (y_n, q_n) is
the forward curve turned half a turn about L, which sends H to -H and U to -U.
The two together are sigma. It carries the forward half of C to the backward
half and is its own inverse. Midpoint centre: the same from the midpoint of
step c/2. That step is its own partner, so its yaw is zero if s_y = -1 and its
pitch is zero if s_q = -1, and sigma carries such an arc to itself. QED

As in the theorem, sigma g sigma^-1 = g^-1. What that forces depends on the
kind of sigma.

- **(+,+): ring.** The theorem.
- **(-,-): straight drift.** Proposition 2 below. The handedness argument
  applies, since inversion is improper, and says nothing, because theta is 0.
- **(+,-) and (-,+): no constraint.** Sigma is proper, so sigma g sigma^-1 has
  the handedness of g, and so does g^-1 by (H1). Any slide is consistent with
  the symmetry. In the random trials below the slide was never zero. (When
  the walk does slide, sigma maps the screw axis to itself and does not
  commute with g, so the two-fold line crosses the screw axis at a right
  angle.)

**Proposition 2 (drift).** With the pattern (-,-) the frame returns to itself
after one period. So theta = 0, g is a translation by the vector v from
vertex 0 to vertex p, and vertex n + kp is vertex n shifted by kv. If v = 0
the walk closes after one period; otherwise it drifts in a straight line,
staying within a bounded distance of the line through vertex 0 along v.

*Proof.* In the walker's own coordinates step n turns the frame by a fixed
rotation B_n, the rotation by phi_n about (y_n U + q_n L)/phi_n, and the frame
after steps a, ..., b is the frame before them multiplied on the right by
B_a B_{a+1} ... B_b. Negating both angles reverses the axis and keeps the
angle, so B_{c-n} is the inverse of B_n, and a step that is its own partner
has both angles zero and turns nothing. Over a run of steps placed
symmetrically about the centre the product cancels from the middle outwards
and is the identity. A run of p steps can be so placed unless p and c are both
even; then take the p + 1 steps centred on step c/2, whose two end steps are
their own partners and are straight. The rotation over one period from any
other starting vertex is a conjugate of this one, so it is the identity
too. QED

In the flat case (every pitch zero) this is the familiar fact that a turtle
program whose turns cancel leaves the heading unchanged and repeats as a
translation.

**Which sequences have the pattern (-,-).** Under the flat rule the bend is
180 - r degrees for the residue r = a(n) mod 360. Negating the term negates
the bend, except at r = 0, where the bend is +180 from either side; and it
negates the signed tilt when the second modulus is odd. So a sequence with
a(c-n) = -a(n) (mod M) for every n that never reaches a multiple of 360 has
the pattern. The odd numbers and the odd cubes do, with c = -1, and both
drift. The cubes and a(n) = n satisfy the congruence with c = 0 but pass
through multiples of 360, and those few terms break the pattern: both
corkscrew. No sequence with a mixed pattern was looked for; (+,-) and (-,+)
are tested on random turn sequences only.

**No symmetry does not mean a slide.** For turn sequences in general the
converse of the theorem is false. A walk and its mirror image (every pitch
negated, Lemma 1) have opposite handedness. One can be deformed into the other
through walks with none of the four patterns, and where theta stays away from
0 and pi the signed slide is continuous along the way and changes sign, so
somewhere it is zero. The script finds such a walk by bisection: period 4,
turns (30.5277, 20.1200), (71.6257, -5.5622), (13.9758, 21.0472),
(131.1641, -3.5252) in degrees, theta = 112.062, slide 6e-17. Whether a walk
driven by an integer sequence under these residue rules can do the same is
not known. None in the tables does.

## Polygonal numbers

For the s-gonal numbers P(n) = ((s-2) n^2 - (s-4) n)/2 write a = s - 2. The
turn sequence depends on P(n) mod M, so a centre c exists exactly when
P(c-n) = P(n) (mod M) for all n, that is (expanding)

    a c + 2 - a = 0 (mod M)   and   c (a c + 2 - a) / 2 = 0 (mod M),

with c ranging over the integers. In particular gcd(a, M) must divide a - 2.

- Triangular numbers (a = 1): c = -1 works for every M, since
  T(-1-n) = T(n) identically.
- Squares (a = 2): c = 0 works for every M, since (-n)^2 = n^2.
- Pentagonal numbers (a = 3): a centre exists if and only if 3 does not
  divide M.
- Hexagonal (a = 4): needs 4 c = 2 (mod M), impossible when M is even.

So with the flat rule at m = 360 and any second modulus, only the triangular
numbers and squares have the symmetry among s = 3, 4, 5, 6, and every a with
gcd(a, 360) not dividing a - 2 is excluded.

## Numerical checks

Per-period motion of the walk, computed in double precision by composing the
step rotations (`scripts/ring-or-helix.py`). "Slide" is |t . l| for the translation t
and unit axis l of the period motion. Values around 1e-14 are zero to
rounding after thousands of rotations.

Bend 1 deg x (a(n) mod 360) - 180; tilt (360/7) deg x signed(a(n) mod 7);
M = 2520.

| sequence | period | turn theta | slide | symmetry centre | theorem says |
|---|---|---|---|---|---|
| triangular | 5040 | 105.110 | 9e-14 | c = -1 | ring |
| squares | 1260 | 133.212 | 3e-14 | c = 0 | ring |
| pentagonal | 5040 | 142.707 | 26.45 | none | (silent) |
| hexagonal | 2520 | 98.631 | 15.98 | none | (silent) |
| heptagonal | 5040 | 146.901 | 26.84 | none | (silent) |
| octagonal | 1260 | 166.117 | 14.64 | none | (silent) |
| nonagonal | 5040 | 155.642 | 76.60 | none | (silent) |
| decagonal | 2520 | 152.316 | 15.23 | none | (silent) |

Prediction made before computing: with both moduli odd and not divisible by 3
the pentagonal numbers acquire a centre and should ring. Bend (360/7) deg x
(a(n) mod 7) - 180; tilt (360/11) deg x signed(a(n) mod 11); M = 77.

| sequence | period | turn theta | slide | symmetry centre | theorem says |
|---|---|---|---|---|---|
| squares | 77 | 47.697 | 1e-15 | c = 0 | ring |
| pentagonal | 77 | 139.455 | 3e-15 | c = 26 | ring |
| hexagonal | 77 | 88.101 | 1e-15 | c = 39 (= -38) | ring |

### The sign patterns

*Added 2026-12-20.* Random turn sequences with the pattern imposed about
vertex 0: yaw uniform within 170 degrees of zero, pitch within 80, periods
6, 7, 10 and 16, twenty trials of each, so 80 walks in every row. When
theta = 0 the motion is a translation and the slide is its whole length.
"Mismatch" is the largest distance between a vertex and the image of its
partner under the sigma of Proposition 1, over one period each side of the
centre.

| pattern | turn theta, least to greatest | slide, least to greatest | mismatch | outcome |
|---|---|---|---|---|
| none | 16.4 to 179.1 | 0.0033 to 4.15 | | helix |
| (+,+) | 4.9 to 179.4 | 0 to 5e-15 | 5e-15 | ring |
| (-,-) | 0.000 in all 80 | 0.65 to 10.6 | 8e-15 | drift |
| (+,-) | 13.5 to 179.6 | 0.020 to 6.25 | 8e-15 | helix |
| (-,+) | 2.6 to 179.3 | 0.049 to 9.26 | 7e-15 | helix |

Sequences under the rule of the first table (bend from the residue mod 360,
tilt from the residue mod 7, M = 2520).

| sequence | period | turn theta | slide | pattern | outcome |
|---|---|---|---|---|---|
| odd numbers 2n+1 | 1260 | 0.000 | 19.7 | (-,-), c = -1 | drift |
| odd cubes (2n+1)^3 | 420 | 0.000 | 56.1 | (-,-), c = -1 | drift |
| cubes n^3 | 840 | 155.844 | 1.96 | none | helix |
| a(n) = n | 2520 | 28.609 | 10.9 | none | helix |

**A prediction that failed.** Before these were computed Claude predicted that
the pattern (-,-) would give rings, and so that the odd numbers and the odd
cubes would ring, on the grounds that its sigma is improper and the theorem's
handedness argument goes through. The argument does go through and proves
nothing, because it needs theta to be neither 0 nor pi and the pattern forces
theta = 0. The other predictions made at the same time held: that the two
mixed patterns leave the slide free, and that the cubes and a(n) = n corkscrew
because their multiples of 360 break the pattern.

## Literature

One search, in English, on 2026-12-19, by Claude. The quoted passages were
checked against the text of the papers. Verhoeff's four pages were read; the
nanotube paper was not read in full.

- **The ring-or-helix split is published.** Tom Verhoeff, "The Looping Theorem
  in 2D and 3D Turtle Geometry", Bridges 2023 Conference Proceedings,
  pp. 425-428
  ([PDF](https://archive.bridgesmathart.org/2023/bridges2023-425.pdf)). For a
  repeated 3D turtle program he takes the screw of one repetition, by the
  Mozzi-Chasles theorem, and states that the path "stays within a ball" when
  the screw has no translation and otherwise "stays inside a cylinder along
  the screw axis and wanders off to infinity". That is this draft's Setup, and
  it includes the pure translation that appears here as a drift. It
  generalises the Looping Lemma of Abelson and diSessa's *Turtle Geometry*
  from the plane, and Verhoeff writes that "the mathematical results are not
  new". His turtle moves in straight segments; the screw argument does not
  care.
- **The symmetry criterion was not found there.** That paper gives no
  condition on the program for the translation to vanish. Its one remark on
  mirrors is that "repeating an arbitrary turtle program need not produce a
  mirror symmetric path".
- **Line groups agree.** The symmetry groups of objects that repeat along a
  line by a screw are the line groups of polymer and nanotube physics,
  thirteen families. M. Damnjanović, B. Nikolić and I. Milošević, "Symmetry of
  arbitrary layer rolled-up nanotubes"
  ([arXiv:cond-mat/0609119](https://arxiv.org/abs/cond-mat/0609119)): "Only
  the line groups from the first and fifth family may have irrational Q", and
  the other families "are characterized by Q equal to n or 2n, i.e. these
  groups are achiral". The first family is the screw with rotations about its
  axis; the fifth adds two-fold axes perpendicular to it. Neither contains a
  mirror or any other improper element. That matches the table of Proposition
  1: the two proper patterns are the perpendicular two-fold axes that a helix
  of arbitrary angle may have, and the mirror of (+,+) is something it may
  not. The theorem is not a corollary of that classification as read here: a
  ring has no translation, so its symmetry group is not a line group. The
  underlying algebra is the same and is elementary.
- **Not read.** T. Verhoeff, "3D Turtle Geometry: Artwork, Theory, Program
  Equivalence and Symmetry", Int. J. of Arts and Technology 3 (2/3), 2010,
  pp. 288-319, is behind a paywall and is the likeliest place for a statement
  about symmetric programs. M. van Veenendaal and T. Verhoeff, "Pretty 3D
  Polygons: Exploration and Proofs", Bridges 2021, pp. 111-118, was not
  checked. The literature on the helical parameters of polymer chains, which
  computes the same screw from bond lengths and angles, was not reached.
- **Not found anywhere.** A statement that a reflection-symmetric turn
  sequence gives a ring, the four-pattern table, or the arithmetic condition
  for polygonal numbers. Nothing was found on walks in space driven by an
  integer sequence.

## Remarks

- This is a different statement from the fold-count theorem (A400844,
  `fold-count-proof.md`), which is about the flat drawing and is arithmetic.
  The two conditions do not coincide: the hexagonal numbers close in the plane
  (6 folds at m = 360) but corkscrew in space at M = 2520.
- The symmetry is of the turn sequence, not of the sequence of terms, so the
  theorem applies to any rule in which the two angles are functions of
  residues of a(n): the next-digit rule of Film 1 (where M = m^2) included.
- "Ring" means bounded distance from an axis, not a closed curve. Whether any
  of these rings closes is open.
- Open: whether theta is ever a rational multiple of 360 degrees; whether a
  drift under the pattern (-,-) can be zero, closing the walk in one period;
  whether a walk driven by an integer sequence can have no slide and none of
  the four patterns; a sequence with a mixed pattern; the unread papers above.

## Changes

- **2026-10-09.** First state: setup, lemmas, theorem, polygonal numbers and
  the first two tables.
- **2026-12-20.** From checks run on 2026-12-19.
  - Literature section added. The first state said only that the result "may
    exist in the literature"; the ring-or-helix split in the Setup is now
    attributed to Verhoeff.
  - "The other sign patterns" added, with two tables. Claude had predicted
    that the pattern (-,-) gives a ring. It gives a straight drift.
  - The proof of the theorem, vertex-centre paragraph. The first state named
    the frame (-H, L, U) where (-H, L, -U) was meant, and described sigma as a
    reflection "composed with a second reflection", which would make it
    proper. Sigma is the single reflection in the plane perpendicular to the
    heading. The statement and the rest of the proof are unchanged.
  - The open question "a proof that the slide is nonzero when the symmetry is
    absent" is withdrawn as worded. It is false for turn sequences in general
    and still open for walks driven by integer sequences.
  - (H2) gained its last sentence, on proper isometries.
