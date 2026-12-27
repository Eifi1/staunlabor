"""A still picture that seems to turn (the page ``driftillusion``): rows of small motion detectors look at a ring of four
greys in a lopsided order, black, a first grey, white, a second grey.

The model is the first step of M. Bach and L. Atala-Gérard, "The Rotating Snakes Illusion Is a Straightforward Consequence
of Nonlinearity in Arrays of Standard Motion Detectors", i-Perception 11(5) (2020), 10.1177/2041669520958025: the pattern
appears out of an even grey ``g_p``. A correlation detector (Hassenstein and Reichardt) spans two neighbours and multiplies
what one saw before with what the other sees now, less the reverse; with the same grey before everywhere that is ``g_p`` times
the difference of the two. **The sign is the authors' convention**, not a result: their equation (1) is the right input before
times the left one now, less the reverse, "a dark structure on light background yields a positive output when moving to the
right", so ``g_p·(left − right)``. A detector taken literally, left before times right now as in ``apparent_motion``, gives the
opposite sign for everything here. That the two measured regions run opposite ways holds either way; which way each one runs
hangs on that convention. Each output passes a curve ``f``, odd, from −1..1 onto −1..1, and only then are the four of one cycle
added. Positive counts as a movement in the order black, first grey, white, second grey.

With ``f`` straight the sum is naught whatever the greys. With ``g_p`` a half it folds up (this site's step) to
``S(g2) − S(g1)``, ``S(g) = f(g/2) + f((1 − g)/2)``: naught for equal greys and for greys that add up to white.

**Chosen here:** black 0, white 1, the grey before a half; ``f`` an arc tangent, ``atan(k·x)/atan(k)``, one of the curves the
paper names, and its inverse as the accelerating one; ``k`` = 3 at the start, which nobody measured.

**Measured** (L. Atala-Gérard and M. Bach, i-Perception 8(1), 2017, 10.1177/2041669517691779): 19 observers turned a disc back
until it stood still for them; about 1 degree a second, strongest near 20 and 60 per cent, clear for a first grey of 0 to 25
and a second of 20 to 75, and weakly the other way near 70 and 95.

**Left out:** the paper's second step, a pattern shifted by the eye's jump (its reckoning is not printed in full), colour,
the eye's periphery, how fast the turning seems, and every other explanation of the illusion.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The even grey before the pattern appears, of white's light; black is 0, white 1.
BEFORE = 0.5
#: The bounds of the curve's steepness.
STEEPNESS = (0.5, 20.0)
#: Below this a sum is naught: rounding only.
NAUGHT = 1e-12

#: Measured, 2017: how fast the disc was turned back, degrees a second.
MEASURED_DEG_S = 1.0
#: Where the illusion was marked and where it was strongest (first and second grey, per cent), and the weaker opposite one.
MARKED_FIRST = (0.0, 25.0)
MARKED_SECOND = (20.0, 75.0)
STRONGEST = (20.0, 60.0)
OPPOSITE = (70.0, 95.0)

CURVES = ("saturating", "straight", "accelerating")


@dataclass(frozen=True)
class Pattern:
    """The two greys, per cent of white's light, the detectors' curve and how steep it is."""

    first_percent: float = 20.0
    second_percent: float = 60.0
    curve: str = "saturating"
    steepness: float = 3.0

    def __post_init__(self) -> None:
        for grey in (self.first_percent, self.second_percent):
            if not 0 <= grey <= 100:
                raise ValueError("a grey is 0 to 100 per cent of white")
        if self.curve not in CURVES:
            raise ValueError("the curve is saturating, straight or accelerating")
        if not STEEPNESS[0] <= self.steepness <= STEEPNESS[1]:
            raise ValueError("the steepness is 0.5 to 20")


@dataclass(frozen=True)
class DriftFigures:
    """The four detectors of one cycle, black to first grey onwards, before and after the curve; what pulls each way; the sum."""

    raw: tuple[float, float, float, float]
    bent: tuple[float, float, float, float]
    along: float
    against: float
    net: float
    #: The sum over the most this curve can give, at black and half grey; none for a straight one.
    share: float | None
    #: 1 in the order black, first grey, white, second grey; −1 against it; 0 for none.
    direction: int


def _bend(x: float, curve: str, k: float) -> float:
    if curve == "straight":
        return x
    if curve == "saturating":
        return math.atan(k * x) / math.atan(k)
    return math.tan(x * math.atan(k)) / k


def _outputs(first: float, second: float) -> tuple[float, float, float, float]:
    """The four detectors as the pattern appears: ``g_p`` times left less right."""
    return (BEFORE * (0 - first), BEFORE * (first - 1), BEFORE * (1 - second), BEFORE * second)


def figures(p: Pattern) -> DriftFigures:
    raw = _outputs(p.first_percent / 100, p.second_percent / 100)
    a, b, c, d = (_bend(x, p.curve, p.steepness) for x in raw)
    along, against = c + d, -a - b
    net = along - against
    if abs(net) < NAUGHT:
        net = 0.0
    # Black and half grey: the most of any pair, since S is least at black and greatest at half.
    most = abs(2 * _bend(BEFORE / 2, p.curve, p.steepness) - _bend(BEFORE, p.curve, p.steepness))
    return DriftFigures(
        raw=raw,
        bent=(a, b, c, d),
        along=along,
        against=against,
        net=net,
        share=None if p.curve == "straight" else net / most,
        direction=(net > 0) - (net < 0),
    )
