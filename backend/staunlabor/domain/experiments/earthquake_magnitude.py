"""One step, thirty-two times as much (the page ``magnitude``): two earthquakes compared by their magnitudes: how much more energy the
stronger one sets free, how much further it moves a seismograph, how large the faults are that slip, and how often such quakes come.

**The scale.** A quake's seismic moment is what slipped: ``M₀ = μ·A·D``, the rock's rigidity times the fault's area times the slip. The moment
magnitude is its logarithm, ``M = ⅔(log₁₀ M₀ − 9.1)`` with ``M₀`` in N·m (USGS, "Earthquake Magnitude, Energy Release, and Shaking Intensity";
Wikipedia, "Moment magnitude scale"). One step up is ``10^1.5 = 31.6`` times the moment.

**The energy** of its waves by Gutenberg and Richter, ``log₁₀ E = 4.8 + 1.5·M``, in joules (the same Wikipedia article): the same 31.6 a step. A
seismograph's swing goes tenfold a step, by the scale's first definition.

**The fault** (:func:`quake`). A round fault of radius ``r`` on which the stress falls by ``Δσ`` has the moment ``M₀ = (16/7)·Δσ·r³`` (Kanamori &
Anderson 1975, equation 6, after Eshelby). With the 30 bars they find between plates and their rigidity of 3·10¹¹ dyn/cm², the magnitude alone
gives area and slip: a step is ten times the area and ``√10`` times the slip.

**How often** they come by Gutenberg and Richter's law, ``log₁₀ N = a − b·M`` for the quakes of at least that magnitude in a year, with ``b = 1``
and the 16 a year of 7 and more that the USGS expects. :data:`COUNTED` is what the USGS counted from 2000 to 2021.

**What it leaves out.** The energy is an estimate from the magnitude: two quakes of one magnitude can differ in it. Stress drops were found from
0.3 to 50 MPa (Allmann & Shearer 2009, as Kaneko & Shearer 2014 report them), so a real fault can be much smaller or larger than the page's. Real faults are not round, and the largest are far longer than wide. The older scales saturate at the top. The law for how
often is a straight line and cannot go on for ever: no fault long enough for a 10 is known (USGS). How strongly the ground shakes at a place is not the magnitude's to say.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The magnitudes the page offers; 9.5 is the strongest ever recorded, Chile 1960.
MAGNITUDES = (4.0, 9.5)
#: The magnitude's logarithm of the moment, N·m, and of the energy, J, at magnitude 0, and how much both grow with a step.
MOMENT_LOG = 9.1
ENERGY_LOG = 4.8
STEP_LOG = 1.5
#: The rock's rigidity and the stress drop on faults between plates, Pa (Kanamori & Anderson 1975: 3·10¹¹ dyn/cm² and 30 bars).
RIGIDITY_PA = 3e10
STRESS_DROP_PA = 3e6
#: Gutenberg and Richter's law: the quakes a year of at least magnitude 7, and how fast they thin out.
SEVENS_A_YEAR = 16.0
B_VALUE = 1.0
#: The USGS's table "Worldwide Earthquakes 2000–2021", its classes added up from the top: quakes of at least this magnitude, in so many years.
COUNTED: tuple[tuple[float, int], ...] = ((5.0, 38843), (6.0, 3351), (7.0, 330), (8.0, 27))
COUNTED_YEARS = 22


@dataclass(frozen=True)
class Setup:
    """The two quakes' magnitudes."""

    first: float = 8.0
    second: float = 7.0

    def __post_init__(self) -> None:
        for magnitude in (self.first, self.second):
            _check(magnitude)


@dataclass(frozen=True)
class Quake:
    """One quake: its seismic moment, N·m, the energy of its waves, J, the area that slips, m², by how much on average, m, and how many quakes a
    year are at least as strong."""

    moment_nm: float
    energy_j: float
    area_m2: float
    slip_m: float
    per_year: float


@dataclass(frozen=True)
class MagnitudeFigures:
    """Both quakes, and how many times the stronger one's energy, seismograph swing, fault area and slip are the weaker one's"""

    first: Quake
    second: Quake
    energy_ratio: float
    swing_ratio: float
    area_ratio: float
    slip_ratio: float


def _check(magnitude: float) -> None:
    if not MAGNITUDES[0] <= magnitude <= MAGNITUDES[1]:
        raise ValueError(f"the magnitude must be {MAGNITUDES[0]:g} to {MAGNITUDES[1]:g}")


def quake(magnitude: float) -> Quake:
    """What a quake of this magnitude is, on a round fault with the page's stress drop."""
    _check(magnitude)
    moment = 10 ** (STEP_LOG * magnitude + MOMENT_LOG)
    radius = (7 * moment / (16 * STRESS_DROP_PA)) ** (1 / 3)
    area = math.pi * radius**2
    return Quake(
        moment_nm=moment,
        energy_j=10 ** (STEP_LOG * magnitude + ENERGY_LOG),
        area_m2=area,
        slip_m=moment / (RIGIDITY_PA * area),
        per_year=SEVENS_A_YEAR * 10 ** (B_VALUE * (7 - magnitude)),
    )


def figures(setup: Setup) -> MagnitudeFigures:
    """The two quakes and how many times the one is the other."""
    first, second = quake(setup.first), quake(setup.second)
    apart = abs(setup.first - setup.second)
    strong, weak = (first, second) if setup.first >= setup.second else (second, first)
    return MagnitudeFigures(
        first=first,
        second=second,
        energy_ratio=10 ** (STEP_LOG * apart),
        swing_ratio=10**apart,
        area_ratio=strong.area_m2 / weak.area_m2,
        slip_ratio=strong.slip_m / weak.slip_m,
    )
