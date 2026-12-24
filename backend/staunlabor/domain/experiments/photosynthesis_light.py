"""How much light a leaf needs (the page ``leaf``): what a leaf makes by day against what it
burns by day and by night.

The exhibit is one leaf at a window, one that grew in full sun or one that grew in the shade.
Light lets it build sugar out of carbon dioxide and water; its cells burn sugar all the time, in
the dark too. The leaf earns its keep only if a day's making outweighs a day's burning.

**The curve** (:func:`gross`). How fast a leaf takes up carbon dioxide bends with the light:
straight at first, each photon worth the same, then flat. The non-rectangular hyperbola
``P = (φI + P∞ − √((φI + P∞)² − 4θφI·P∞))/(2θ)`` is the usual fit (Sugano and others 2024, eq. 2;
Durand and others 2022, eq. 3), less the respiration ``R``.

**The two leaves** (:data:`LEAVES`) are tobacco, one cultivar, raised in Kunming in 95 % and in
28 % of the sunlight (Huang, Zhang and Hu 2014, table 1): the slope in weak light ``φ``, the light at
which the leaf just breaks even, and the net rate it tends to. The paper does not print ``R`` or
the bend ``θ``. ``R`` follows: the curve passes naught at the measured break-even light
(:func:`breath`, a quadratic). ``θ`` is chosen here, 0.6 and 0.8, so that the curve gives the rates
the paper reports at 2000 µmol/(m²·s), 21.8 and 13.1. The light at which 95 % of that is reached
was not used, and is a check.

**The day** (:func:`figures`). For ``h`` hours the light is steady, the rest is dark, and the leaf
burns ``R`` round the clock: ``S = h·P − 24·R``. Each mole of carbon dioxide makes 30 g of sugar,
a sixth of a mole of glucose. The light that makes ``S`` naught is the curve turned round
(:func:`light_for`); on a short day there is none, since the leaf cannot work faster than ``P∞``.

**The colours** (:data:`COLOURS`, :func:`extra`) are another plant, lettuce under red, green and
blue diodes (Liu and van Iersel 2021), fitted there with ``P = P∞·(1 − e^(−φI/P∞))``: what a few more
photons bring, in weak light and in strong.

**What it leaves out.** The rest of the plant: stem and roots burn sugar too and make none, so a
plant needs more light than its leaf does. A real day, whose light swells and fades. The
temperature, dry air and thirst, at which a leaf shuts its pores; damage by too much light; that
respiration is not quite the same by day and by night; that a leaf adapts within days or weeks.
House plants from the forest floor live on far less than a tobacco leaf (:mod:`the checks
<staunlabor.domain.checks.leaf>`).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Daylight (a black body of 5800 K): 265 lm a watt of 400 to 700 nm and 4.56 µmol a joule, so µmol/(m²·s) a lux.
UMOL_PER_LUX = 4.56 / 265
#: Sugar from a mole of carbon dioxide, g: a sixth of a mole of glucose.
SUGAR_G_MOL = 180.156 / 6
DAY_H = 24.0
HOUR_S = 3600.0
#: The most light the model speaks of, µmol/(m²·s): what the leaves were measured up to.
MOST_LIGHT = 2000.0
#: Halvings of a light's bracket: to the last bits.
HALVINGS = 60

Kind = Literal["sun", "shade"]
Colour = Literal["red", "green", "blue"]


@dataclass(frozen=True)
class Leaf:
    #: φ: carbon dioxide taken up a photon in weak light.
    slope: float
    #: The net rate it tends to in strong light, µmol/(m²·s).
    plateau: float
    #: The light at which it takes up as much as it gives off, µmol/(m²·s).
    even: float
    #: θ: how sharp the curve bends.
    bend: float


LEAVES: dict[Kind, Leaf] = {
    "sun": Leaf(slope=0.0685, plateau=23.8, even=32.0, bend=0.6),
    "shade": Leaf(slope=0.046, plateau=13.6, even=20.0, bend=0.8),
}

#: Lettuce under diodes: φ, the most it takes up in all, µmol/(m²·s), and the share of the light the leaf absorbs.
COLOURS: dict[Colour, tuple[float, float, float]] = {
    "red": (0.0743, 18.9, 0.916),
    "green": (0.0608, 20.0, 0.811),
    "blue": (0.0584, 17.0, 0.932),
}


@dataclass(frozen=True)
class Setup:
    #: Where the leaf grew.
    kind: Kind = "sun"
    #: I: the photons that reach the leaf, µmol/(m²·s).
    light_umol: float = 50.0
    #: h: how long, hours a day.
    hours: float = 12.0

    def __post_init__(self) -> None:
        if self.kind not in LEAVES:
            raise ValueError("the leaf grew in the sun or in the shade")
        if not (math.isfinite(self.light_umol) and 0 <= self.light_umol <= MOST_LIGHT):
            raise ValueError("the light is 0 to 2000 µmol/(m²·s)")
        if not (math.isfinite(self.hours) and 0 <= self.hours <= DAY_H):
            raise ValueError("a day has 0 to 24 hours of light")


def breath(leaf: Leaf) -> float:
    """``R``, µmol/(m²·s): what makes the curve cross naught at the measured break-even light, the
    positive root of ``(1 − θ)R² + P·R − φ·I_c·P = 0`` with ``P`` the net plateau."""
    square = 1 - leaf.bend
    income = leaf.slope * leaf.even * leaf.plateau
    return (math.sqrt(leaf.plateau**2 + 4 * square * income) - leaf.plateau) / (2 * square)


def gross(leaf: Leaf, light: float) -> float:
    """``P``: the carbon dioxide taken up, the leaf's own included, µmol/(m²·s)."""
    most = leaf.plateau + breath(leaf)
    both = leaf.slope * light + most
    return (both - math.sqrt(both**2 - 4 * leaf.bend * leaf.slope * light * most)) / (2 * leaf.bend)


