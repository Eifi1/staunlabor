"""Sweden is still rising: how the land comes up after the ice has gone, how fast, how much is left, and at what height the shores of the
past stand today (the page ``risingland``).

**The dent runs out** (:func:`left_m`). The ice pressed the land down and the mantle aside. With the ice gone the mantle flows back, the more
slowly the less is left to fill: ``w = w₀·e^(−t/τ)``, so the land rises by ``v = w/τ`` a year, and today's rise and ``τ`` give all the rest.
At the mouth of the Ångerman river in Sweden the old shores give a ``τ`` of 4200 to 4900 years (M. Nordman and others, *Geophysical Journal
International* 201, 811, 2015); the page starts from the middle. Today's rise is measured against the sea: 8.0 mm a year at Skagsudde on the
High Coast, 3.8 at Stockholm, 0.1 at Kungsholmsfort in the south (SMHI, *Havsvattenstånd 2024*). That sea is itself rising today, so these are
too small for the land's own rise, for which the model takes them: in the south this settles whether the oldest shore lies 28 m under today's
sea (0.1 mm) or about level with it (0.8 mm, SMHI's figure for southern Scania without today's rise of the sea). The page says so.

**The sea** (:func:`sea_m`) stood lower than today, for there was still ice in North America and Antarctica: 37.7 m lower 11,000 years ago
(M. P. Hijma and others, *Nature* 639, 652, 2025; 29.3 to 42.2 m). :data:`SEA_M` is that figure shared out over the years as the rates the paper
prints for the North Sea have it; between two entries the sea rises evenly.

**An old shore** stands today where the land has risen by more than the sea: ``h = v·τ·(e^(T/τ) − 1) − S(T)`` (:func:`shore_m`).

**The mantle's viscosity** (:func:`viscosity_pa_s`) follows from ``τ = 4π·η/(ρ·g·λ)``, for a half-space of one viscosity and a dent of the
wavelength ``λ`` (S. D. King, “Mathematics of the Not-So-Solid Solid Earth”, 2019, after Haskell 1935). ``λ`` and ``ρ`` are those of J. Garai
(arXiv:physics/0308002).

**What it leaves out.** That the ice went over thousands of years, and the rise during that time, which was the greater part; the stiffness of
the plate and layers of different viscosity, hence dents that fade at other rates; the weight of the water that came in; that the Baltic was
for a time a lake that stood higher than the ocean; that the ice left each place at another time; the sea's rise of today and to come. One
``τ`` for all of Sweden is the page's assumption.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

#: The ice margin lay at the High Coast so many years ago.
ICE_GONE_YEARS = 10500.0
#: Years before today and by how many metres the sea stood lower.
SEA_M: tuple[tuple[float, float], ...] = (
    (0.0, 0.0),
    (5000.0, 0.0),
    (7000.0, 1.4),
    (8300.0, 9.9),
    (9000.0, 16.8),
    (10300.0, 30.4),
    (11000.0, 37.7),
)
#: The mantle's density, kg/m³, the weight's acceleration, m/s², the dent's wavelength, m, and the seconds of a year.
MANTLE_KG_M3 = 3370.0
G0 = 9.81
WAVELENGTH_M = 2e6
YEAR_S = 365.25 * 86400

#: The page's ends: years from today, today's rise, mm a year, and the decay time, years.
YEARS = (-ICE_GONE_YEARS, 10000.0)
RATE = (0.1, 10.0)
DECAY = (4000.0, 5500.0)


@dataclass(frozen=True)
class Setup:
    #: Years from today, before it negative.
    years: float = -ICE_GONE_YEARS
    #: How fast the land rises today, mm a year.
    rate: float = 8.0
    #: After so many years 1/e of the dent is left.
    decay: float = 4550.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the year from today", self.years, YEARS),
            ("today's rise, mm a year,", self.rate, RATE),
            ("the decay time, years,", self.decay, DECAY),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")


def left_m(s: Setup, years: float) -> float:
    """``w = v·τ·e^(−t/τ)``: how far the land still has to rise, ``years`` from today."""
    return s.rate / 1000 * s.decay * math.exp(-years / s.decay)


def sea_m(years: float) -> float:
    """The sea ``years`` from today, over today's, never above naught; from today on it is held."""
    if not years >= -SEA_M[-1][0]:
        raise ValueError(f"the sea is known for {SEA_M[-1][0]:g} years back")
    ago = -years
    for (late, low), (early, lower) in itertools.pairwise(SEA_M):
        if late <= ago < early:
            return 0.0 - (low + (lower - low) * (ago - late) / (early - late))
    return 0.0 if ago < 0 else -SEA_M[-1][1]


def shore_m(s: Setup, years: float) -> float:
    """How high over today's sea the shore of that year stands today; negative where the sea has come back over it."""
    return sea_m(years) + left_m(s, years) - left_m(s, 0.0)


def viscosity_pa_s(s: Setup) -> float:
    """``η = τ·ρ·g·λ/(4π)``."""
    return s.decay * YEAR_S * MANTLE_KG_M3 * G0 * WAVELENGTH_M / (4 * math.pi)


@dataclass(frozen=True)
class ReboundFigures:
    #: The land and the sea now, over where they are today, m.
    land_m: float
    sea_m: float
    #: Where this year's shore stands today, over today's sea, m.
    shore_m: float
    #: How far the land still has to rise, m, and how fast it does, mm a year.
    left_m: float
    rise_mm_a: float
    #: How fast the sea rises, mm a year, over the coming year.
    sea_mm_a: float
    #: The oldest shore over the sea of now, m.
    oldest_m: float
    #: The years in which the rise halves.
    half_years: float
    #: The mantle's viscosity, Pa·s.
    viscosity_pa_s: float


def figures(s: Setup) -> ReboundFigures:
    """The page's numbers for ``s``."""
    left = left_m(s, s.years)
    shore = shore_m(s, s.years)
    return ReboundFigures(
        land_m=left_m(s, 0.0) - left,
        sea_m=sea_m(s.years),
        shore_m=shore,
        left_m=left,
        rise_mm_a=1000 * left / s.decay,
        sea_mm_a=1000 * (sea_m(s.years + 1) - sea_m(s.years)),
        oldest_m=shore_m(s, -ICE_GONE_YEARS) - shore,
        half_years=s.decay * math.log(2),
        viscosity_pa_s=viscosity_pa_s(s),
    )
