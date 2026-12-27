"""The line that never gets straight (the page ``clothesline``): a line between two posts at one height, a weight in its middle.

**The slope carries.** A line can only pull along itself. The weight ``F`` in the middle is held by what the pulls of both
halves have upwards, ``2·T·sin θ = F``, so ``T = F/(2·sin θ)`` (OpenStax, "College Physics 2e", §4.5): the flatter, the
harder, and "an infinite tension would result if it were horizontal". With the span ``L`` and the sag ``s`` a half is
``ℓ/2`` long, ``ℓ = √(L² + 4s²)``, and ``sin θ = 2s/ℓ``; so ``T = F·ℓ/(4s)`` (Conley, "A Practical Analysis of Slackline
Forces", 2006, §2.1, has the same as ``mg/4·√((D/y)² + 4)``).

**The line gives.** Pulled tight between the posts with nothing on it, it has the pull ``T₀``. Sagging, it is longer by
``ℓ/L``, and it stretches in proportion to its pull (Hooke's law): with ``K`` the pull that would double its length,

    T = T₀ + (K + T₀)·(ℓ/L − 1).

The line rests where both pulls are the same (:func:`rest_sag_m`, by halving in on the sag). Dranger ("Design of Horizontal
Life Lines in Personal Fall Arrest Systems", Engineering Journal 53, 2016) reckons a steel cable in the same way, equations
4 to 9; his first example comes out here (``tests/unit/test_experiment_clothesline.py``).

**The line's own weight** lies along it. Half of it is counted as hanging in the middle, the other half as held by the posts:
the sag of a flat line is then right (the moments about a post agree, ``F·L/4 = m·g·L/4 + μ·g·L²/8``). So a bare line sags
too.

**What it leaves out.** That the bare line's shape is a curve (the page draws it so, the length is reckoned with straight
halves); the line's stiffness against bending; that posts give way and knots slip; that plastic goes on stretching for hours;
that lines and posts break; wind, and everything that moves, so somebody bouncing on a slackline too.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

G0 = 9.80665

#: The bounds: the posts' distance, m, the weight hung up, kg, the pull before, N, and what a metre of line weighs, kg.
SPAN_M = (1.0, 50.0)
LOAD_KG = (0.0, 200.0)
TIGHT_N = (0.0, 20_000.0)
OWN_KG_M = (0.001, 1.0)
#: The line's stiffness, N: the pull that would double its length, a hundred times the pull for one per cent.
STIFF_N = (1_000.0, 1_000_000.0)

#: How often the sag is halved in on, from half a span down.
HALVINGS = 60


@dataclass(frozen=True)
class Line:
    #: L, m; m, kg; T₀, N; K, N; μ, kg/m: a wet towel of a kilogram on a plastic line. 200 N stretch it by one per cent, as they
    #: would a solid cord of polypropylene nearly 4 mm thick (1.68 GPa).
    span_m: float = 5.0
    load_kg: float = 1.0
    tight_n: float = 100.0
    stiff_n: float = 20_000.0
    own_kg_m: float = 0.015

    def __post_init__(self) -> None:
        if not SPAN_M[0] <= self.span_m <= SPAN_M[1]:
            raise ValueError("the posts stand 1 to 50 m apart")
        if not LOAD_KG[0] <= self.load_kg <= LOAD_KG[1]:
            raise ValueError("what hangs on the line weighs 0 to 200 kg")
        if not TIGHT_N[0] <= self.tight_n <= TIGHT_N[1]:
            raise ValueError("the line is pulled tight with 0 to 20,000 N")
        if not STIFF_N[0] <= self.stiff_n <= STIFF_N[1]:
            raise ValueError("the line's stiffness is 1000 to 1,000,000 N")
        if not OWN_KG_M[0] <= self.own_kg_m <= OWN_KG_M[1]:
            raise ValueError("a metre of line weighs 1 g to 1 kg")


#: Somebody of 80 kg in the middle of a slackline of 10 m; its webbing is stretched by one per cent by 1000 N (chosen).
SLACKLINE = Line(10.0, 80.0, 3_000.0, 100_000.0, 0.05)


def _weight_n(line: Line) -> float:
    """``F``: what hangs in the middle, N: the load and half the line."""
    return G0 * (line.load_kg + line.own_kg_m * line.span_m / 2)


def longer(span_m: float, sag_m: float) -> float:
    """``ℓ/L − 1``: by what share the line is longer than the way from post to post. Written so that small sags keep their
    digits."""
    slope = (2 * sag_m / span_m) ** 2
    return slope / (math.sqrt(1 + slope) + 1)


def pull_n(weight_n: float, span_m: float, sag_m: float) -> float:
    """``T = F·ℓ/(4s)``: the pull that carries ``weight_n`` in the middle at this sag. There is none without a sag."""
    if not sag_m > 0:
        raise ValueError("a straight line can carry nothing: the sag must be above naught")
    return weight_n * math.hypot(span_m, 2 * sag_m) / (4 * sag_m)


def given_n(span_m: float, tight_n: float, stiff_n: float, sag_m: float) -> float:
    """``T₀ + (K + T₀)·(ℓ/L − 1)``: the pull the line has once it is stretched to this sag."""
    return tight_n + (stiff_n + tight_n) * longer(span_m, sag_m)


def rest_sag_m(weight_n: float, span_m: float, tight_n: float, stiff_n: float) -> float:
    """The sag at which the line pulls just as hard as it must to carry ``weight_n``. ``tight_n`` below naught is a line too
    long for its span."""
    low, high = 0.0, span_m / 2
    if given_n(span_m, tight_n, stiff_n, high) < pull_n(weight_n, span_m, high):
        raise ValueError("so soft a line would sag by more than half its span")
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if given_n(span_m, tight_n, stiff_n, middle) < pull_n(weight_n, span_m, middle):
            low = middle
        else:
            high = middle
    return high


def tight_for_n(line: Line, sag_m: float) -> float:
    """``T₀ = (T − K·(ℓ/L − 1))/(ℓ/L)``: how hard to pull the line beforehand so that it sags by ``sag_m`` under its load."""
    more = longer(line.span_m, sag_m)
    return (pull_n(_weight_n(line), line.span_m, sag_m) - line.stiff_n * more) / (1 + more)


def tightened(line: Line, sag_m: float) -> Line:
    """The same line and load, pulled so that it sags by ``sag_m``."""
    return replace(line, tight_n=tight_for_n(line, sag_m))


@dataclass(frozen=True)
class ClotheslineFigures:
    #: F, what hangs in the middle, N: the load and half the line.
    weight_n: float
    #: s, m, and the slope at the posts, degrees.
    sag_m: float
    angle_deg: float
    #: T, the line's pull, N, and how many times the weight in the middle that is.
    pull_n: float
    times: float
    #: ℓ − L: how much longer the line is than the way from post to post, m.
    longer_m: float
    #: How hard it would have to be pulled beforehand to sag by half as much, N.
    halve_n: float


def figures(line: Line) -> ClotheslineFigures:
    """The page's numbers for one line and what hangs on it."""
    weight = _weight_n(line)
    sag = rest_sag_m(weight, line.span_m, line.tight_n, line.stiff_n)
    pull = pull_n(weight, line.span_m, sag)
    return ClotheslineFigures(
        weight_n=weight,
        sag_m=sag,
        angle_deg=math.degrees(math.atan2(2 * sag, line.span_m)),
        pull_n=pull,
        times=pull / weight,
        longer_m=line.span_m * longer(line.span_m, sag),
        halve_n=tight_for_n(line, sag / 2),
    )
