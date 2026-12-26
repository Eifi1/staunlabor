"""The Sun on the scales (the page ``weighsun``): how heavy a body is, read from how
far away something circles it and how long a lap takes.

**The law** (:func:`weighed_kg`). A body on a circle falls towards its middle all
the time, by ``(2π/T)²·a``; what makes it fall is the pull ``G·M/a²``. Equal, they
give ``M = 4π²·a³/(G·T²)`` (Wikipedia, "Kepler's laws of planetary motion", §Third
law; "Solar mass", §Calculation). The body on the path has dropped out, so any moon
weighs its planet. On an ellipse the same holds with half its long axis for ``a``.
Where the lighter one is not light, ``M`` is both together, ``M + m``, and how far
each stands from the point both go round says how they share it (:func:`figures`).

**The trial weight** (:func:`lap_of_d`). The reader puts a weight on the other pan;
the model lets a companion go round that weight at the measured distance, beside the
measured one. Too light a weight, and it lags; the laps it makes in one measured lap
are the root of trial over weighed.

**The systems** (:data:`SYSTEMS`): the Earth round the Sun, the Moon round the Earth,
Io round Jupiter (NASA's fact sheets), the double star Alpha Centauri (Wikipedia,
after Akeson et al. 2021) and the star S2 round the black hole in the middle of the
Milky Way (GRAVITY Collaboration 2020, arXiv:2004.07187, table E.1). Distances in
space are in units a reader knows, so each system carries its own.

**In what the weight is told.** In Earths and Suns, which need no ``G``: how many
Earths the Sun weighs follows from two distances and two laps. The kilograms need
``G``, and so somebody who weighed the Earth (the page ``weighearth``).

**Left out**: every third body. The Sun pulls at the Moon too; that is why the Moon
weighs the Earth and itself 0.3 per cent too light here. The ellipses are drawn as
circles. Einstein's corrections, which S2 shows, are too small to be seen here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Newton's constant, m³/(kg·s²) (CODATA 2018 and 2022), the astronomical unit, km, a day, s, a Julian year, d.
G = 6.6743e-11
AU_KM = 149_597_870.7
DAY_S = 86_400.0
YEAR_D = 365.25
#: The Earth's mass (NASA's fact sheet) and the nominal solar mass (IAU 2015, resolution B3), kg.
EARTH_KG = 5.9722e24
SUN_KG = 1.988416e30

#: How far the distance and the lap can be set, as shares of the measured ones.
SPAN = (0.4, 2.0)
#: A span's own end, multiplied out and divided again, may stand this far beyond it.
ROUNDING = 1e-9
#: So close to one a trial weight counts as right: its companion then slips a four-hundredth of a lap a lap.
EVEN = 0.005


@dataclass(frozen=True)
class System:
    """Two bodies as they are measured: how far apart and how long a lap, each in its own unit; what the weight is
    told in; the lighter one's share of both; between what the trial weight can be set, and a first guess."""

    distance: float
    distance_km: float
    lap: float
    lap_d: float
    mass_kg: float
    share: float
    least: float
    most: float
    guess: float


SYSTEMS: dict[str, System] = {
    "sun": System(149.598, 1e6, 365.256, 1.0, EARTH_KG, 0.0, 5000.0, 2e7, 100_000.0),
    "earth": System(384.4, 1e3, 27.3217, 1.0, EARTH_KG, 0.0122, 0.01, 60.0, 3.0),
    "jupiter": System(421.8, 1e3, 1.769138, 1.0, EARTH_KG, 0.0, 5.0, 20_000.0, 1000.0),
    # 17.493″ at a parallax of 0.75081″; the masses 1.0788 and 0.9092.
    "double": System(23.299, AU_KM, 79.762, YEAR_D, SUN_KG, 0.4573, 0.03, 100.0, 1.0),
    # 125.058 mas at 8246.7 parsecs.
    "hole": System(1031.3, AU_KM, 16.0455, YEAR_D, SUN_KG, 0.0, 50_000.0, 3e8, 1e6),
}

