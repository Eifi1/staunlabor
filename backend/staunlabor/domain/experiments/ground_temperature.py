"""The year's warmth sinking into the ground: why a cellar is cool in summer and
mild in winter, and why nine metres down it is warmest in January.

The exhibit is the ground cut open under a year of air: the surface swings
between summer and winter, and that swing travels downwards as a wave, weaker
and later with every metre. A thermometer hangs in it at a depth the visitor
sets.

**The wave** (:func:`temperature_c`). Heat passes through the ground by
conduction alone, ``∂T/∂t = κ·∂²T/∂z²``, and the surface follows a cosine of one
year about its mean. The solution is
``T(z, t) = T_m + A·e^(−z/d)·cos(ω·(t − t₀) − z/d)`` with
``d = √(κ·P/π)`` (:func:`skin_depth_m`), as Kusuda and Achenbach use it (NBS
Report 8972, 1965) and M. Caprais et al. write it (arXiv:2405.15284, 2024, their
equation 9). One length ``d`` does both: down one ``d`` the swing is ``1/e``,
37 %, and the wave ``1/(2π)`` of a year, 58 days, late. So what is left depends on
the delay alone, whatever the ground: ``e^(−2π·delay/P)`` (:func:`left_after`),
4.3 % after half a year. The depth of that half year is ``π·d``.

**The grounds** (the constants below). The rock of Calton Hill in Edinburgh, where
James Forbes let thermometers into the ground at 3, 6, 12 and 24 French feet: the
eighteen years 1837–1854 as William Thomson, later Lord Kelvin, reduced them
(*Mathematical and Physical Papers* III, art. XCIII, table V). Its ``κ`` is taken
from the swings at 3 and 24 feet alone; the delay between the two then comes out
at 141.4 days against his 140.9. A soil in Japan to seven metres (Tamura 1905, as
tabulated by Ingersoll and Zobel, 1913, with their ``κ``). Dry sand, wet sand and
rock from the Canadian Building Digest 180 (Williams and Gold, 1976), whose values
are approximate, as it says itself.

**The air's year.** Bern and Davos: the first harmonic of the twelve monthly means
of 1991–2020 in MeteoSwiss's open data (Bern 9.46 °C and ± 9.36 K, warmest on
18 July; Davos 3.98 °C and ± 8.96 K), rounded to a tenth. The
ground's surface is taken to be as warm as the air.

**Frost** (:func:`frost_m`). The coldest it ever gets at a depth is
``T_m − A·e^(−z/d)``; it reaches 0 °C at ``d·ln(A/T_m)``.

**What it leaves out.** The cellar itself: its thermometer hangs in untouched
ground, with no room, no door and no heated house above. Snow, which keeps the
ground warm (in Davos the soil at 20 cm has no monthly mean under 0.7 °C, the air
one of −4.6 °C), sun and shade, so that the surface is not the air's temperature
(in Bern the soil at 20 cm is 1.6 K warmer in the yearly mean). The heat it takes
to freeze water in the ground, which holds the frost up. Rain seeping down, which
carries heat with it, and layers: at Saclay near Paris the year's swing reached
15 times as deep as the day's (2.52 and 0.17 m), where one uniform ground gives 19.
The weather: a cold week reaches the first metre, and no such week is in a smooth
year. The earth's own heat, 25 to 30 K a kilometre, less than half a degree over
the 15 m shown.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

DAY_S = 86_400.0
YEAR_DAYS = 365.25
YEAR_S = YEAR_DAYS * DAY_S

#: Kelvin's French foot: "1·06575 of the British standard foot".
FRENCH_FOOT_M = 1.06575 * 0.3048
#: Table V: the depth in French feet, the swing to either side of the mean in °F, and
#: the warmest moment as an angle of the year from its first day, degrees.
CALTON_HILL: tuple[tuple[float, float, float], ...] = (
    (3.0, 7.1949, 223 + 54 / 60),
    (6.0, 4.8812, 244 + 47 / 60),
    (12.0, 2.4094, 284 + 19 / 60),
    (24.0, 0.6319, 362 + 47 / 60),
)
#: Japan: the depth in metres, the yearly range in K and the days it is late.
JAPAN: tuple[tuple[float, float, float], ...] = (
    (0.0, 28.2, 0.0),
    (0.3, 22.7, 2.5),
    (0.6, 18.7, 9.0),
    (1.2, 14.0, 35.0),
    (3.0, 5.2, 93.5),
    (5.0, 1.3, 177.5),
    (7.0, 0.4, 267.0),
)

#: κ of the page's grounds, m²/s, poor conductors first.
DRY_SAND = 1.0e-7
JAPAN_SOIL = 2.7e-7
CALTON_ROCK = 7.83e-7
WET_SAND = 1.0e-6
ROCK = 2.0e-6

#: The air's year: its mean, °C, and its swing to either side, K.
BERN = (9.5, 9.4)
DAVOS = (4.0, 9.0)
#: The surface's warmest day, counted from the year's first moment: 18 July.
WARMEST_DAY = 198.0

#: What the sliders reach and the engine allows.
DEEPEST_M = 15.0
LEAST_DIFFUSIVITY = 5.0e-8
MOST_DIFFUSIVITY = 3.0e-6
LEAST_MEAN_C = 1.0
MOST_MEAN_C = 15.0
LEAST_SWING_K = 2.0
MOST_SWING_K = 15.0
#: "The ground knows no winter": a hundredth of the surface's swing is left.
STILL_SHARE = 0.01


@dataclass(frozen=True)
class Ground:
    #: κ: how fast warmth spreads through the ground.
    diffusivity_m2_s: float = CALTON_ROCK
    #: The surface's yearly mean and its swing to either side.
    mean_c: float = BERN[0]
    swing_k: float = BERN[1]
    #: How deep the thermometer hangs.
    depth_m: float = 2.5

    def __post_init__(self) -> None:
        _diffusivity(self.diffusivity_m2_s)
        if not (math.isfinite(self.mean_c) and LEAST_MEAN_C <= self.mean_c <= MOST_MEAN_C):
            raise ValueError(f"the year's mean is {LEAST_MEAN_C:g} to {MOST_MEAN_C:g} °C")
        if not (math.isfinite(self.swing_k) and LEAST_SWING_K <= self.swing_k <= MOST_SWING_K):
            raise ValueError(f"the year swings by {LEAST_SWING_K:g} to {MOST_SWING_K:g} K to either side")
        if not (math.isfinite(self.depth_m) and 0 <= self.depth_m <= DEEPEST_M):
            raise ValueError(f"the thermometer hangs 0 to {DEEPEST_M:g} m deep")


def _diffusivity(kappa: float) -> None:
    if not (math.isfinite(kappa) and LEAST_DIFFUSIVITY <= kappa <= MOST_DIFFUSIVITY):
        raise ValueError(f"the ground's diffusivity is {LEAST_DIFFUSIVITY:g} to {MOST_DIFFUSIVITY:g} m²/s")


def skin_depth_m(diffusivity_m2_s: float, period_s: float = YEAR_S) -> float:
    """``d = √(κ·P/π)``: the depth at which 1/e of a swing of period ``P`` is left."""
    _diffusivity(diffusivity_m2_s)
    if not (math.isfinite(period_s) and period_s > 0):
        raise ValueError("a period is more than naught")
    return math.sqrt(diffusivity_m2_s * period_s / math.pi)


def share_at(diffusivity_m2_s: float, depth_m: float) -> float:
    """``e^(−z/d)``: what is left of the surface's yearly swing at ``depth_m``."""
    return math.exp(-depth_m / skin_depth_m(diffusivity_m2_s))


