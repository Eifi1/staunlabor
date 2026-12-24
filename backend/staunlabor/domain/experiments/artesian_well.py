"""The well that flows by itself (the page ``wellwater``): a layer of sand between two layers of clay, filled with rain
where it comes to the surface in the hills, and two wells drilled into it.

**The pressure.** Between clay the water cannot get out, so it stands under pressure, and in a tube drilled into the
sand it rises to a height of its own, its head (US Geological Survey, "Artesian Water and Artesian Wells": the
"potentiometric surface"). Water seeping through sand loses head in proportion to its flow (Darcy's law, Wikipedia
"Darcy's law"), so the head falls evenly from the rain's hill, ``h₀(x) = H − i·x`` (:func:`natural_m`). Where it lies
above the ground, the water comes up without a pump.

**The cone.** A well that takes ``Q`` lowers the head around it by ``Q/(2πT)·ln(R/r)`` (:func:`drawdown_m`; Thiem 1906,
as in Wikipedia "Aquifer test" and in Franke and others, US Geological Survey Open-File Report 90-183, 1990). In an
endless layer that has no end and ``R`` must be guessed. Here the hill gives it: at ``x = 0`` the rain holds the head,
and a second, imagined well there, as far behind the line as the real one is before it and giving what that takes,
keeps the lowering at naught along it (the image well, NPTEL "Well Hydraulics", lecture 21). So ``R`` is the distance
to the image, and all a well takes comes in, in the end, over that line.

**Two wells.** The lowerings add up (superposition, Open-File Report 90-183, note 4-5). The reader's well takes what it
is told to; the neighbour's has no pump and an open mouth, so it gives what holds its head at the ground, or nothing
(:func:`_flows`). A well cannot take more than lowers its head to the top of the sand: below it the layer is no longer
full and the formula ends (:func:`limit_l_s`).

**The years.** Water moves through the pores at ``v = K·i/n``, faster than the flow over the whole section since only
the pores carry it (Wikipedia, "Darcy's law"), and needs ``x/v`` from the hill (:func:`years`), without any well.

The land is made up, and every number of it chosen: the hills and the valley, the head at the hill, its fall of 2 m a
kilometre, 20 m of sand, a quarter of it pores, wells of 15 cm radius, the neighbour's at 6.75 km. The three sands'
conductivities lie in the range Wikipedia's "Hydraulic conductivity" gives (after Bear 1972) from well sorted to very
fine sand.

**Left out**: the time until the cone stands still, and the water the layer gives from its own store meanwhile; leaks
through the clay; the layer's tilt; the pipe's and the well screen's own resistance; what the rain can refill (the hill
gives any amount here); that the wells speed up the water on its way.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The head at the rain's hill, m over the page's naught, and its fall, metres a metre.
HILL_HEAD_M = 60.0
SLOPE = 0.002
#: The sand's thickness, m, and the share of it that is pores.
THICKNESS_M = 20.0
POROSITY = 0.25
#: The wells' radius, m, and the neighbour's place, km from the hill.
RADIUS_M = 0.15
NEIGHBOUR_KM = 6.75
#: A year of 365.25 days, s.
YEAR_S = 31_557_600.0

#: The engine's bounds: the reader's well, km from the hill and from the neighbour's; the take, l/s; the sand, m/s.
NEAREST_KM = 0.5
FURTHEST_KM = 9.5
APART_KM = 0.04
MOST_L_S = 60.0
LEAST_K_M_S = 1e-5
MOST_K_M_S = 1e-3


@dataclass(frozen=True)
class Setup:
    """The page's start: a well at the valley's lowest place, its tap a little open, in the middle sand."""

    #: x: the well's distance from the rain's hill.
    place_km: float = 5.0
    #: Q: what is taken from it, by itself or with a pump.
    take_l_s: float = 10.0
    #: K: the sand's hydraulic conductivity.
    sand_m_s: float = 1e-4

    def __post_init__(self) -> None:
        if not NEAREST_KM <= self.place_km <= FURTHEST_KM:
            raise ValueError("the well stands 0.5 to 9.5 km from the hill")
        if not abs(self.place_km - NEIGHBOUR_KM) >= APART_KM:
            raise ValueError("the wells stand at least 40 m apart")
        if not 0 <= self.take_l_s <= MOST_L_S:
            raise ValueError("the well is asked for 0 to 60 litres a second")
        if not LEAST_K_M_S <= self.sand_m_s <= MOST_K_M_S:
            raise ValueError("the sand lets water through at 0.00001 to 0.001 m/s")


def ground_m(x_km: float) -> float:
    """The land's height: hills on both sides of a valley whose floor is at 5 km."""
    return 48 + 18 * math.cos(2 * math.pi * (x_km - 0.5) / 9)


