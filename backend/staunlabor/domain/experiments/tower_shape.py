"""The tower the wind has drawn (the page ``towershape``): how the wind's bending moment grows down a tall tower, and what
curve its legs must take so that they carry the wind by their lean alone.

**The rule** is Eiffel's, told to the French Society of Civil Engineers on 30 March 1885 and put into an equation by
P. Weidman and I. Pinelis, "Model equations for the Eiffel Tower profile", C. R. Mécanique 332 (2004) 571–584: cut the
tower at any level; where the two legs, drawn on straight upwards, meet on the line of the wind's resultant on everything
above, the diagonals between the legs have nothing to carry.

**The wind** (:func:`loads`). It presses on the face, as wide as the tower, as on a plain wall: ``p`` a square metre.
With ``x`` counted down from the top and ``f`` half the width, the force above a cut is ``F = ∫ p·2f dt`` and its bending
moment ``M = ∫ (x − t)·p·2f dt``; so the resultant acts ``M/F`` above the cut. Eiffel reckoned with two winds: 300 kg on
every square metre, or 200 at the foot growing to 400 at the summit.

**The legs** (:func:`lean_share`). Drawn on, they meet ``f/f'`` above the cut. A pair of diagonals that cross at the cut
pushes at the middle and so has no moment: the legs alone take ``M``, one pressed and one pulled by ``M/2f`` upright.
Because they lean by ``f'``, that brings ``M·f'/f`` sideways, and the diagonals keep the rest, ``F − M·f'/f`` (derived; it
is nought exactly under Eiffel's rule ``M/F = f/f'``).

**The curve.** The rule for every level at once has one solution, ``f = A·e^(γx)`` (Weidman and Pinelis, equation 18),
and the wind's moment is then the same curve, ``M = 2p/γ²·f`` (19). It has no end at the top. The page's own tower is
``f = f₀ + (f₁ − f₀)·(e^(bx/H) − 1)/(e^b − 1)``: straight at ``b = 0``, that exponential at ``b = ln(f₁/f₀)``. The missing
part above the top can be reckoned in as the push of its wind, ``2p·f₀/γ``, acting ``1/γ`` above the top.

**The real tower** is the 29 panels of the paper's Table 1, their heights and inclinations supplied by the company that
runs the tower, straight between their corners, 269.8 m from the lowest corner to the highest.

**What it leaves out.** The tower's weight, which presses all four legs down; the gaps in the lattice (Eiffel took plain
walls for the upper half and round the first gallery, elsewhere the iron's surface counted several times); the
platforms, the arches, the wind's gusts and the swaying; and depth: this is a flat frame of two legs, as in Eiffel's own
sketch.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: Standard gravity, m/s²: Eiffel's kilograms on a square metre are kilograms-force.
G0 = 9.80665
#: Eiffel's two winds, kg on a square metre: the same all over, or growing from the foot to the summit.
EVEN_KG = 300.0
FOOT_KG = 200.0
SUMMIT_KG = 400.0
#: The 29 panels from the top down (Weidman and Pinelis 2004, Table 1): the height below the highest corner and half the
#: width at every corner, m.
DEPTHS_M = (
    *(0.0, 11.280, 17.113, 23.278, 29.795, 36.683, 43.963, 51.658, 59.791, 68.387),
    *(77.473, 87.076, 97.076, 107.076, 117.576, 128.076, 138.676, 149.376, 160.676, 165.576),
    *(175.576, 185.776, 196.776, 207.776, 218.776, 225.776, 236.776, 247.776, 258.776, 269.776),
)
HALVES_M = (
    *(5.000, 5.000, 5.284, 5.585, 5.903, 6.239, 6.594, 6.969, 7.365, 7.784),
    *(8.227, 8.696, 9.245, 9.999, 10.790, 11.786, 12.880, 14.303, 15.806, 16.925),
    *(19.210, 21.583, 24.365, 27.415, 30.919, 33.697, 38.637, 43.578, 48.519, 53.459),
)
#: Every tower here is as high as the panels, m.
HEIGHT_M = DEPTHS_M[-1]
SHAPES = ("own", "eiffel")
WINDS = ("even", "growing")
#: The ends of what the visitor sets: the widths at the top and at the foot, m, the curve, the cut's height, m.
TOP_M = (1.0, 30.0)
BASE_M = (40.0, 160.0)
BOW = (-2.0, 6.0)
LEVEL_M = (0.0, 260.0)
#: The own tower is reckoned in so many stretches.
STRETCHES = 60
#: Gauss's three points on a stretch from −1 to 1, and their weights: exact up to the fifth power.
GAUSS = ((-math.sqrt(0.6), 5 / 9), (0.0, 8 / 9), (math.sqrt(0.6), 5 / 9))


@dataclass(frozen=True)
class Tower:
    """The tower and the wind on it: the visitor's own or the real one; the own one's widths, its curve and whether the
    missing part above the top is reckoned in; which of Eiffel's winds; and how high above the foot it is cut."""

    shape: str = "own"
    top_m: float = 10.0
    base_m: float = 107.0
    bow: float = 0.0
    tip: bool = False
    wind: str = "even"
    level_m: float = 60.0

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError("the tower is one's own or Eiffel's")
        if self.wind not in WINDS:
            raise ValueError("the wind is even or growing")
        if not (math.isfinite(self.top_m) and TOP_M[0] <= self.top_m <= TOP_M[1]):
            raise ValueError("the top is 1 to 30 m wide")
        if not (math.isfinite(self.base_m) and BASE_M[0] <= self.base_m <= BASE_M[1]):
            raise ValueError("the foot is 40 to 160 m wide")
        if not (math.isfinite(self.bow) and BOW[0] <= self.bow <= BOW[1]):
            raise ValueError("the curve is -2 to 6")
        if not (math.isfinite(self.level_m) and LEVEL_M[0] <= self.level_m <= LEVEL_M[1]):
            raise ValueError("the cut is 0 to 260 m above the foot")


