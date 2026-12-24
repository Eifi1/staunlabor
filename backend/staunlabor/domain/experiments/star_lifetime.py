"""Big stars live short lives: a star's mass sets how fast it burns, and so how long.

The exhibit is a star cluster on the map astronomers draw of stars, brightness over
surface temperature (the Hertzsprung-Russell diagram). The visitor picks one star by its
mass and lets the cluster grow old: the heaviest stars go out first, and the heaviest one
still burning tells the cluster's age.

**How bright** (:func:`luminosity_sun`). The mass-luminosity relation in the pieces of
Wikipedia's article (after Salaris and Cassisi 2005 and Duric 2004), masses and
luminosities in the Sun's: ``0.23·M^2.3`` below 0.43, ``M^4`` to 2, ``1.4·M^3.5`` to 55.
It is a fit to measured stars, not a law; at the mass of Sirius A it is 29 % too faint,
and against Wikipedia's table of typical stars it is up to twice too bright.

**How long** (:func:`lifetime_myr`). Fuel over spending: ``10¹⁰ years·M/L`` (Wikipedia,
"Main sequence", after Hansen and Kawaler), the Sun's round ten thousand million years as
the yardstick. The pieces of ``L`` make this ``M^−3`` below two suns and ``M^−2.5`` above.

**Which one is just going out** (:func:`turnoff_sun`): the same formula solved for the
mass. The oldest age allowed is that of the universe, 13.8 thousand million years, when it
is 0.90 suns, so the lowest piece of ``L`` never comes into it.

**How hot** (:func:`temperature_k`). Read off Wikipedia's table of typical main-sequence
stars (after Zombeck), straight between its rows on logarithmic scales; the radius
(:func:`radius_sun`) follows from Stefan and Boltzmann's law, ``L = 4πR²σT⁴``.

**Held against a real calculation** (:func:`computed_myr`). Ekström and others (Astronomy &
Astrophysics 537, A146, 2012) followed 24 stars of 0.8 to 120 suns through the burning of
their hydrogen; their times for stars that do not turn stand here, straight between them on
logarithmic scales. The rule above is at most 47 % longer and 26 % shorter than they are
from 0.8 to 15 suns, half too short at 20 and six times too short at 40: a very heavy star is less bright than the rule
has it, and burns a larger share of itself.

What it leaves out: everything after the hydrogen in the core is gone (the giant, the white
dwarf, the supernova), that a star grows brighter as it ages, its make-up, its turning, a
companion, and the mass it blows away. Below some 0.4 suns a star stirs itself through and
can burn far more than a tenth of its hydrogen, so it lives longer than the rule says:
six to twelve million million years at 0.1 suns where the rule has 0.87.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The mass-luminosity relation's pieces: up to which mass, the factor, the power.
PIECES = ((0.43, 0.23, 2.3), (2.0, 1.0, 4.0), (55.0, 1.4, 3.5))
#: The Sun's time on the main sequence, the rule's round figure, and the universe's age, 10⁶ years.
SUN_MYR = 10_000.0
UNIVERSE_MYR = 13_800.0
#: The Sun's surface temperature in the table below, K.
SUN_K = 5780.0
#: Typical main-sequence stars: the mass in suns, the surface temperature, K.
TYPICAL = (
    (0.08, 2650.0),
    (0.15, 3120.0),
    (0.60, 3800.0),
    (0.69, 4410.0),
    (0.78, 5240.0),
    (0.93, 5610.0),
    (1.0, SUN_K),
    (1.10, 5920.0),
    (1.3, 6540.0),
    (1.7, 7240.0),
    (2.1, 8620.0),
    (3.2, 10_800.0),
    (6.5, 16_400.0),
    (18.0, 30_000.0),
    (35.0, 38_000.0),
    (100.0, 50_000.0),
)
#: Ekström and others' stars without rotation: the mass in suns, the hydrogen's burning, 10⁶ years.
COMPUTED = (
    (0.8, 21_552.716),
    (0.9, 13_461.100),
    (1.0, 8540.320),
    (1.1, 5464.714),
    (1.25, 4352.893),
    (1.35, 3221.584),
    (1.5, 2241.796),
    (1.7, 1633.828),
    (2.0, 1008.831),
    (2.5, 537.935),
    (3.0, 320.585),
    (4.0, 152.082),
    (5.0, 88.193),
    (7.0, 41.721),
    (9.0, 26.261),
    (12.0, 15.330),
    (15.0, 11.015),
    (20.0, 7.740),
    (25.0, 6.310),
    (32.0, 5.207),
    (40.0, 4.439),
    (60.0, 3.530),
    (85.0, 3.024),
    (120.0, 2.672),
)
#: Three clusters' ages, 10⁶ years: the Pleiades and the Hyades as Wikipedia has them, M67 in the middle of
#: Sandquist and others' 3.5 to 4.0 thousand million (2020).
CLUSTERS_MYR = {"pleiades": 124.53, "hyades": 625.0, "m67": 3750.0}
#: The lightest and the heaviest star taken, suns, and the youngest cluster, 10⁶ years.
LEAST_SUN = 0.08
MOST_SUN = 55.0
YOUNGEST_MYR = 1.0


def _mass(mass_sun: float) -> None:
    if not (math.isfinite(mass_sun) and LEAST_SUN <= mass_sun <= MOST_SUN):
        raise ValueError(f"a star has {LEAST_SUN:g} to {MOST_SUN:g} times the Sun's mass")


def _age(age_myr: float) -> None:
    if not (math.isfinite(age_myr) and YOUNGEST_MYR <= age_myr <= UNIVERSE_MYR):
        raise ValueError(f"a cluster is {YOUNGEST_MYR:g} to {UNIVERSE_MYR:g} million years old")


@dataclass(frozen=True)
class Setup:
    #: The star picked, in the Sun's masses.
    mass_sun: float = 1.0
    #: The cluster's age, 10⁶ years.
    age_myr: float = CLUSTERS_MYR["pleiades"]

    def __post_init__(self) -> None:
        _mass(self.mass_sun)
        _age(self.age_myr)


def _between(rows: Sequence[tuple[float, float]], x: float) -> float:
    """``rows`` read at ``x``, straight between two of them on logarithmic scales."""
    k = 1
    while k < len(rows) - 1 and rows[k][0] < x:
        k += 1
    (xa, ya), (xb, yb) = rows[k - 1], rows[k]
    share = math.log(x / xa) / math.log(xb / xa)
    return ya * (yb / ya) ** share


def luminosity_sun(mass_sun: float) -> float:
    """``L``: how bright a main-sequence star of this mass is, in Suns; a border's star takes the upper piece."""
    _mass(mass_sun)
    factor, power = next(((f, a) for top, f, a in PIECES if mass_sun < top), PIECES[-1][1:])
    return factor * mass_sun**power


