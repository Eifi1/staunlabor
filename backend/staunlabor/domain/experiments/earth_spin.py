"""The wind makes the day longer (the page ``daylength``): the air and the ground
share one store of spin, so when the air runs faster from west to east, the ground
turns slower.

"The day" here is one turn of the earth from noon to noon, evened out over the
year, 86 400 seconds; not the hours of light, nor the time between two real noons, which the earth's orbit
and tilt change by up to half a minute (Wikipedia, "Solar time").

**One store** (:func:`per_momentum_ms`). Rosen and Salstein (*Variations in
Atmospheric Angular Momentum and the Length of Day*, NASA CR-170502, 1983) "treat
the (rigid) earth and atmosphere as a closed dynamical system": what the air gains
in angular momentum, ``M``, the ground loses, ``Δω = −M/I``, and the day grows by
``ΔT = T·M/(I·ω)``. ``I`` is that of the crust and mantle alone, 7.04·10³⁷ kg·m²,
since the core does not follow within a year. The base state is theirs too: ``M = 0``,
air that turns along with the ground.

**The wind** (:func:`wind_m_s`). One number for all winds: the air as a thin shell
on the earth's radius that turns with the speed ``u`` at the equator against the
ground, ``M = ⅔·m·a·u``. Wikipedia's "Day length fluctuations" does the same and
comes to ``u ≈ 2.7·ΔT`` (m/s for a millisecond); this engine to 2.72.

**The year** (:func:`season_ms`). The mean is Rosen and Salstein's for 1976 to
1980, ``M ≈ 1.4·10²⁶`` kg·m²/s; the course over the year the day's own as
measured, a yearly wave of 0.34 ms, highest on 3 February, and a half-yearly one of
0.29 ms, highest on 8 May (Wikipedia, "Day length fluctuations"). So the wind over
the year is worked out from the day, not from weather maps, and all of the two waves
is given to it. That is too much: the half-yearly wave also holds a tide of the solid earth and the sea, Ssa, of
0.168 ms (Höpfner, GFZ Scientific Technical Report 96/03), which this page does not take out.

**The strength.** A factor on the whole of ``M``: 0 is air at rest on the ground, 1
an ordinary year. In January 2016, a strong El Niño, the day was 0.81 ms longer than
usual (Lambert, Marcus and de Viron, *Earth System Dynamics* 8, 1009, 2017): a factor
of 1.32 here.

**The clock** (:func:`figures`). Every day's excess adds up: an earth that turns
1 ms too long a day is a second late after 1000 days. The clock counts from the start
of 1 January against an earth that keeps the mean day of an ordinary year.

**What it leaves out.** The core and the Moon, which over decades and centuries
change the day by more than the wind does; the sea's currents; the tides' own
fortnightly and monthly waves, and the half-yearly one as a cause of its own; the air's and the water's shifting weight, which
changes ``I`` a little; single weeks' weather, and that a real year's swing differs
from the mean one's (up to 2 ms, Rosen and Salstein). It forecasts nothing. The other
causes in :data:`CAUSES` are their sources' figures, not worked out here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The air's mass, kg (NCAR's, in Wikipedia, "Atmosphere of Earth"), and the earth's mean radius, m.
AIR_KG = 5.148e18
RADIUS_M = 6.371e6
#: The moment of inertia of the crust and mantle, kg·m² (Rosen and Salstein 1983, after Langley and others).
SHELL_KG_M2 = 7.04e37
#: The earth's turning against the stars, rad/s; the day, s; the ground's speed at the equator, m/s.
OMEGA = 7.292115e-5
DAY_S = 86_400.0
GROUND_M_S = 465.2
#: The air's mean angular momentum against the ground, kg·m²/s (1976 to 1980).
MEAN_KG_M2_S = 1.4e26
#: The year's days, and the two waves of the day's length: how high, ms, and on which day highest.
YEAR_D = 365
ANNUAL_MS = 0.34
ANNUAL_DAY = 34
HALF_MS = 0.29
HALF_DAY = 128
#: How strong all winds can be set, against an ordinary year's.
STRENGTH = (0.0, 2.0)
#: The El Niño of 2015 and 2016: its day, 6 January, and the strength that gives its 0.81 ms.
NINO_DAY = 6
NINO_STRENGTH = 1.32

#: What else changes the day, µs, each its source's figure: a strong El Niño; the tides' brake and the
#: melting ice, a year each; the reservoir of the Three Gorges, full; the earthquake of Sumatra of 2004.
CAUSES: tuple[tuple[str, float], ...] = (
    ("nino", 810.0),
    ("tides", 23.0),
    ("melt", 13.3),
    ("quake", -2.68),
    ("dam", 0.06),
)


@dataclass(frozen=True)
class Setup:
    #: The day of the year, 1 on 1 January; parts of a day while the year runs.
    day: float = 1.0
    #: All winds' strength against an ordinary year's.
    strength: float = 1.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.day) and 1 <= self.day < YEAR_D + 1):
            raise ValueError(f"the day is one of the year's {YEAR_D}")
        if not (math.isfinite(self.strength) and STRENGTH[0] <= self.strength <= STRENGTH[1]):
            raise ValueError(f"the winds are {STRENGTH[0]:g} to {STRENGTH[1]:g} times an ordinary year's")


def per_momentum_ms() -> float:
    """``T/(I·ω)``: how much longer the day is for each kg·m²/s the air holds, ms."""
    return 1000 * DAY_S / (SHELL_KG_M2 * OMEGA)


def wind_m_s(momentum: float) -> float:
    """``u = M/(⅔·m·a)``: the one wind that stands for all, at the equator, m/s."""
    return momentum / (2 / 3 * AIR_KG * RADIUS_M)


def season_ms(day: float) -> float:
    """The two waves: how far an ordinary year's day is from its mean, ms."""
    turn = 2 * math.pi / YEAR_D
    return ANNUAL_MS * math.cos(turn * (day - ANNUAL_DAY)) + HALF_MS * math.cos(2 * turn * (day - HALF_DAY))


