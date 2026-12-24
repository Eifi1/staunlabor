"""Chain line or parabola: a rope between two towers at one height, with a level road hung on it.

**The load decides the curve.** Every bit of the rope pulls on its neighbours along itself, and what pulls sideways is
the same everywhere, ``H``; so the slope at a place is the weight hanging between there and the lowest point, over ``H``
(Wikipedia's "Catenary", §Model of chains and arches and §Suspension bridge curve). A bare rope's weight lies evenly
along the rope, and it hangs in the chain line ``y = a·(cosh(x/a) − 1)``, ``a = H/q``. A road's weight lies evenly along
the level, and a weightless rope that carries one hangs in the parabola ``y = q·x²/(2H)``.

**Both at once.** ``q`` is the weight a metre of rope and road have together at the lowest point, and ``λ`` the road's
share of it. The slope then grows as

    dy'/dx = (q/H)·((1 − λ)·√(1 + y'²) + λ),

since a metre of level carries ``√(1 + y'²)`` metres of rope. This line is derived from the source's balance of forces;
"If the cable is heavy then the resulting curve is between a catenary and a parabola" is all the source says of it (Ira
Freeman's paper of 1925, which it names, was not read: the publisher's page answered 403).

**Solved** with ``y' = sinh u``: the reach, the height and the rope's length from the lowest point are integrals over
``u`` of smooth functions (:func:`_sums`, Simpson's rule), and ``u`` at the tower is halved in on until the height over
the reach is the sag over half the span. No step in time: the rope is at rest.

**The Golden Gate Bridge** (:data:`GOLDEN_GATE`), from table 3.2 of the statics chapter the bridge district publishes
(Sheppard and Tongue): main span 1280 m, sag 144 m, 330 kN a metre of roadway, 48.7 kN a metre of cable. The roadway
hangs on two cables. The 48.7 kN are taken for one of them: the district's own 22 200 t for both cables with their
suspenders, over 2332 m, are 46.7 kN a metre each. (The chapter's "more than seven times" sets the whole roadway with its
vehicles against one cable.)

**What it leaves out.** The rope's stretch and its stiffness; the hangers' own weight, and that they stand at intervals;
the road's stiffness, which on a real bridge spreads a lorry's weight; wind; towers of unequal height. The sag is what is
set, so a rope is let out or taken in as the road is hung on it: a chain that keeps its length sinks deeper.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The bounds: the span, m, the sag as a share of it, the load at the lowest point, kN/m.
SPAN_M = (1.0, 2000.0)
SAG = (0.01, 1.5)
LOAD_KN_M = (0.01, 500.0)

#: Simpson's rule: how many strips, even. At the deepest sag it is good to eight digits.
STRIPS = 120
#: How often the slope at the tower is halved in on, and from what: sinh 5 is a slope of 74.
HALVINGS = 60
STEEPEST = 5.0
#: How many pieces half the rope is drawn in.
PIECES = 60


@dataclass(frozen=True)
class Setup:
    #: The towers' distance, m, and the sag as a share of it: a chain of 2 m hung 1.6 m deep.
    span_m: float = 2.0
    sag: float = 0.8
    #: λ: the road's share of the weight at the lowest point, 0 a bare rope, 1 a weightless one.
    road: float = 0.0
    #: q: what a metre of rope and road weigh there together, kN; 0.01 kN is about a kilogram.
    load_kn_m: float = 0.01

    def __post_init__(self) -> None:
        if not SPAN_M[0] <= self.span_m <= SPAN_M[1]:
            raise ValueError("the towers stand 1 to 2000 m apart")
        if not SAG[0] <= self.sag <= SAG[1]:
            raise ValueError("the rope sags by 1 to 150 % of the span")
        if not 0 <= self.road <= 1:
            raise ValueError("the road is 0 to 100 % of the weight")
        if not LOAD_KN_M[0] <= self.load_kn_m <= LOAD_KN_M[1]:
            raise ValueError("rope and road weigh 0.01 to 500 kN a metre")


#: The cable of the Golden Gate Bridge's main span: 165 kN of road and 48.7 kN of cable a metre.
GOLDEN_GATE = Setup(1280.0, 144.0 / 1280.0, 165.0 / 213.7, 213.7)


def _sums(road: float, u: float) -> tuple[float, float, float]:
    """From the lowest point to where the slope is ``sinh u``, in units of ``a = H/q``: the reach
    ``∫cosh u/((1 − λ)·cosh u + λ) du``, the height and the rope's length (the same with ``sinh u`` and ``cosh u``
    under the integral)."""
    step = u / STRIPS
    reach = height = length = 0.0
    for k in range(STRIPS + 1):
        c = math.cosh(k * step)
        part = (1 if k in (0, STRIPS) else 4 if k % 2 else 2) * c / ((1 - road) * c + road)
        reach += part
        height += part * math.sinh(k * step)
        length += part * c
    return reach * step / 3, height * step / 3, length * step / 3


def _steepness(road: float, sag: float) -> float:
    """``u`` at the tower: where the height over the reach is the sag over half the span."""
    low, high = 0.0, STEEPEST
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        reach, height, _length = _sums(road, middle)
        if height < 2 * sag * reach:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def curve(s: Setup) -> list[tuple[float, float]]:
    """Half the rope, from the lowest point to a tower: how far out and how high above it, m."""
    end = _steepness(s.road, s.sag)
    scale = s.span_m / 2 / _sums(s.road, end)[0]
    points = [_sums(s.road, end * k / PIECES) for k in range(PIECES + 1)]
    return [(scale * reach, scale * height) for reach, height, _length in points]


def parabola_m(s: Setup, x_m: float) -> float:
    """``y = f·(2x/L)²``: the parabola of the same span and sag, ``x_m`` from the middle."""
    return s.sag * s.span_m * (2 * x_m / s.span_m) ** 2


def _halfway(road: float, sag: float) -> float:
    """How high the rope hangs halfway from the middle to a tower, as a share of the sag; the parabola: a quarter."""
    end = _steepness(road, sag)
    reach, height, _length = _sums(road, end)
    low, high = 0.0, end
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _sums(road, middle)[0] < reach / 2:
            low = middle
        else:
            high = middle
    return _sums(road, low)[1] / height


@dataclass(frozen=True)
class SuspensionFigures:
    #: The sag and the rope's length between the towers, m.
    sag_m: float
    length_m: float
    #: H, the pull in the middle, and T, the pull at a tower, kN; all that hangs there, kN.
    middle_kn: float
    tower_kn: float
    weight_kn: float
    #: How many times all that weight the rope is pulled with at a tower.
    times: float
    #: The rope's height halfway to a tower, as a share of the sag: now, and for a bare chain.
    halfway: float
    halfway_chain: float
    #: How far the rope hangs under the parabola at most, m, and a bare chain.
    gap_m: float
    gap_chain_m: float


def gap_m(s: Setup) -> float:
    """How far the rope hangs under the parabola of its span and sag at most, at the points it is drawn through, m."""
    return max(parabola_m(s, x) - y for x, y in curve(s))


def figures(s: Setup) -> SuspensionFigures:
    """The page's numbers for one rope and its road."""
    end = _steepness(s.road, s.sag)
    reach, _height, length = _sums(s.road, end)
    a = s.span_m / 2 / reach
    middle = s.load_kn_m * a
    tower = middle * math.cosh(end)
    weight = 2 * middle * math.sinh(end)
    return SuspensionFigures(
        sag_m=s.sag * s.span_m,
        length_m=2 * a * length,
        middle_kn=middle,
        tower_kn=tower,
        weight_kn=weight,
        times=tower / weight,
        halfway=_halfway(s.road, s.sag),
        halfway_chain=_halfway(0.0, s.sag),
        gap_m=gap_m(s),
        gap_chain_m=gap_m(Setup(s.span_m, s.sag, 0.0, s.load_kn_m)),
    )
