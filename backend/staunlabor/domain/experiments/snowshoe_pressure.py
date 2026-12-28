"""Why the hare does not sink in (the page ``snowshoe``): feet on snow, how hard they press and how far they go down.

**The load** is the walker's mass over the area of all its soles, g/cm², as the biologists of the sources give it. A sole ``k`` times as
large leaves ``p = p₁/k``. The animals' loads: coyote 160, wolf 180, caribou 190, (white-tailed) deer 490, moose 650 (table 2.1 of B. K. Sullender's
dissertation, University of Washington 2023, from Telfer and Kelsall 1984 and Murray and Larivière 2002, "general estimates rather than
precise values"); lynx 25.9 (Murray and Boutin 1991, quoted by Renard and others, Canadian Field-Naturalist 122, 2008). The hare's 23 is
**worked out**: the coyotes of Murray and Boutin carried 5.8 to 8.1 times the hares' load, 160 over that is 20 to 28. A person: 17 kPa in
flat shoes, 3.5 kPa on snowshoes (Wikipedia, "Ground pressure"), so snowshoes are here soles 4.9 times as large.

**The snow's strength** (:func:`strength`). L. W. Gold ("The strength of snow in compression", J. Glaciology 2, 1956) pressed plates into
Canada's snow some 2000 times and gives the mean of the logarithms over the density: ``3.55·10⁴·ρ^3.92`` g/cm² from 0.2 to 0.4 g/cm³ and
``6.67·e^(10.24·ρ)`` below 0.15. Between the two he has no formula; here a straight line in the logarithms of both joins them (our own).

**How far one sinks** (:func:`sink_cm`). The snow under the sole is pressed together until it is dense enough to carry:
``p = strength(ρ₁)``. Its mass stays under the sole, so of the depth ``h`` there remains ``h·ρ₀/ρ₁`` and the sole goes down
``h·(1 − ρ₀/ρ₁)``, the sinkage of CRREL's report 97-3 for shallow snow, where ``ρ₁`` is a constant. That ``ρ₁`` follows from Gold's
strength is our own step. Where ``ρ₀`` is at least ``ρ₁`` the walker stays on top.

**How good it is**. Sullender measured from what density on an animal hardly sinks any more (:data:`MEASURED`, with the 95 % range). The
model gives 252 for the coyote (measured 220), 260 for the wolf (270), 263 for the caribou (360), 335 for the deer (300), 360 for the
moose (410): the right order of size, and the caribou clearly wrong.

**What it leaves out**: walking (with half the feet in the air the load is double), the foot's edge, which shears the snow, and that the
pressure spreads and fades downwards, so under a small foot in deep snow only the upper part is pressed; crusts, layers, temperature and
wetness; and the scatter, for single readings of Gold's at one density lie apart by up to a factor of a thousand.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: One g/cm² as a pressure, kPa.
KPA = 0.0980665
#: A person's pressure on the ground in flat shoes, kPa, and how many times larger the soles of snowshoes are (17 kPa over 3.5).
SHOES_KPA = 17.0
SNOWSHOES = 4.9
#: The hare beside every walker, and the walkers: mass over the area of all soles, g/cm².
HARE = 23.0
LOADS = {
    "person": SHOES_KPA / KPA,
    "lynx": 25.9,
    "coyote": 160.0,
    "wolf": 180.0,
    "caribou": 190.0,
    "deer": 490.0,
    "moose": 650.0,
}
#: Two that press harder still, kPa: an elephant and a stiletto heel.
HEAVY_KPA = {"elephant": 240.0, "stiletto": 3250.0}
#: From what density on an animal hardly sinks, measured: the value and its 95 % range, kg/m³.
MEASURED = {
    "coyote": (220.0, 200.0, 230.0),
    "wolf": (270.0, 240.0, 300.0),
    "caribou": (360.0, 280.0, 430.0),
    "deer": (300.0, 240.0, 370.0),
    "moose": (410.0, 380.0, 450.0),
}

#: Gold's two formulas, g/cm² over g/cm³, and the densities where the first ends and the second begins, kg/m³.
FRESH = (6.67, 10.24)
SETTLED = (3.55e4, 3.92)
FRESH_TO = 150.0
SETTLED_FROM = 200.0

DENSITY = (50.0, 400.0)
DEPTH_CM = (10.0, 100.0)
SOLE = (1.0, 6.0)


@dataclass(frozen=True)
class Walk:
    """Who steps on the snow, how many times larger than its own its soles are, the snow's density, kg/m³, and its depth, cm."""

    walker: str = "person"
    sole: float = 1.0
    density: float = 150.0
    depth_cm: float = 60.0

    def __post_init__(self) -> None:
        if self.walker not in LOADS:
            raise ValueError("nobody of that name walks here")
        if not SOLE[0] <= self.sole <= SOLE[1]:
            raise ValueError("the soles are 1 to 6 times as large")
        if not DENSITY[0] <= self.density <= DENSITY[1]:
            raise ValueError("the snow weighs 50 to 400 kg a cubic metre")
        if not DEPTH_CM[0] <= self.depth_cm <= DEPTH_CM[1]:
            raise ValueError("the snow lies 10 to 100 cm deep")


@dataclass(frozen=True)
class SnowshoeFigures:
    #: The load on the snow, g/cm² and kPa, and what this snow carries, g/cm².
    load: float
    kpa: float
    strength: float
    #: The density that carries the load, kg/m³.
    carries: float
    #: How far the walker sinks and how far the hare beside it, cm.
    sink_cm: float
    hare_cm: float
    #: How many times its own soles the walker needs to stay on top of this snow; below 1 it stays there anyway.
    sole_needed: float


def _fresh(density: float) -> float:
    return FRESH[0] * math.exp(FRESH[1] * density / 1000)


def _settled(density: float) -> float:
    return SETTLED[0] * (density / 1000) ** SETTLED[1]


def _bend() -> float:
    """The slope of the line, in logarithms, that joins Gold's two formulas."""
    return math.log(_settled(SETTLED_FROM) / _fresh(FRESH_TO)) / math.log(SETTLED_FROM / FRESH_TO)


def strength(density: float) -> float:
    """What snow of this density, kg/m³, carries before it gives way, g/cm²."""
    if density <= FRESH_TO:
        return _fresh(density)
    if density >= SETTLED_FROM:
        return _settled(density)
    return _fresh(FRESH_TO) * (density / FRESH_TO) ** _bend()


def carries(load: float) -> float:
    """The density, kg/m³, from which snow carries ``load``, g/cm²: :func:`strength` turned round."""
    if load >= _settled(SETTLED_FROM):
        return 1000 * (load / SETTLED[0]) ** (1 / SETTLED[1])
    low = _fresh(FRESH_TO)
    if load >= low:
        return FRESH_TO * (load / low) ** (1 / _bend())
    return max(0.0, 1000 * math.log(load / FRESH[0]) / FRESH[1])


def sink_cm(load: float, density: float, depth_cm: float) -> float:
    """How far a sole with ``load`` goes down into ``depth_cm`` of snow."""
    dense = carries(load)
    return 0.0 if density >= dense else depth_cm * (1 - density / dense)


def figures(walk: Walk) -> SnowshoeFigures:
    load = LOADS[walk.walker] / walk.sole
    carried = strength(walk.density)
    return SnowshoeFigures(
        load=load,
        kpa=KPA * load,
        strength=carried,
        carries=carries(load),
        sink_cm=sink_cm(load, walk.density, walk.depth_cm),
        hare_cm=sink_cm(HARE, walk.density, walk.depth_cm),
        sole_needed=LOADS[walk.walker] / carried,
    )
