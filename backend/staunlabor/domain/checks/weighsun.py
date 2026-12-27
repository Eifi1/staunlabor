"""The Sun on the scales, checked: the Sun by the Earth's year, against NASA's 1,988,400·10²⁴ kg; Jupiter by Io, against its
317.83 Earths; the double star Alpha Centauri, against the sum of its two masses; the black hole by the star S2, against the GRAVITY
Collaboration's 4.261 million Suns; half the distance, against Newton's own rule of the "triplicate" (derived); and the companion of half a
Sun, √2 times as slow (derived).

The task's references, Wikipedia's two articles, were read. **What is no proof**: the masses in the fact sheets and in the two star
papers were themselves found from orbits, by the same law and better numbers. So the cases hold this page's reckoning and its units,
not the law. What does speak for the law is that Jupiter's four big moons give one weight (the unit test, and the page's chart).

There is no time loop: the page draws the browser port (``simulate/weighsun.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import weigh_sun as engine

_LAW = Source(
    cite="Wikipedia, “Solar mass”, §Calculation",
    url="https://en.wikipedia.org/wiki/Solar_mass",
    quote="Based on the length of the year, the distance from Earth to the Sun (an astronomical unit or au), and the gravitational "
    "constant (G), the mass of the Sun is given by solving Kepler's third law: M☉ = 4π² × (1 au)³ / (G × (1 yr)²).",
)
_BOTH = Source(
    cite="Wikipedia, “Kepler's laws of planetary motion”, §Third law",
    url="https://en.wikipedia.org/wiki/Kepler%27s_laws_of_planetary_motion",
    quote="This results in replacing a circular radius r with the semi-major axis a of the elliptical relative motion of one mass "
    "relative to the other, as well as replacing the large mass M with M + m. … The full corresponding formula is "
    "a³/T² = G(M + m)/4π²",
)
_SUN = Source(
    cite="NASA Goddard Space Flight Center, “Sun Fact Sheet”",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html",
    quote="Mass (10²⁴ kg) 1,988,400. 5.9722 332,900.",
)
_EARTH = Source(
    cite="NASA Goddard Space Flight Center, “Earth Fact Sheet”",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html",
    quote="Semimajor axis (10⁶ km) 149.598 … Sidereal orbit period (days) 365.256",
)
_JUPITER = Source(
    cite="NASA Goddard Space Flight Center, “Jupiter Fact Sheet”",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html",
    quote="Mass (10²⁴ kg) 1,898.13 5.9722 317.83",
)
_IO = Source(
    cite="NASA Goddard Space Flight Center, “Jovian Satellite Fact Sheet”",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html",
    quote="Semi-major axis (10³ km) … Orbital Period* (days) … Io (I) 421.8 5.91 1.769138",
)
_DOUBLE = Source(
    cite="Wikipedia, “Alpha Centauri”, the table of its orbit and masses, after Akeson et al. (2021)",
    url="https://en.wikipedia.org/wiki/Alpha_Centauri",
    quote="Period (P) 79.762 ± 0.019 yr … Semi-major axis (a) 17.493 ± 0.0096″ (23.299 AU) … Mass 1.0788 ± 0.0029 M☉ … "
    "Mass 0.9092 ± 0.0025 M☉",
)
_HOLE = Source(
    cite="GRAVITY Collaboration, “Detection of the Schwarzschild precession in the orbit of the star S2 near the Galactic centre "
    "massive black hole”, arXiv:2004.07187 (2020), table E.1",
    url="https://arxiv.org/abs/2004.07187",
    quote="M• 4.261 0.012 0.012 10⁶ M☉; R0 8246.7 9.3 9.3 pc; a 125.058 0.041 0.044 mas; P 16.0455 0.0013 0.0013 yr",
)
_TRIPLICATE = Source(
    cite="I. Newton, The Mathematical Principles of Natural Philosophy, transl. A. Motte (1729), book III, proposition VIII, "
    "corollary 2 (Wikisource)",
    url="https://en.wikisource.org/wiki/The_Mathematical_Principles_of_Natural_Philosophy_(1729)/Proposition_7:_Gravity_tending_to_all_Bodies",
    quote="If the parallax of the Sun be taken greater or less than 10″, 30‴, the quantity of matter in the Earth must be augmented "
    "or diminished in the triplicate of that proportion.",
)


def _by_hand_kg(distance_m: float, lap_s: float) -> float:
    return 4 * math.pi**2 * distance_m**3 / (6.6743e-11 * lap_s**2)


#: A Sun by the fact sheet's year and distance, in Earths.
_SUN_EARTHS = _by_hand_kg(149.598e9, 365.256 * 86_400) / 5.9722e24


def _setting(system: str, trial: float, distance: float | None = None) -> dict[str, float | str]:
    its = engine.SYSTEMS[system]
    return {"system": system, "distance": distance or its.distance, "lap": its.lap, "trial": trial}


def _at(system: str, distance: float | None = None, trial: float | None = None) -> engine.WeighsunFigures:
    its = engine.SYSTEMS[system]
    return engine.figures(engine.Setup(system, distance or its.distance, its.lap, trial or its.guess))


CASES: tuple[Case, ...] = (
    Case(
        key="sun",
        unit="kg",
        expected=lambda: 1_988_400e24,
        measured=lambda: _at("sun").weighed_kg,
        tolerance=1e-3,
        sources=(_LAW, _EARTH, _SUN),
        setting=_setting("sun", 332_900.0),
    ),
    Case(
        key="jupiter",
        unit="M⊕",
        expected=lambda: 317.83,
        measured=lambda: _at("jupiter").weighed,
        tolerance=5e-3,
        sources=(_IO, _JUPITER),
        setting=_setting("jupiter", 317.8),
    ),
    Case(
        key="double",
        unit="M☉",
        expected=lambda: 1.0788 + 0.9092,
        measured=lambda: _at("double").weighed,
        tolerance=5e-3,
        sources=(_BOTH, _DOUBLE),
        setting=_setting("double", 1.988),
    ),
    Case(
        key="hole",
        unit="M☉",
        expected=lambda: 4.261e6,
        measured=lambda: _at("hole").weighed,
        tolerance=5e-3,
        sources=(_HOLE,),
        setting=_setting("hole", 4_261_000.0),
    ),
    Case(
        key="half",
        unit="M⊕",
        expected=lambda: _SUN_EARTHS / 8,
        measured=lambda: _at("sun", distance=74.799).weighed,
        tolerance=1e-6,
        sources=(_TRIPLICATE, _LAW),
        setting=_setting("sun", 41_618.0, 74.799),
        derived=True,
    ),
    Case(
        key="lighter",
        unit="d",
        expected=lambda: 365.256 * math.sqrt(2),
        measured=lambda: _at("sun", trial=_SUN_EARTHS / 2).trial_lap,
        tolerance=1e-6,
        sources=(_LAW,),
        setting=_setting("sun", 166_473.394),
        derived=True,
    ),
)