def sand_top_m(x_km: float) -> float:
    """The top of the sand: at the hill's foot on the head there, then down under the valley."""
    return HILL_HEAD_M - 120 * math.sin(math.pi * x_km / 14)


def natural_m(x_km: float) -> float:
    """``h₀ = H − i·x``: the head without any well."""
    return HILL_HEAD_M - SLOPE * x_km * 1000


def drawdown_m(take_m3_s: float, transmissivity_m2_s: float, far_m: float, near_m: float) -> float:
    """``Q/(2πT)·ln(R/r)``: how far a well lowers the head at ``near_m`` from it, with none lowered at ``far_m``."""
    return take_m3_s / (2 * math.pi * transmissivity_m2_s) * math.log(far_m / near_m)


def _per_litre(s: Setup, well_km: float, at_km: float) -> float:
    """How far a litre a second taken at ``well_km`` lowers the head at ``at_km``, m: the well against its image
    behind the hill, and no nearer to the well than its wall."""
    near = max(abs(at_km - well_km) * 1000, RADIUS_M)
    return drawdown_m(0.001, s.sand_m_s * THICKNESS_M, (at_km + well_km) * 1000, near)


@dataclass(frozen=True)
class _Wells:
    """The two wells' numbers: the head over the target, m, and the lowering a litre a second, own and mutual."""

    own: float
    next: float
    mutual: float
    spare: float


def _wells(s: Setup) -> _Wells:
    return _Wells(
        own=_per_litre(s, s.place_km, s.place_km),
        next=_per_litre(s, NEIGHBOUR_KM, NEIGHBOUR_KM),
        mutual=_per_litre(s, s.place_km, NEIGHBOUR_KM),
        spare=natural_m(NEIGHBOUR_KM) - ground_m(NEIGHBOUR_KM),
    )


def _flows(w: _Wells, take: float) -> float:
    """What the neighbour's open well gives by itself while the reader's takes ``take``, l/s: as much as lowers its
    head to its mouth, or nothing once the reader's cone has."""
    return max(0.0, (w.spare - w.mutual * take) / w.next)


def _take_to(s: Setup, w: _Wells, level: float) -> float:
    """What the reader's well gives with its head held at ``level``, l/s: with the neighbour's flowing; if that comes
    out below naught there, without it; and nothing where the head does not reach ``level``."""
    room = natural_m(s.place_km) - level
    both = (room * w.next - w.mutual * w.spare) / (w.own * w.next - w.mutual * w.mutual)
    take = both if w.spare >= w.mutual * both else room / w.own
    return max(0.0, take)


def years(s: Setup) -> float:
    """``x·n/(K·i)``: how long the water is on its way from the hill to the well, without any well."""
    speed = s.sand_m_s * SLOPE / POROSITY
    return s.place_km * 1000 / speed / YEAR_S


@dataclass(frozen=True)
class WellFigures:
    #: The ground at the reader's well, the head there without any well, and now, m.
    ground_m: float
    natural_m: float
    level_m: float
    #: What it gives now, by itself at most, and at most with any pump, l/s.
    given_l_s: float
    free_l_s: float
    limit_l_s: float
    #: Whether what it gives comes up by itself.
    by_itself: bool
    #: The neighbour's: what it gives now and with no other well, l/s; its head now, m; the take that stops it, l/s.
    neighbour_l_s: float
    neighbour_alone_l_s: float
    neighbour_level_m: float
    stops_l_s: float
    #: The water's speed through the pores, m a year, and its way from the hill, years.
    speed_m_year: float
    years: float


def figures(s: Setup) -> WellFigures:
    """The page's numbers for both wells."""
    w = _wells(s)
    ground, natural = ground_m(s.place_km), natural_m(s.place_km)
    free, limit = _take_to(s, w, ground), _take_to(s, w, sand_top_m(s.place_km))
    given = min(s.take_l_s, limit)
    neighbour = _flows(w, given)
    age = years(s)
    return WellFigures(
        ground_m=ground,
        natural_m=natural,
        level_m=natural - w.own * given - w.mutual * neighbour,
        given_l_s=given,
        free_l_s=free,
        limit_l_s=limit,
        by_itself=0 < given <= free,
        neighbour_l_s=neighbour,
        neighbour_alone_l_s=_flows(w, 0.0),
        neighbour_level_m=natural_m(NEIGHBOUR_KM) - w.mutual * given - w.next * neighbour,
        stops_l_s=w.spare / w.mutual,
        speed_m_year=s.place_km * 1000 / age,
        years=age,
    )


def head_m(s: Setup, f: WellFigures, x_km: float) -> float:
    """The head at ``x_km`` along the line through both wells while they give what ``f`` says."""
    own = _per_litre(s, s.place_km, x_km) * f.given_l_s
    return natural_m(x_km) - own - _per_litre(s, NEIGHBOUR_KM, x_km) * f.neighbour_l_s
