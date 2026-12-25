"""Why geese fly in a wedge (the page ``vformation``): the air beside a wing's tip rises, and the next goose flies there.

**What it models.** A wing carries by pushing air down. Behind it the pushed air sinks over the whole span, and beside the
tips air comes round and rises. A goose that flies in the rising air has its lift tilted forwards a little, which takes away
part of its *induced drag*, the drag it pays for being carried. The page asks how large that part is for every goose of a
wedge, over the gap between the wing tips and the distance behind.

**The wing.** A lifting line (English Wikipedia, "Lifting-line theory") whose lift is spread as half an ellipse, so the air at
the wing itself sinks evenly, by the *own downwash* ``w₀``; all air speeds here are shares of it, and lengths are counted in
half spans. Its wake stays a flat sheet. Far behind the wing the sheet's air sinks by ``2w₀`` over the span and rises beside
it by ``2w₀·(u/√(u² − 1) − 1)``, ``u`` the way from the middle. Nearer, and ahead, the vortex bound to the wing counts too:
:func:`_near`. The kernel ``(1 + √(x² + u²)/x)/(4πu)`` is the one of Blake and Multhopp's appendix, added up over the sheet.

**The saving** (:func:`saving`). The second goose carries half an ellipse as well; the air's rise, weighted by its lift and
divided by ``w₀``, is the share of its induced drag it is spared (Blake and Multhopp's ``−σ_jk``). Below naught it pays more.
What the geese spare together does not hang on how far behind one another they fly (Munk's stagger theorem); that decides
only who gets it.

**Sources.** W. Blake, D. Multhopp, "Design, Performance and Modeling Considerations for Close Formation Flight",
AIAA-98-4343 (1998), read in full: the matrix of a formation, the horseshoe vortex as the other limiting case, the theorem.
F. R. Hainsworth (J. Exp. Biol. 128, 1987) and C. Cutts, J. Speakman (J. Exp. Biol. 189, 1994), their abstracts: what gaps geese
keep and what a model makes of them. The median gap of 19.8 cm: Trenchard and Perc's review (arXiv:1606.08969).

**What it leaves out.** The beating of the wings, so the timing the ibises keep; the wake's rolling up into two vortices, which
would put the best place at a good fifth of overlap (Blake and Multhopp: 22 %); a goose flying higher or lower than the one ahead; the drag of
friction, which no neighbour takes away; the turning moment on a wing that lies half in rising air; wind.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The page's wedge: seven geese, the gap near the median Hainsworth measured on Canada geese; the distance behind is
#: assumed, the span lies within the Canada goose's 127 to 185 cm (English Wikipedia).
GEESE = 7
GAP_M = 0.2
BEHIND_M = 2.0
SPAN_M = 1.5
#: The page's bounds.
MOST_GEESE = 9
MOST_GAP_M = 1.5
LEAST_BEHIND_M = 0.5
MOST_BEHIND_M = 6.0
LEAST_SPAN_M = 1.25
MOST_SPAN_M = 1.85
#: How far the wings may overlap, in spans: two geese up to one exactly behind the other; a wedge less, or its two arms
#: would run into each other.
TWO_OVERLAP = 1.0
WEDGE_OVERLAP = 0.3

#: Pieces of the sums over a wing: for the far wake and for the part near the wing.
FAR_PIECES = 128
NEAR_PIECES = 32
#: The rise of the air is endless at the very tip of the flat sheet: nearer than this, in half spans, it is taken as there.
TIP = 0.01
#: The same for places level with a wing: nearer than this ahead or behind, the air is taken as at this distance.
CLOSE = 0.3
#: Where the best gap is looked for, in spans, and how often the search narrows it.
BEST_FROM = -0.3
BEST_TO = 0.0
NARROWINGS = 40
GOLDEN = (math.sqrt(5) - 1) / 2


@dataclass(frozen=True)
class Flock:
    """A wedge: how many geese, the gap between neighbours' wing tips across the flight (below naught they overlap), how far
    each flies behind the one before it, and the span of all."""

    geese: int = GEESE
    gap_m: float = GAP_M
    behind_m: float = BEHIND_M
    span_m: float = SPAN_M

    def __post_init__(self) -> None:
        if isinstance(self.geese, bool) or not isinstance(self.geese, int) or not 2 <= self.geese <= MOST_GEESE:
            raise ValueError(f"the wedge has 2 to {MOST_GEESE} geese")
        if not LEAST_SPAN_M <= self.span_m <= MOST_SPAN_M:
            raise ValueError(f"a goose spans {LEAST_SPAN_M:g} to {MOST_SPAN_M:g} m")
        if not LEAST_BEHIND_M <= self.behind_m <= MOST_BEHIND_M:
            raise ValueError(f"the next goose flies {LEAST_BEHIND_M:g} to {MOST_BEHIND_M:g} m behind")
        if not least_gap_m(self.geese, self.span_m) <= self.gap_m <= MOST_GAP_M:
            raise ValueError("the wing tips are too far over each other, or too far apart")


def least_gap_m(geese: int, span_m: float) -> float:
    """The least gap: two geese may fly one exactly behind the other, the arms of a wedge must not meet."""
    return -(TWO_OVERLAP if geese == 2 else WEDGE_OVERLAP) * span_m


def _far(d: float) -> float:
    """The share spared far behind a goose whose middle is ``d`` half spans to the side: ``(4/π)·∫√(1 − t²)·u/√(u² − 1) dt − 2``
    with ``u = t + d``, over the part of the wing outside the sheet; ``t`` runs as a sine, which takes the roots away."""
    if d == 0:
        return -2.0
    inner = max(-1.0, 1 - d)
    middle, half = (1 + inner) / 2, (1 - inner) / 2
    total = 0.0
    for k in range(FAR_PIECES):
        angle = math.pi * ((k + 0.5) / FAR_PIECES - 0.5)
        s = math.sin(angle)
        t = middle + half * s
        u = t + d
        if d < 2:
            total += math.sqrt((1 + t) / (u + 1)) * u * half * (1 - s)
        else:
            total += math.cos(angle) ** 2 * u / math.sqrt((u - 1) * (u + 1))
    return 4 * total / FAR_PIECES - 2


def _near(x: float, u: float) -> float:
    """What the nearness of the wing adds to the air ``x`` half spans behind it: the mean over the sheet of
    ``cos θ·v/(x·(√(x² + v²) + x))``, ``v = u − cos θ``. Naught far behind."""
    total = 0.0
    for k in range(NEAR_PIECES):
        c = math.cos(math.pi * (k + 0.5) / NEAR_PIECES)
        v = u - c
        total += c * v / (x * (math.sqrt(x * x + v * v) + x))
    return total / NEAR_PIECES


def air(behind_m: float, side_m: float, span_m: float) -> float:
    """How fast the air rises (below naught: sinks) at a place behind and beside a goose, in shares of the downwash at its own
    wing; a place ahead of it has ``behind_m`` below naught."""
    x, u = 2 * behind_m / span_m, abs(2 * side_m / span_m)
    out = max(u, 1 + TIP)
    far = -2.0 if u < 1 else 2 * (out / math.sqrt(out * out - 1) - 1)
    if x == 0:
        return far / 2
    near = _near(max(abs(x), CLOSE), u)
    return far + near if x > 0 else -near


def saving(behind_m: float, side_m: float, span_m: float) -> float:
    """The share of its induced drag a goose is spared by one goose ``behind_m`` ahead of it and ``side_m`` to the side; with
    ``behind_m`` below naught, by one that follows."""
    x, d = 2 * behind_m / span_m, abs(2 * side_m / span_m)
    if x == 0:
        return _far(d) / 2
    near = 0.0
    for k in range(NEAR_PIECES):
        t = math.cos(math.pi * (k + 0.5) / NEAR_PIECES)
        near += 2 * (1 - t * t) * _near(abs(x), t + d) / NEAR_PIECES
    return _far(d) + near if x > 0 else -near


def places(f: Flock) -> tuple[tuple[int, int], ...]:
    """Every goose's row behind the first and its place to the side, in steps: the second to the right, the third to the left."""
    return tuple(((k + 1) // 2, (k + 1) // 2 * (1 if k % 2 else -1)) for k in range(f.geese))


def savings(f: Flock) -> tuple[float, ...]:
    """What each goose is spared by all the others together, the first goose first."""
    step = f.span_m + f.gap_m
    at = places(f)
    known: dict[tuple[int, int], float] = {}
    out = []
    for row, side in at:
        total = 0.0
        for other_row, other_side in at:
            key = (row - other_row, abs(side - other_side))
            if key == (0, 0):
                continue
            if key not in known:
                known[key] = saving(key[0] * f.behind_m, key[1] * step, f.span_m)
            total += known[key]
        out.append(total)
    return tuple(out)


def best_gap_m(behind_m: float, span_m: float) -> float:
    """The gap at which the second of two geese is spared the most, by golden sections."""

    def spared(gap: float) -> float:
        return saving(behind_m, (1 + gap) * span_m, span_m)

    low, high = BEST_FROM, BEST_TO
    for _ in range(NARROWINGS):
        a, b = high - GOLDEN * (high - low), low + GOLDEN * (high - low)
        if spared(a) < spared(b):
            low = a
        else:
            high = b
    return (low + high) / 2 * span_m


@dataclass(frozen=True)
class FormationFigures:
    #: What each goose is spared, the first goose first; their mean; the most and the least among them.
    savings: tuple[float, ...]
    mean: float
    most: float
    least: float
    #: The row of the goose that is spared the least: naught is the one in front.
    hardest_row: int
    #: Two geese alone, at the same gap and distance: the one in front and the one behind.
    front: float
    rear: float
    #: Where the second of two geese is spared the most, and how much there; and how much exactly behind the first.
    best_gap_m: float
    best: float
    straight_behind: float
    #: The air at the middle of the second goose, in shares of a goose's own downwash, from the first goose alone.
    air_second: float


def figures(f: Flock) -> FormationFigures:
    """The page's numbers for one wedge."""
    each = savings(f)
    side = f.span_m + f.gap_m
    best = best_gap_m(f.behind_m, f.span_m)
    least = min(each)
    return FormationFigures(
        savings=each,
        mean=sum(each) / len(each),
        most=max(each),
        least=least,
        hardest_row=places(f)[each.index(least)][0],
        front=saving(-f.behind_m, side, f.span_m),
        rear=saving(f.behind_m, side, f.span_m),
        best_gap_m=best,
        best=saving(f.behind_m, f.span_m + best, f.span_m),
        straight_behind=saving(f.behind_m, 0.0, f.span_m),
        air_second=air(f.behind_m, side, f.span_m),
    )