#: What goes round whom, for the chart: distance, km, and lap, d. The planets and Jupiter's four big moons
#: from NASA's fact sheets, the outer planets' laps to its three or four digits.
SATELLITES: dict[str, tuple[tuple[float, float], ...]] = {
    "sun": (
        (57.9e6, 88.0),
        (108.2e6, 224.7),
        (149.6e6, 365.2),
        (228.0e6, 687.0),
        (778.5e6, 4331.0),
        (1432.0e6, 10_747.0),
        (2867.0e6, 30_589.0),
        (4515.0e6, 59_800.0),
    ),
    "earth": ((384.4e3, 27.3217),),
    "jupiter": ((421.8e3, 1.769138), (671.1e3, 3.551181), (1070.4e3, 7.154553), (1882.7e3, 16.689017)),
    "hole": ((1031.3 * AU_KM, 16.0455 * YEAR_D),),
}


def _in_span(value: float, measured: float) -> bool:
    return math.isfinite(value) and SPAN[0] - ROUNDING <= value / measured <= SPAN[1] + ROUNDING


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: whom to weigh, the distance and the lap in that system's units, and the trial weight on
    the other pan, in what that system is weighed in."""

    system: str = "sun"
    distance: float = SYSTEMS["sun"].distance
    lap: float = SYSTEMS["sun"].lap
    trial: float = SYSTEMS["sun"].guess

    def __post_init__(self) -> None:
        if self.system not in SYSTEMS:
            raise ValueError(f"no system called {self.system!r}")
        its = SYSTEMS[self.system]
        if not _in_span(self.distance, its.distance):
            raise ValueError(f"the distance is {SPAN[0]:g} to {SPAN[1]:g} times the measured one")
        if not _in_span(self.lap, its.lap):
            raise ValueError(f"the lap is {SPAN[0]:g} to {SPAN[1]:g} times the measured one")
        if not (math.isfinite(self.trial) and its.least <= self.trial <= its.most):
            raise ValueError(f"the trial weight is {its.least:g} to {its.most:g}")


@dataclass(frozen=True)
class WeighsunFigures:
    """The weight the lap tells, in the system's unit and in kg, and the lighter one's part of it; trial over weighed; the
    laps the trial's companion makes in one measured lap, and how long one takes it, in the lap's unit; how fast the
    measured one goes, km/s, and how far it falls towards the other in a second, mm."""

    weighed: float
    weighed_kg: float
    lighter: float
    ratio: float
    laps: float
    trial_lap: float
    speed_km_s: float
    fall_mm: float


def weighed_kg(distance_km: float, lap_d: float) -> float:
    """``M = 4π²·a³/(G·T²)``."""
    if not (math.isfinite(distance_km) and distance_km > 0 and math.isfinite(lap_d) and lap_d > 0):
        raise ValueError("a distance and a lap are more than naught")
    return 4 * math.pi**2 * (distance_km * 1000) ** 3 / (G * (lap_d * DAY_S) ** 2)


def lap_of_d(distance_km: float, mass_kg: float) -> float:
    """``T = 2π·√(a³/(G·M))``, days: the same law asked the other way."""
    if not (math.isfinite(distance_km) and distance_km > 0 and math.isfinite(mass_kg) and mass_kg > 0):
        raise ValueError("a distance and a mass are more than naught")
    return math.tau * math.sqrt((distance_km * 1000) ** 3 / (G * mass_kg)) / DAY_S


def figures(setup: Setup) -> WeighsunFigures:
    """The page's numbers."""
    its = SYSTEMS[setup.system]
    distance_km, lap_d = setup.distance * its.distance_km, setup.lap * its.lap_d
    kg = weighed_kg(distance_km, lap_d)
    trial_lap = lap_of_d(distance_km, setup.trial * its.mass_kg) / its.lap_d
    turning = math.tau / (lap_d * DAY_S)
    return WeighsunFigures(
        weighed=kg / its.mass_kg,
        weighed_kg=kg,
        lighter=its.share * kg / its.mass_kg,
        ratio=setup.trial * its.mass_kg / kg,
        laps=setup.lap / trial_lap,
        trial_lap=trial_lap,
        speed_km_s=turning * distance_km,
        # Half the acceleration times a second squared, in mm.
        fall_mm=turning**2 * distance_km * 1e6 / 2,
    )