def lag_days(diffusivity_m2_s: float, depth_m: float) -> float:
    """``z/(d·ω)``: how many days after the surface it is warmest at ``depth_m``."""
    return depth_m / skin_depth_m(diffusivity_m2_s) / (2 * math.pi) * YEAR_DAYS


def left_after(days: float) -> float:
    """``e^(−2π·t/P)``: what is left of the swing where it arrives ``days`` late, in any ground."""
    if not (math.isfinite(days) and days >= 0):
        raise ValueError("a delay is naught days or more")
    return math.exp(-2 * math.pi * days / YEAR_DAYS)


def temperature_c(ground: Ground, depth_m: float, day: float) -> float:
    """``T_m + A·e^(−z/d)·cos(ω·(t − t₀) − z/d)`` at ``depth_m`` on ``day`` of the year."""
    down = depth_m / skin_depth_m(ground.diffusivity_m2_s)
    turned = 2 * math.pi * (day - WARMEST_DAY) / YEAR_DAYS
    return ground.mean_c + ground.swing_k * math.exp(-down) * math.cos(turned - down)


def frost_m(ground: Ground) -> float | None:
    """``d·ln(A/T_m)``: how deep it ever gets as cold as 0 °C; None where the surface never does."""
    if ground.mean_c >= ground.swing_k:
        return None
    return skin_depth_m(ground.diffusivity_m2_s) * math.log(ground.swing_k / ground.mean_c)