def season_sum_ms(day: float) -> float:
    """The two waves summed day by day from the start of 1 January, ms."""
    turn = 2 * math.pi / YEAR_D

    def upto(at: float) -> float:
        yearly = ANNUAL_MS / turn * math.sin(turn * (at - ANNUAL_DAY))
        return yearly + HALF_MS / (2 * turn) * math.sin(2 * turn * (at - HALF_DAY))

    return upto(day) - upto(1.0)


@dataclass(frozen=True)
class DaylengthFigures:
    #: The one wind that stands for all, m/s, and what the air holds, 10²⁶ kg·m²/s.
    wind_m_s: float
    momentum_e26: float
    #: How much longer the day is than with air at rest, now and in the mean of a year as strong, ms.
    day_ms: float
    mean_ms: float
    #: How much longer than the mean day of an ordinary year, ms, and how far the equator falls behind by it, m.
    longer_ms: float
    behind_m: float
    #: How late the earth is since the start of 1 January, ms.
    clock_ms: float


def figures(s: Setup) -> DaylengthFigures:
    """The page's numbers on this day at these winds."""
    usual = MEAN_KG_M2_S * per_momentum_ms()
    day_ms = s.strength * (usual + season_ms(s.day))
    momentum = day_ms / per_momentum_ms()
    longer = day_ms - usual
    past = s.day - 1
    return DaylengthFigures(
        wind_m_s=wind_m_s(momentum),
        momentum_e26=momentum / 1e26,
        day_ms=day_ms,
        mean_ms=s.strength * usual,
        longer_ms=longer,
        behind_m=GROUND_M_S * longer / 1000,
        clock_ms=s.strength * (usual * past + season_sum_ms(s.day)) - usual * past,
    )