@dataclass(frozen=True)
class Level:
    """One level of the tower: its height above the foot, the width there, the wind's moment drawn as a width (as wide as
    the tower at the foot), and the share of the wind the lean of the legs carries."""

    level_m: float
    width_m: float
    turned_m: float
    lean_share: float


@dataclass(frozen=True)
class TowerFigures:
    #: The width at the cut, m; the wind's force above it, N, and its bending moment there, N·m.
    width_m: float
    force_n: float
    moment_nm: float
    #: How far above the cut the wind's resultant acts, and where the legs drawn on meet (None: they are upright), m.
    centre_m: float
    apex_m: float | None
    #: The share of the wind the legs' lean carries, and what is left to the diagonals, N (below nought: pushed back).
    lean_share: float
    trellis_n: float
    #: The upright push in one leg and pull in the other, N.
    leg_n: float
    #: What the diagonals carry, whichever way, against the wind's force, over the whole height.
    mean_share: float
    #: The curve ``b`` that makes the own tower the exponential between its two widths.
    wind_bow: float


def _panel(depth_m: float) -> int:
    """The real tower's panel that ends at ``depth_m`` or holds it, counted from the top."""
    return next((i for i in range(1, len(DEPTHS_M)) if depth_m <= DEPTHS_M[i]), len(DEPTHS_M) - 1)


def half_width(tower: Tower, depth_m: float) -> float:
    """``f``: half the width ``depth_m`` below the top, m."""
    if tower.shape == "eiffel":
        i = _panel(depth_m)
        return HALVES_M[i - 1] + lean(tower, depth_m) * (depth_m - DEPTHS_M[i - 1])
    top, base = tower.top_m / 2, tower.base_m / 2
    at = depth_m / HEIGHT_M
    share = at if tower.bow == 0 else math.expm1(tower.bow * at) / math.expm1(tower.bow)
    return top + (base - top) * share


def lean(tower: Tower, depth_m: float) -> float:
    """``f'``: by how many metres a leg goes outwards on a metre down; at a corner, that of the panel above it."""
    if tower.shape == "eiffel":
        i = _panel(depth_m)
        return (HALVES_M[i] - HALVES_M[i - 1]) / (DEPTHS_M[i] - DEPTHS_M[i - 1])
    straight = (tower.base_m - tower.top_m) / 2 / HEIGHT_M
    if tower.bow == 0:
        return straight
    return straight * tower.bow * math.exp(tower.bow * depth_m / HEIGHT_M) / math.expm1(tower.bow)