@dataclass(frozen=True)
class Reading:
    """One thermometer of the two old series, against the topmost of its ground."""

    ground: str
    depth_m: float
    #: Days later than the topmost thermometer, and the share of its swing left.
    late_days: float
    left: float


def readings() -> tuple[Reading, ...]:
    """Edinburgh's four thermometers and Japan's seven, each against its ground's topmost."""
    _, first_f, first_deg = CALTON_HILL[0]
    edinburgh = tuple(
        Reading("edinburgh", feet * FRENCH_FOOT_M, (deg - first_deg) / 360 * YEAR_DAYS, swing / first_f)
        for feet, swing, deg in CALTON_HILL
    )
    japan = tuple(Reading("japan", depth, late, swing / JAPAN[0][1]) for depth, swing, late in JAPAN)
    return edinburgh + japan


@dataclass(frozen=True)
class GroundFigures:
    #: d for the year and for the day.
    skin_m: float
    day_skin_m: float
    #: The share of the surface's swing left at the thermometer, and that swing, K.
    share: float
    swing_k: float
    #: The warmest and the coldest it gets there, and the day of the year of each.
    warmest_c: float
    coldest_c: float
    warmest_day: float
    coldest_day: float
    #: How many days after the surface.
    lag_days: float
    #: π·d, where it is half a year late, and the swing left there.
    half_year_m: float
    half_year_swing_k: float
    #: Where a hundredth of the swing is left.
    still_m: float
    #: How deep it ever freezes; None where it never does.
    frost_m: float | None


def figures(ground: Ground) -> GroundFigures:
    """The page's numbers for ``ground`` and its thermometer."""
    kappa, depth = ground.diffusivity_m2_s, ground.depth_m
    skin, share, lag = skin_depth_m(kappa), share_at(kappa, depth), lag_days(kappa, depth)
    swing = ground.swing_k * share
    warmest = (WARMEST_DAY + lag) % YEAR_DAYS
    return GroundFigures(
        skin_m=skin,
        day_skin_m=skin_depth_m(kappa, DAY_S),
        share=share,
        swing_k=swing,
        warmest_c=ground.mean_c + swing,
        coldest_c=ground.mean_c - swing,
        warmest_day=warmest,
        coldest_day=(warmest + YEAR_DAYS / 2) % YEAR_DAYS,
        lag_days=lag,
        half_year_m=math.pi * skin,
        half_year_swing_k=ground.swing_k * math.exp(-math.pi),
        still_m=-math.log(STILL_SHARE) * skin,
        frost_m=frost_m(ground),
    )