def lifetime_myr(mass_sun: float) -> float:
    """``10¹⁰ years·M/L``: how long it burns the hydrogen of its core, 10⁶ years."""
    return SUN_MYR * mass_sun / luminosity_sun(mass_sun)


def temperature_k(mass_sun: float) -> float:
    """The surface's temperature, from the table of typical stars."""
    _mass(mass_sun)
    return _between(TYPICAL, mass_sun)


def radius_sun(mass_sun: float) -> float:
    """``R = √L·(T☉/T)²``: Stefan and Boltzmann's law, in the Sun's radii."""
    return math.sqrt(luminosity_sun(mass_sun)) * (SUN_K / temperature_k(mass_sun)) ** 2


def turnoff_sun(age_myr: float) -> float:
    """The heaviest star still burning in a cluster of this age: :func:`lifetime_myr` solved for the mass."""
    _age(age_myr)
    left = SUN_MYR / age_myr
    (border, _, low), (_, factor, high) = PIECES[1], PIECES[2]
    heavy = (left / factor) ** (1 / (high - 1))
    # At the border the two pieces differ by one per cent; under it the lower one holds.
    return heavy if heavy >= border else min(border, left ** (1 / (low - 1)))


def computed_myr(mass_sun: float) -> float | None:
    """Ekström and others' time for this mass, 10⁶ years; none under their lightest star."""
    _mass(mass_sun)
    return _between(COMPUTED, mass_sun) if mass_sun >= COMPUTED[0][0] else None


@dataclass(frozen=True)
class StarlifeFigures:
    #: The star: how bright, how hot at its surface and how wide.
    luminosity_sun: float
    temperature_k: float
    radius_sun: float
    #: How long it burns, by the rule and by Ekström and others' calculation.
    lifetime_myr: float
    computed_myr: float | None
    #: Whether it still burns at the cluster's age, by the rule.
    burning: bool
    #: The heaviest star still burning then.
    turnoff_sun: float


def figures(s: Setup) -> StarlifeFigures:
    """The page's numbers for the star picked and the cluster's age."""
    lasts = lifetime_myr(s.mass_sun)
    return StarlifeFigures(
        luminosity_sun=luminosity_sun(s.mass_sun),
        temperature_k=temperature_k(s.mass_sun),
        radius_sun=radius_sun(s.mass_sun),
        lifetime_myr=lasts,
        computed_myr=computed_myr(s.mass_sun),
        burning=s.age_myr < lasts,
        turnoff_sun=turnoff_sun(s.age_myr),
    )