def light_for(leaf: Leaf, rate: float) -> float | None:
    """The light at which the leaf makes ``rate``, or none: no light brings it to its most, or takes
    it there within what was measured."""
    most = leaf.plateau + breath(leaf)
    if rate >= most:
        return None
    light = rate * (most - leaf.bend * rate) / (leaf.slope * (most - rate))
    return light if light <= MOST_LIGHT else None


def _day_mmol(leaf: Leaf, light: float, hours: float) -> float:
    """``h·P − 24·R``: carbon dioxide kept in a day and a night, mmol/m²."""
    return (gross(leaf, light) * hours - breath(leaf) * DAY_H) * HOUR_S / 1000


def _level(hours: float) -> float | None:
    """The light at which both leaves' days come out alike; under it the shade's leaf does better."""
    sun, shade = LEAVES["sun"], LEAVES["shade"]

    def ahead(light: float) -> float:
        return _day_mmol(sun, light, hours) - _day_mmol(shade, light, hours)

    low, high = 0.0, MOST_LIGHT
    if ahead(high) <= 0:
        return None
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if ahead(mid) < 0:
            low = mid
        else:
            high = mid
    return high


def extra(colour: Colour, light: float) -> float:
    """What a thousand more photons of ``colour`` bring at ``light``: molecules of carbon dioxide."""
    slope, most, _ = COLOURS[colour]
    return 1000 * slope * math.exp(-slope * light / most)


@dataclass(frozen=True)
class LeafFigures:
    #: The light as a lux meter would show it, were it daylight, and a day's photons, mol/m².
    lux: float
    photons_mol: float
    #: Taken up, burnt, and the difference, µmol/(m²·s).
    gross: float
    breath: float
    net: float
    #: How much a photon counts here, of what it counts in weak light; none without light.
    worth: float | None
    #: A day's sugar, g/m²: made, burnt round the clock, and left.
    made_g: float
    burnt_g: float
    left_g: float
    #: What the other leaf would have left here.
    other_g: float
    #: The light at which the day comes out even, or none.
    need_umol: float | None
    #: The light at which both leaves come out alike, or none.
    level_umol: float | None


def figures(s: Setup) -> LeafFigures:
    """The page's numbers for ``s``."""
    leaf = LEAVES[s.kind]
    other = LEAVES["shade" if s.kind == "sun" else "sun"]
    taken, burnt = gross(leaf, s.light_umol), breath(leaf)
    grams = SUGAR_G_MOL * HOUR_S / 1e6
    return LeafFigures(
        lux=s.light_umol / UMOL_PER_LUX,
        photons_mol=s.light_umol * s.hours * HOUR_S / 1e6,
        gross=taken,
        breath=burnt,
        net=taken - burnt,
        worth=taken / (leaf.slope * s.light_umol) if s.light_umol > 0 else None,
        made_g=taken * s.hours * grams,
        burnt_g=burnt * DAY_H * grams,
        left_g=_day_mmol(leaf, s.light_umol, s.hours) * SUGAR_G_MOL / 1000,
        other_g=_day_mmol(other, s.light_umol, s.hours) * SUGAR_G_MOL / 1000,
        need_umol=light_for(leaf, burnt * DAY_H / s.hours) if s.hours > 0 else None,
        level_umol=_level(s.hours),
    )