def pressure_pa(tower: Tower, depth_m: float) -> float:
    """The wind's push on a square metre ``depth_m`` below the top."""
    if tower.wind == "even":
        return EVEN_KG * G0
    return (SUMMIT_KG + (FOOT_KG - SUMMIT_KG) * depth_m / HEIGHT_M) * G0


def wind_bow(tower: Tower) -> float:
    """``b = ln(f₁/f₀)``: with it the own tower is the exponential between its widths."""
    return math.log(tower.base_m / tower.top_m)


def _tip(tower: Tower) -> tuple[float, float]:
    """The wind's force and moment at the top from the missing part above it, ``2p·f₀/γ`` and that over ``γ``."""
    if tower.shape == "eiffel" or not tower.tip:
        return 0.0, 0.0
    gamma = wind_bow(tower) / HEIGHT_M
    force = pressure_pa(tower, 0.0) * tower.top_m / gamma
    return force, force / gamma


def _nodes(tower: Tower) -> list[float]:
    """The depths the wind is summed up at: the ends and the middle of every panel or stretch."""
    ends = DEPTHS_M if tower.shape == "eiffel" else [HEIGHT_M * k / STRETCHES for k in range(STRETCHES + 1)]
    out = [ends[0]]
    for a, b in pairwise(ends):
        out += [(a + b) / 2, b]
    return out


def loads(tower: Tower, depths_m: list[float]) -> list[tuple[float, float]]:
    """The wind's force, N, and bending moment, N·m, at every one of ``depths_m``, which begin at the top and go down."""
    force, moment = _tip(tower)
    out = [(force, moment)]
    for a, b in pairwise(depths_m):
        moment += force * (b - a)
        for place, weight in GAUSS:
            t = (a + b) / 2 + place * (b - a) / 2
            push = pressure_pa(tower, t) * 2 * half_width(tower, t) * weight * (b - a) / 2
            force += push
            moment += push * (b - t)
        out.append((force, moment))
    return out


def lean_share(tower: Tower, depth_m: float, force_n: float, moment_nm: float) -> float:
    """``(M/F)·(f'/f)``: the share of the wind's force that the lean of the legs carries; nought where no wind acts."""
    if force_n == 0:
        return 0.0
    return moment_nm / force_n * lean(tower, depth_m) / half_width(tower, depth_m)


def profile(tower: Tower) -> list[Level]:
    """The whole tower from the top down, at the ends and the middle of every panel or stretch."""
    depths = _nodes(tower)
    summed = loads(tower, depths)
    foot = 2 * half_width(tower, HEIGHT_M) / summed[-1][1]
    return [
        Level(HEIGHT_M - x, 2 * half_width(tower, x), foot * moment, lean_share(tower, x, force, moment))
        for x, (force, moment) in zip(depths, summed, strict=True)
    ]


def mean_share(tower: Tower) -> float:
    """``∫|F − M·f'/f| dx / ∫F dx``, by the middles of the panels or stretches."""
    depths = _nodes(tower)
    summed = loads(tower, depths)
    left = whole = 0.0
    for i in range(1, len(depths), 2):
        long = depths[i + 1] - depths[i - 1]
        force, moment = summed[i]
        left += long * force * abs(1 - lean_share(tower, depths[i], force, moment))
        whole += long * force
    return left / whole


def figures(tower: Tower) -> TowerFigures:
    """The page's numbers for ``tower``, cut at its level."""
    depth = HEIGHT_M - tower.level_m
    force, moment = loads(tower, [x for x in _nodes(tower) if x < depth] + [depth])[-1]
    width = 2 * half_width(tower, depth)
    slope = lean(tower, depth)
    share = lean_share(tower, depth, force, moment)
    return TowerFigures(
        width_m=width,
        force_n=force,
        moment_nm=moment,
        centre_m=moment / force,
        apex_m=width / 2 / slope if slope > 0 else None,
        lean_share=share,
        trellis_n=force * (1 - share),
        leg_n=moment / width,
        mean_share=mean_share(tower),
        wind_bow=wind_bow(tower),
    )
